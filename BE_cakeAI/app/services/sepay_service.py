import re
import threading
from decimal import Decimal
from typing import Dict, Any
from app.core.config import settings
from app.core.database import get_db
from app.services.mail_service import MailService
from app.services.pricing_service import log_system_audit


class SepayPaymentService:
    @staticmethod
    def build_vietqr_emvco(bank_bin: str, account_no: str, amount: int, memo: str) -> str:
        res = "000201010212"
        guid = "0010A000000727"
        ben = f"00{len(bank_bin):02d}{bank_bin}01{len(account_no):02d}{account_no}"
        sub01 = f"01{len(ben):02d}{ben}"
        sub02 = "0208QRIBFTTA"
        tag38 = guid + sub01 + sub02
        res += f"38{len(tag38):02d}{tag38}"
        res += "5303704"
        amt_str = str(amount)
        res += f"54{len(amt_str):02d}{amt_str}"
        res += "5802VN"
        clean_memo = memo.replace("-", "").replace(" ", "").upper()
        tag62 = f"08{len(clean_memo):02d}{clean_memo}"
        res += f"62{len(tag62):02d}{tag62}"
        res += "6304"
        crc = 0xFFFF
        for ch in res.encode("ascii"):
            crc ^= (ch << 8)
            for _ in range(8):
                if crc & 0x8000:
                    crc = ((crc << 1) ^ 0x1021) & 0xFFFF
                else:
                    crc = (crc << 1) & 0xFFFF
        return res + f"{crc:04X}"

    @classmethod
    def generate_vietqr_info(cls, order_code: str, amount: float) -> Dict[str, Any]:
        amt_int = int(amount)
        clean_memo = order_code.replace("-", "").replace(" ", "").upper()
        bank_bin = "970432" if settings.SEPAY_BANK_NAME.upper() == "VPBANK" else settings.SEPAY_BANK_NAME
        emvco_str = cls.build_vietqr_emvco(bank_bin, settings.SEPAY_ACCOUNT_NUMBER, amt_int, clean_memo)
        try:
            import segno
            qr = segno.make(emvco_str, error="m")
            qr_data_url = qr.png_data_uri(scale=8, border=2)
        except Exception:
            qr_data_url = ""

        sepay_qr_url = (
            f"https://qr.sepay.vn/img?acc={settings.SEPAY_ACCOUNT_NUMBER}"
            f"&bank={settings.SEPAY_BANK_NAME}&amount={amt_int}&des={clean_memo}&template=qr_only"
        )
        vietqr_url = (
            f"https://img.vietqr.io/image/{bank_bin}-{settings.SEPAY_ACCOUNT_NUMBER}-compact2.png"
            f"?amount={amt_int}&addInfo={clean_memo}&accountName=NGO%20THI%20PHUONG%20UYEN"
        )

        return {
            "order_code": order_code,
            "clean_memo": clean_memo,
            "amount": amt_int,
            "bank_name": settings.SEPAY_BANK_NAME,
            "bank_bin": bank_bin,
            "account_number": settings.SEPAY_ACCOUNT_NUMBER,
            "account_name": "NGO THI PHUONG UYEN",
            "transfer_content": clean_memo,
            "qr_data_url": qr_data_url,
            "sepay_qr_url": sepay_qr_url,
            "vietqr_url": vietqr_url,
        }

    @classmethod
    def process_webhook_payload(cls, payload: Dict[str, Any]) -> Dict[str, Any]:
        sepay_id = str(payload.get("id"))
        transfer_type = payload.get("transferType", "in")
        amount = Decimal(str(payload.get("transferAmount", 0)))
        content = payload.get("content", "").strip()

        if transfer_type != "in":
            return {"status": 0, "message": "Ignored: transferType is not 'in'"}

        clean_content = content.replace("-", "").replace(" ", "").upper()
        match = re.search(r"(CAKE[A-Z0-9]+|POS\d+)", clean_content)
        extracted_normalized = match.group(1) if match else None

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT payment_id, pay_status FROM payments WHERE sepay_tx_id = %s", (sepay_id,))
                existing = cur.fetchone()
                if existing:
                    return {
                        "status": 1,
                        "message": "Transaction already processed (Idempotent bypass)",
                        "payment_id": str(existing["payment_id"]),
                        "pay_status": existing["pay_status"],
                    }

                order = None
                if extracted_normalized:
                    cur.execute(
                        """
                        SELECT o.order_id, o.order_code, o.grand_total, o.order_status, o.user_id,
                               o.fulfillment_type, o.order_flow_type,
                               u.email as customer_email, u.full_name as customer_name
                        FROM orders o
                        JOIN users u ON o.user_id = u.user_id
                        WHERE REPLACE(UPPER(o.order_code), '-', '') = %s
                           OR %s LIKE '%%' || REPLACE(UPPER(o.order_code), '-', '') || '%%'
                        ORDER BY o.created_at DESC
                        LIMIT 1;
                        """,
                        (extracted_normalized, clean_content),
                    )
                    order = cur.fetchone()

                if not order:
                    cur.execute(
                        """
                        SELECT o.order_id, o.order_code, o.grand_total, o.order_status, o.user_id,
                               o.fulfillment_type, o.order_flow_type,
                               u.email as customer_email, u.full_name as customer_name
                        FROM orders o
                        JOIN users u ON o.user_id = u.user_id
                        WHERE %s LIKE '%%' || REPLACE(UPPER(o.order_code), '-', '') || '%%'
                           OR %s ILIKE '%%' || o.order_code || '%%'
                        ORDER BY o.created_at DESC
                        LIMIT 1;
                        """,
                        (clean_content, content),
                    )
                    order = cur.fetchone()

                if not order:
                    return {
                        "status": 1,
                        "message": f"Webhook received successfully. No matching order found for content: '{content}'.",
                        "acknowledged": True,
                    }

                order_id = order["order_id"]
                order_code = order["order_code"]
                grand_total = Decimal(str(order["grand_total"]))
                customer_email = order["customer_email"]
                customer_name = order["customer_name"]
                user_id = order["user_id"]

                is_full_payment = amount >= grand_total
                pay_status = "SUCCESS" if is_full_payment else "PENDING"

                cur.execute(
                    """
                    SELECT payment_id FROM payments
                    WHERE order_id = %s
                      AND pay_status IN ('PENDING', 'UNPAID')
                      AND (sepay_tx_id IS NULL OR sepay_tx_id = '')
                    ORDER BY created_at DESC
                    LIMIT 1;
                    """,
                    (order_id,),
                )
                pending_row = cur.fetchone()
                if pending_row:
                    cur.execute(
                        """
                        UPDATE payments
                        SET pay_method = 'VIETQR_SEPAY',
                            amount = %s,
                            pay_status = %s,
                            sepay_tx_id = %s
                        WHERE payment_id = %s
                        RETURNING payment_id;
                        """,
                        (amount, pay_status, sepay_id, pending_row["payment_id"]),
                    )
                    payment_record = cur.fetchone()
                else:
                    cur.execute(
                        """
                        INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                        VALUES (%s, 'VIETQR_SEPAY', %s, %s, %s)
                        RETURNING payment_id;
                        """,
                        (order_id, amount, pay_status, sepay_id),
                    )
                    payment_record = cur.fetchone()
                payment_id = payment_record["payment_id"]

                if is_full_payment:
                    is_counter_pos = (
                        str(order_code or "").upper().startswith("CAKE-POS-")
                        or "POS-" in str(order_code or "").upper()
                        or "COUNTER" in str(order.get("fulfillment_type") or "").upper()
                    )
                    flow_type = str(order.get("order_flow_type") or "BESPOKE_PREORDER").upper()
                    if is_counter_pos:
                        target_status = "COMPLETED" if flow_type == "READY_TO_EAT_ONLY" else "APPROVED_FOR_PRODUCTION"
                    else:
                        target_status = "PAID_PENDING_APPROVAL"

                    cur.execute(
                        """
                        UPDATE orders 
                        SET order_status = %s, updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                        """,
                        (target_status, order_id),
                    )

                    if is_counter_pos and target_status == "APPROVED_FOR_PRODUCTION":
                        cur.execute(
                            """
                            INSERT INTO production_tasks (order_id, station_type, task_status)
                            VALUES (%s, 'KITCHEN', 'PENDING')
                            ON CONFLICT (order_id) DO NOTHING;
                            """,
                            (order_id,),
                        )

                    cur.execute(
                        """
                        INSERT INTO notifications (user_id, title, message, type, link_url)
                        VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                        """,
                        (
                            user_id,
                            f"Payment Confirmed for Order #{order_code}",
                            f"CustomCakeAI received {amount:,.0f} VND via VietQR SePay transfer.",
                            f"/track?code={order_code}",
                        ),
                    )

                    if not is_counter_pos:
                        MailService.dispatch_order_email_async(
                            order_code=order_code,
                            stage_key="PAID_PENDING_APPROVAL",
                            actor_name="SePay VietQR Gateway",
                        )

        log_system_audit(
            actor_name="SePay VietQR Webhook",
            actor_role="SYSTEM",
            action_category="PAYMENT_SETTLEMENT",
            action_title="VietQR Transfer Verified & Settled" if is_full_payment else "Partial VietQR Transfer Received",
            target_ref=f"Order #{order_code}",
            details=f"Received {float(amount):,.0f} VND from {customer_name} (SePay TxID: {sepay_id}). Order status updated to {'PAID_PENDING_APPROVAL' if is_full_payment else 'SUBMITTED'}.",
            severity="SUCCESS" if is_full_payment else "WARNING",
            ip_address="103.141.140.22",
        )

        return {
            "status": 1,
            "message": (
                "Payment verified and order advanced to PAID_PENDING_APPROVAL"
                if is_full_payment
                else f"Partial payment received: {amount:,.0f} / {grand_total:,.0f} VND"
            ),
            "order_id": str(order_id),
            "order_code": order_code,
            "payment_id": str(payment_id),
            "amount_paid": float(amount),
            "grand_total": float(grand_total),
            "sepay_tx_id": sepay_id,
            "pay_status": pay_status,
        }
