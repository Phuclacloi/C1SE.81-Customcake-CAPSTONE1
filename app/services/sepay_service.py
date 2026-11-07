import re
from decimal import Decimal
from typing import Dict, Any, Optional
from app.core.config import settings
from app.core.database import get_db
from app.services.mail_service import MailService


class SepayPaymentService:
    """Processes incoming SePay VietQR bank transfer webhooks with strict idempotency."""

    @staticmethod
    def build_vietqr_emvco(bank_bin: str, account_no: str, amount: int, memo: str) -> str:
        """Construct standard Napas 24/7 EMVCo QR string."""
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
        """
        Generate dynamic VietQR and SePay QR payment details for an order.
        """
        amt_int = int(amount)
        clean_memo = order_code.replace("-", "").replace(" ", "").upper()
        bank_bin = "970432" if settings.SEPAY_BANK_NAME.upper() == "VPBANK" else settings.SEPAY_BANK_NAME
        
        # 1. Generate standard EMVCo string
        emvco_str = cls.build_vietqr_emvco(bank_bin, settings.SEPAY_ACCOUNT_NUMBER, amt_int, clean_memo)

        # 2. Render razor-sharp PNG data URI using native segno
        try:
            import segno
            qr = segno.make(emvco_str, error="m")
            qr_data_url = qr.png_data_uri(scale=8, border=2)
        except Exception:
            qr_data_url = ""

        # 3. SePay Native Clean QR URL (backup direct PNG)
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
            "vietqr_url": vietqr_url
        }

    @classmethod
    def process_webhook_payload(cls, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Payload fields from SePay:
          id: transaction id (int)
          gateway: e.g. "VPBank"
          transactionDate: timestamp
          accountNumber: store bank account
          transferType: "in" or "out"
          transferAmount: amount received
          content: transfer description (must contain order_code)
        """
        sepay_id = str(payload.get("id"))
        transfer_type = payload.get("transferType", "in")
        amount = Decimal(str(payload.get("transferAmount", 0)))
        content = payload.get("content", "").strip()

        # 1. Filter: strictly incoming credit transfers only
        if transfer_type != "in":
            return {"status": 0, "message": "Ignored: transferType is not 'in'"}

        # 2. Extract order_code from content (supports banks that strip hyphens, e.g. CAKE20261024C150, CAKEPOS821)
        clean_content = content.replace("-", "").replace(" ", "").upper()
        match = re.search(r"(CAKE[A-Z0-9]+|POS\d+)", clean_content)
        extracted_normalized = match.group(1) if match else None

        with get_db() as conn:
            with conn.cursor() as cur:
                # 3. Idempotency Check: prevent duplicate processing
                cur.execute("SELECT payment_id, pay_status FROM payments WHERE sepay_tx_id = %s", (sepay_id,))
                existing = cur.fetchone()
                if existing:
                    return {
                        "status": 1,
                        "message": "Transaction already processed (Idempotent bypass)",
                        "payment_id": str(existing["payment_id"]),
                        "pay_status": existing["pay_status"]
                    }

                # 4. Lookup order (tolerant of hyphens stripped by banking networks)
                order = None
                if extracted_normalized:
                    cur.execute("""
                        SELECT o.order_id, o.order_code, o.grand_total, o.order_status, o.user_id,
                               u.email as customer_email, u.full_name as customer_name
                        FROM orders o
                        JOIN users u ON o.user_id = u.user_id
                        WHERE REPLACE(UPPER(o.order_code), '-', '') = %s
                           OR %s LIKE '%%' || REPLACE(UPPER(o.order_code), '-', '') || '%%'
                        ORDER BY o.created_at DESC
                        LIMIT 1;
                    """, (extracted_normalized, clean_content))
                    order = cur.fetchone()

                # Fallback matching with wildcard substring if regex did not find exact prefix
                if not order:
                    cur.execute("""
                        SELECT o.order_id, o.order_code, o.grand_total, o.order_status, o.user_id,
                               u.email as customer_email, u.full_name as customer_name
                        FROM orders o
                        JOIN users u ON o.user_id = u.user_id
                        WHERE %s LIKE '%%' || REPLACE(UPPER(o.order_code), '-', '') || '%%'
                           OR %s ILIKE '%%' || o.order_code || '%%'
                        ORDER BY o.created_at DESC
                        LIMIT 1;
                    """, (clean_content, content))
                    order = cur.fetchone()

                if not order:
                    return {
                        "status": 1,
                        "message": f"Webhook received successfully. No matching order found for content: '{content}' (Test ping / unmatched transaction acknowledged).",
                        "acknowledged": True
                    }

                order_id = order["order_id"]
                order_code = order["order_code"]
                grand_total = Decimal(str(order["grand_total"]))
                customer_email = order["customer_email"]
                user_id = order["user_id"]

                # 5. Insert payment settlement record
                is_full_payment = amount >= grand_total
                pay_status = "SUCCESS" if is_full_payment else "PENDING"

                cur.execute("""
                    INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                    VALUES (%s, 'VIETQR_SEPAY', %s, %s, %s)
                    RETURNING payment_id;
                """, (order_id, amount, pay_status, sepay_id))
                payment_record = cur.fetchone()
                payment_id = payment_record["payment_id"]

                # 6. Advance order state to PAID_PENDING_APPROVAL (Strict Human-in-the-loop Invariant)
                # Counter walk-in orders (In-store POS) are already paid at counter and do not require custom cake kitchen review
                if is_full_payment:
                    is_counter = (
                        (order_code and (order_code.startswith("CAKE-POS-") or order_code.startswith("POS-")))
                        or (address_snapshot and "Counter Walk-in" in str(address_snapshot))
                    )
                    next_status = "READY_FOR_HANDOFF" if is_counter else "PAID_PENDING_APPROVAL"
                    cur.execute("""
                        UPDATE orders 
                        SET order_status = %s, updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                    """, (next_status, order_id))

                    # 7. Customer Notification
                    cur.execute("""
                        INSERT INTO notifications (user_id, title, message, type, link_url)
                        VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                    """, (
                        user_id,
                        f"Thanh toán thành công đơn #{order_code}",
                        f"Hệ thống CustomCakeAI đã nhận {amount:,.0f} VNĐ qua chuyển khoản VietQR SePay. Đơn hàng đang được chuyển đến nhân viên bán hàng (NV-BH) thẩm định duyệt sản xuất.",
                        f"/track/{order_code}"
                    ))

                    # 8. Trigger Master Mail Confirmation (Background thread to prevent webhook timeout)
                    import threading
                    threading.Thread(
                        target=MailService.send_order_confirmation,
                        args=(customer_email, order_code, float(amount)),
                        daemon=True
                    ).start()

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
            "pay_status": pay_status
        }
