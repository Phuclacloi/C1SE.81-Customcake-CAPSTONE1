from decimal import Decimal
from typing import Dict, Any
from app.core.database import get_db


class SepayPaymentService:
    """Processes incoming SePay VietQR bank transfer webhooks with strict idempotency."""

    @staticmethod
    def process_webhook_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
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
        content = payload.get("content", "")

        if transfer_type != "in":
            return {"status": 0, "message": "Ignored: transferType is not 'in'"}

        with get_db() as conn:
            with conn.cursor() as cur:
                # 1. Idempotency Check
                cur.execute("SELECT payment_id FROM payments WHERE sepay_tx_id = %s", (sepay_id,))
                existing = cur.fetchone()
                if existing:
                    return {"status": 1, "message": "Transaction already processed (Idempotent bypass)"}

                # 2. Extract order_code from content (e.g. CAKE-123456)
                cur.execute("SELECT order_id, grand_total, order_status FROM orders WHERE %s ILIKE '%%' || order_code || '%%'", (content,))
                order = cur.fetchone()

                if not order:
                    return {"status": 0, "message": f"Could not match order code in content: '{content}'"}

                order_id = order["order_id"]
                grand_total = Decimal(str(order["grand_total"]))

                # 3. Insert payment record
                pay_status = "SUCCESS" if amount >= grand_total else "PENDING"
                cur.execute("""
                    INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                    VALUES (%s, 'VIETQR_SEPAY', %s, %s, %s)
                    RETURNING payment_id;
                """, (order_id, amount, pay_status, sepay_id))

                # 4. Advance order state to PAID_PENDING_APPROVAL (NEVER directly to production)
                if pay_status == "SUCCESS":
                    cur.execute("""
                        UPDATE orders 
                        SET order_status = 'PAID_PENDING_APPROVAL', updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                    """, (order_id,))

        return {
            "status": 1,
            "message": "Payment verified and order advanced to PAID_PENDING_APPROVAL",
            "order_id": str(order_id),
            "sepay_tx_id": sepay_id
        }
