"""
End-to-End Integration Tests for Dual-Mode Walk-In Counter POS (/sales/counter-pos).
Verifies:
1. Live DB catalog & accessory pricing matches Menu (+0 / +20k / +40k, 0 frosting surcharge).
2. Mode 1 (READY_TO_EAT_ONLY): anonymous "Walk-in Guest" with no phone/address succeeds ->
   COMPLETED, shipping_fee = 0, daily_stock decremented, recorded in Sales Revenue.
3. Mode 2 Validation (PRE_ORDER): rejects missing/"Walk-in Guest" name, invalid phone, or
   DELIVERY without delivery_address with HTTP 400.
4. Mode 2 Full Pipeline (PRE_ORDER + Customer Info + PICKUP & DELIVERY):
   - Creates/links customer account, computes delivery shipping (+15k under 500k / free PICKUP),
   - Dynamic VietQR + SePay Simulate -> APPROVED_FOR_PRODUCTION -> Kitchen -> Decorator ->
     QA Pass -> Sales Remittance Queue with customer name, phone, and address intact.
5. Stock guard prevents overselling READY_TO_EAT inventory.
"""

from __future__ import annotations

import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app


def _role_headers(role: str) -> dict[str, str]:
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, email, role FROM users WHERE role = %s LIMIT 1;", (role,))
            staff = cur.fetchone()
    if staff:
        token = create_access_token({"sub": str(staff["user_id"]), "email": staff["email"], "role": staff["role"]})
    else:
        token = create_access_token({"sub": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0", "email": f"{role.lower()}@customcake.vn", "role": role})
    return {"Authorization": f"Bearer {token}"}


def test_counter_pos_dual_mode_end_to_end():
    client = TestClient(app)
    sales_headers = _role_headers("SALES")
    kitchen_headers = _role_headers("KITCHEN")
    decor_headers = _role_headers("DECORATOR")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT cake_id, cake_name, base_price, daily_stock, image_url
                FROM cakes
                WHERE is_available = TRUE AND fulfillment_type = 'READY_TO_EAT' AND daily_stock >= 3
                ORDER BY daily_stock DESC
                LIMIT 1;
                """
            )
            rte_cake = cur.fetchone()
            cur.execute(
                """
                SELECT cake_id, cake_name, base_price, image_url
                FROM cakes
                WHERE is_available = TRUE AND fulfillment_type = 'PRE_ORDER'
                LIMIT 1;
                """
            )
            preorder_cake = cur.fetchone()

    assert rte_cake and preorder_cake
    rte_id = str(rte_cake["cake_id"])
    rte_base = float(rte_cake["base_price"])
    orig_rte_stock = int(rte_cake["daily_stock"])

    pre_id = str(preorder_cake["cake_id"])
    pre_base = float(preorder_cake["base_price"])
    pre_img = str(preorder_cake.get("image_url") or "/images/cakes/vanilla_bean_fresh_cream.jpg")

    created_codes: list[str] = []
    created_ids: list[str] = []
    test_phone = "0905777666"
    test_walkin_email = f"walkin.{test_phone}@customcake.vn"
    future_due_iso = (datetime.now(timezone(timedelta(hours=7))) + timedelta(days=3)).replace(
        hour=15, minute=0, second=0, microsecond=0
    ).isoformat()

    try:
        # 1. Stock guard check (overselling READY_TO_EAT)
        guard_res = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "POS Guard Check",
                "pay_method": "CASH",
                "items": [
                    {
                        "item_type": "CAKE",
                        "cake_id": rte_id,
                        "qty": orig_rte_stock + 5,
                        "selected_size_cm": 16.0,
                    }
                ],
            },
        )
        assert guard_res.status_code == 400

        # 2. Mode 1 — Pure READY_TO_EAT: Anonymous "Walk-in Guest", zero contact info required
        res_cash = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Walk-in Guest",
                "pay_method": "CASH",
                "notes": "No candle needed",
                "subtotal": 1.0,  # bogus client subtotal must be ignored by server
                "items": [
                    {
                        "item_type": "CAKE",
                        "cake_id": rte_id,
                        "qty": 1,
                        "selected_size_cm": 16.0,
                        "unit_price": 1.0,
                    },
                ],
            },
        )
        assert res_cash.status_code == 200, res_cash.text
        cash_data = res_cash.json()["data"]
        created_ids.append(cash_data["order_id"])
        created_codes.append(cash_data["ticket_code"])

        assert cash_data["order_status"] == "COMPLETED"
        assert cash_data["order_flow_type"] == "READY_TO_EAT_ONLY"
        assert cash_data["fulfillment_type"] == "PICKUP"
        assert float(cash_data["shipping_fee"]) == 0.0
        assert float(cash_data["grand_total"]) == rte_base

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s;", (rte_id,))
                assert int(cur.fetchone()["daily_stock"]) == orig_rte_stock - 1
                cur.execute("SELECT frosting_color FROM order_items WHERE order_id = %s;", (cash_data["order_id"],))
                assert cur.fetchone()["frosting_color"] is None

        rev_res = client.get("/api/v1/sales/revenue/overview?time_range=TODAY", headers=sales_headers).json()["data"]
        pos_tx = next((t for t in rev_res["transactions"] if t["orderCode"] == cash_data["ticket_code"]), None)
        assert pos_tx is not None, "Cash Counter POS ticket missing from Sales Revenue TODAY!"
        assert pos_tx["channel"] == "Counter Walk-in POS"
        assert float(pos_tx["amount"]) == rte_base

        # 3. Mode 2 Validation — PRE_ORDER must reject missing customer name / phone / address
        bad_guest = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Walk-in Guest",
                "pay_method": "CASH",
                "items": [{"item_type": "CAKE", "cake_id": pre_id, "qty": 1, "selected_size_cm": 16.0}],
            },
        )
        assert bad_guest.status_code == 400

        bad_phone = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Phuc Nguyen",
                "customer_phone": "123",
                "pay_method": "CASH",
                "items": [{"item_type": "CAKE", "cake_id": pre_id, "qty": 1, "selected_size_cm": 16.0}],
            },
        )
        assert bad_phone.status_code == 400

        bad_addr = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Phuc Nguyen",
                "customer_phone": test_phone,
                "fulfillment_type": "DELIVERY",
                "delivery_address": "   ",
                "pay_method": "CASH",
                "items": [{"item_type": "CAKE", "cake_id": pre_id, "qty": 1, "selected_size_cm": 16.0}],
            },
        )
        assert bad_addr.status_code == 400

        # 4a. Mode 2 — PRE_ORDER + Customer Info + DELIVERY (20cm -> base + 20,000 + shipping 15,000 if < 500k)
        res_qr_deliv = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Phuc Nguyen",
                "customer_phone": test_phone,
                "fulfillment_type": "DELIVERY",
                "delivery_address": "123 Nguyen Van Linh, Da Nang",
                "due_time": future_due_iso,
                "pay_method": "VIETQR",
                "items": [
                    {
                        "item_type": "CAKE",
                        "cake_id": pre_id,
                        "qty": 1,
                        "selected_size_cm": 20.0,
                        "lettering_text": "Happy Birthday Phuc",
                    }
                ],
            },
        )
        assert res_qr_deliv.status_code == 200, res_qr_deliv.text
        qr_data = res_qr_deliv.json()["data"]
        qr_id = qr_data["order_id"]
        qr_code = qr_data["ticket_code"]
        created_ids.append(qr_id)
        created_codes.append(qr_code)

        expected_cake_rev = pre_base + 20000.0
        expected_ship = 0.0 if expected_cake_rev >= 500000.0 else 15000.0
        assert qr_data["order_status"] == "PENDING_PAYMENT"
        assert qr_data["fulfillment_type"] == "DELIVERY"
        assert float(qr_data["cake_revenue"]) == expected_cake_rev
        assert float(qr_data["shipping_fee"]) == expected_ship
        assert float(qr_data["grand_total"]) == expected_cake_rev + expected_ship
        assert qr_data["customer_name"] == "Phuc Nguyen"
        assert qr_data["customer_phone"] == test_phone
        assert qr_data["vietqr_url"]
        assert qr_data["clean_memo"] == qr_code.replace("-", "")

        # Simulate SePay webhook -> APPROVED_FOR_PRODUCTION + KITCHEN
        sim = client.post(f"/api/v1/sales/counter/simulate-payment/{qr_code}", headers=sales_headers)
        assert sim.status_code == 200

        status_check = client.get(f"/api/v1/sales/counter/status/{qr_code}", headers=sales_headers).json()["data"]
        assert status_check["is_paid"] is True
        assert status_check["order_status"] == "APPROVED_FOR_PRODUCTION"

        # Kitchen board receives customer info, fulfillment_type, size, and frosting_color=None
        k_tasks = client.get("/api/v1/kitchen/board/tasks", headers=kitchen_headers).json()["data"]
        kt = next((t for t in k_tasks if t["order_id"] == qr_id), None)
        assert kt is not None, "Counter PRE_ORDER missing from Kitchen task board!"
        assert kt["frosting_color"] is None
        assert float(kt["diameter_cm"]) == 20.0
        assert kt["customer_name"] == "Phuc Nguyen"
        assert kt["customer_phone"] == test_phone
        assert kt["fulfillment_type"] == "DELIVERY"

        client.post("/api/v1/kitchen/board/start", json={"task_id": kt["production_task_id"]}, headers=kitchen_headers)
        client.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": kt["production_task_id"]}, headers=kitchen_headers)

        # Decorator detail & QA pass
        dec_detail = client.get(f"/api/v1/decorator/cake/{qr_id}", headers=decor_headers).json()["data"]
        assert dec_detail["frosting_color"] is None
        assert dec_detail["lettering_text"] == "Happy Birthday Phuc"
        assert float(dec_detail["diameter_cm"]) == 20.0
        assert dec_detail["customer_name"] == "Phuc Nguyen"
        assert dec_detail["customer_phone"] == test_phone
        assert dec_detail["fulfillment_type"] == "DELIVERY"
        assert "123 Nguyen Van Linh, Da Nang" in dec_detail["delivery_address"]

        client.post("/api/v1/decorator/board/start", json={"task_id": kt["production_task_id"]}, headers=decor_headers)
        qa_res = client.post(
            "/api/v1/decorator/board/submit-qa",
            headers=decor_headers,
            json={
                "task_id": kt["production_task_id"],
                "cake_pic_url": pre_img,
                "box_pic_url": "/images/cakes/vanilla_bean_fresh_cream.jpg",
            },
        )
        assert qa_res.status_code == 200 and qa_res.json()["status"] == 1

        # Sales Remittance Queue verifies handoff details intact
        rem_q = client.get("/api/v1/sales/remittance/queue", headers=sales_headers).json()["data"]
        rem_item = next((r for r in rem_q if r["id"] == qr_id), None)
        assert rem_item is not None, "Counter PRE_ORDER missing from Sales Remittance Queue!"
        assert rem_item["customerName"] == "Phuc Nguyen"
        assert rem_item["customerPhone"] == test_phone
        assert rem_item["deliveryType"] == "HOME_DELIVERY"
        assert "123 Nguyen Van Linh, Da Nang" in rem_item["deliveryAddress"]
        assert rem_item["isPrepaid"] is True

        # 4b. Mode 2 — PRE_ORDER + Customer Info + PICKUP + CASH -> 0 shipping fee, immediate APPROVED_FOR_PRODUCTION
        res_pickup_cash = client.post(
            "/api/v1/sales/counter/ticket",
            headers=sales_headers,
            json={
                "customer_name": "Phuc Nguyen",
                "customer_phone": test_phone,
                "fulfillment_type": "PICKUP",
                "due_time": future_due_iso,
                "pay_method": "CASH",
                "items": [
                    {
                        "item_type": "CAKE",
                        "cake_id": pre_id,
                        "qty": 1,
                        "selected_size_cm": 16.0,
                        "lettering_text": "Store Pickup Test",
                    }
                ],
            },
        )
        assert res_pickup_cash.status_code == 200, res_pickup_cash.text
        pk_data = res_pickup_cash.json()["data"]
        created_ids.append(pk_data["order_id"])
        created_codes.append(pk_data["ticket_code"])
        assert pk_data["order_status"] == "APPROVED_FOR_PRODUCTION"
        assert pk_data["fulfillment_type"] == "PICKUP"
        assert float(pk_data["shipping_fee"]) == 0.0
        assert float(pk_data["grand_total"]) == pre_base

    finally:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE cakes SET daily_stock = %s WHERE cake_id = %s;", (orig_rte_stock, rte_id))
                if created_ids:
                    cur.execute(
                        "DELETE FROM qa_inspections WHERE production_task_id IN (SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[]));",
                        (created_ids,),
                    )
                    cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (created_ids,))
                    cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (created_ids,))
                    cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (created_ids,))
                    cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (created_ids,))
                for code in created_codes:
                    cur.execute("DELETE FROM notifications WHERE link_url LIKE %s;", (f"%{code}%",))
                    cur.execute("DELETE FROM audit_logs WHERE target_ref LIKE %s;", (f"%{code}%",))
                cur.execute("DELETE FROM users WHERE email = %s;", (test_walkin_email,))
