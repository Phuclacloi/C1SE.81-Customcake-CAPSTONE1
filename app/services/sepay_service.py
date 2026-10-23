import re
from decimal import Decimal
from typing import Dict, Any, Optional
from app.core.config import settings
from app.core.database import get_db
from app.services.mail_service import MailService


class SepayPaymentService:
    """Processes incoming SePay VietQR bank transfer webhooks with strict idempotency."""

    @classmethod
    def generate_vietqr_info(cls, order_code: str, amount: float) -> Dict[str, Any]:
        """
        Generate dynamic VietQR and SePay QR payment details for an order.
        """
        amt_int = int(amount)
        sepay_qr_url = (
            f"https://qr.sepay.vn/img?acc={settings.SEPAY_ACCOUNT_NUMBER}"
            f"&bank={settings.SEPAY_BANK_NAME}&amount={amt_int}&des={order_code}&template=compact"
        )
        bank_bin = "970432" if settings.SEPAY_BANK_NAME.upper() == "VPBANK" else settings.SEPAY_BANK_NAME
        vietqr_url = (
            f"https://img.vietqr.io/image/{bank_bin}-{settings.SEPAY_ACCOUNT_NUMBER}-compact2.png"
            f"?amount={amt_int}&addInfo={order_code}&accountName=NGO%20THI%20PHUONG%20UYEN"
        )
        return {
            "order_code": order_code,
            "amount": amt_int,
            "bank_name": settings.SEPAY_BANK_NAME,
            "account_number": settings.SEPAY_ACCOUNT_NUMBER,
            "account_name": "NGO THI PHUONG UYEN",
            "transfer_content": order_code,
            "sepay_qr_url": sepay_qr_url,
            "vietqr_url": vietqr_url
        }

    @classmethod
    def process_webhook_payload(cls, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Payload fields from SePay:
          id: transaction id (int)
          gateway: e.g. "MBBank"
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

        # 2. Extract order_code from content (supports banks that strip hyphens, e.g. CAKE20261024C150)
        clean_content = content.replace("-", "").replace(" ", "").upper()
        match = re.search(r"(CAKE\d+[A-Z0-9]+)", clean_content)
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
                if is_full_payment:
                    cur.execute("""
                        UPDATE orders 
                        SET order_status = 'PAID_PENDING_APPROVAL', updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                    """, (order_id,))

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

                    # 8. Trigger Master Mail Confirmation
                    MailService.send_order_confirmation(customer_email, order_code, float(amount))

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
