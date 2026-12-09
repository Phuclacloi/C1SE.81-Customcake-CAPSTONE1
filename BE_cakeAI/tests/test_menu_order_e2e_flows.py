"""
End-to-End Integration Tests for Menu Catalog Order Flows across Sales, Kitchen, and Decorator.
Verifies:
1. Menu orders keep frosting_color = None (no fake Studio frosting override or surcharge).
2. Student-friendly Menu pricing (+0 / +20,000 / +40,000 VND for 16cm / 20cm / 24cm) matches 100%.
3. All 4 checkout combinations route cleanly to Sales, Kitchen, and Decorator:
   - Flow 1: PRE_ORDER + VIETQR (SePay) + DELIVERY
   - Flow 2: PRE_ORDER + COD (Cash) + PICKUP (Self)
   - Flow 3: READY_TO_EAT + VIETQR (SePay) + PICKUP (Self)
   - Flow 4: READY_TO_EAT + COD (Cash) + DELIVERY
"""

from __future__ import annotations

import sys
import uuid
from pathlib import Path

from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app


def _get_role_headers(role: str) -> dict[str, str]:
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, email, role FROM users WHERE role = %s LIMIT 1;",
                (role,),
            )
            staff = cur.fetchone()
    if not staff and role == "SALES":
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT user_id, email, role FROM users WHERE role IN ('SALES', 'ADMIN') ORDER BY CASE WHEN role = 'SALES' THEN 0 ELSE 1 END LIMIT 1;"
                )
                staff = cur.fetchone()
    if staff:
        token = create_access_token(
            {"sub": str(staff["user_id"]), "email": staff["email"], "role": staff["role"]}
        )
    else:
        token = create_access_token(
            {"sub": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0", "email": f"{role.lower()}@customcake.vn", "role": role}
        )
    return {"Authorization": f"Bearer {token}"}


def _get_sales_headers() -> dict[str, str]:
    return _get_role_headers("SALES")


def _get_test_cakes():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT cake_id, cake_name, base_price, image_url, fulfillment_type, daily_stock
                FROM cakes
                WHERE is_available = TRUE AND fulfillment_type = 'PRE_ORDER' AND cake_name ILIKE '%Strawberry%'
                LIMIT 1;
                """
            )
            preorder_cake = cur.fetchone()
            cur.execute(
                """
                SELECT cake_id, cake_name, base_price, image_url, fulfillment_type, daily_stock
                FROM cakes
                WHERE is_available = TRUE AND fulfillment_type = 'READY_TO_EAT' AND daily_stock >= 4
                ORDER BY daily_stock DESC
                LIMIT 1;
                """
            )
            rte_cake = cur.fetchone()
    assert preorder_cake is not None, "No PRE_ORDER Strawberry cake found!"
    assert rte_cake is not None, "No READY_TO_EAT cake with daily_stock >= 4 found!"
    return preorder_cake, rte_cake


def test_menu_order_four_flows_end_to_end():
    client = TestClient(app)
    sales_headers = _get_sales_headers()
    kitchen_headers = _get_role_headers("KITCHEN")
    decor_headers = _get_role_headers("DECORATOR")
    preorder_cake, rte_cake = _get_test_cakes()

    preorder_id = str(preorder_cake["cake_id"])
    preorder_base = float(preorder_cake["base_price"])
    rte_id = str(rte_cake["cake_id"])
    rte_base = float(rte_cake["base_price"])
    original_rte_stock = int(rte_cake["daily_stock"])

    created_order_ids: list[str] = []
    created_order_codes: list[str] = []

    try:
        # =====================================================================
        # FLOW 1: PRE_ORDER (20cm -> base + 20,000) + VIETQR (SePay) + DELIVERY
        # =====================================================================
        r1 = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "DELIVERY",
                "delivery_address": "123 Le Loi, Hai Chau, Da Nang",
                "due_time": "2099-12-25T14:00:00+07:00",
                "payment_method": "VIETQR",
                "recipient_name": "E2E Flow1 Customer",
                "recipient_phone": "0905111001",
                "send_email_updates": False,
                "items": [
                    {
                        "cake_id": preorder_id,
                        "cake_name": preorder_cake["cake_name"],
                        "quantity": 1,
                        "selected_size_cm": 20.0,
                        "frosting_color": "",
                        "lettering_text": "Happy Flow 1",
                    }
                ],
            },
        )
        assert r1.status_code == 200, r1.text
        d1 = r1.json()["data"]
        o1_id, o1_code = d1["order_id"], d1["order_code"]
        created_order_ids.append(o1_id)
        created_order_codes.append(o1_code)

        expected_rev_1 = preorder_base + 20000.0
        expected_total_1 = expected_rev_1 + (0.0 if expected_rev_1 >= 500000.0 else 15000.0)
        assert float(d1["grand_total"]) == expected_total_1

        # Simulate SePay webhook payment
        sim1 = client.post(f"/api/v1/client/orders/{o1_code}/simulate-payment", headers=sales_headers)
        assert sim1.status_code == 200, sim1.text

        # Sales Pending Approvals & Feasibility Detail
        pending1 = client.get("/api/v1/sales/approvals/pending", headers=sales_headers).json()["data"]
        match1 = next((row for row in pending1 if row["order_id"] == o1_id), None)
        assert match1 is not None, "Flow 1 order missing in Sales pending queue"
        assert match1["fulfillment_type"] == "DELIVERY"
        assert "Frosting" not in match1["custom_specs"]
        assert match1["custom_specs"]["Recipe"] == "Standard Catalog Recipe"

        detail1 = client.get(f"/api/v1/sales/orders/{o1_id}", headers=sales_headers).json()["data"]
        assert detail1["frosting_color"] is None
        assert float(detail1["diameter_cm"]) == 20.0
        assert detail1["lettering_text"] == "Happy Flow 1"

        # Sales Approve -> dispatches to KITCHEN
        app1 = client.post(
            "/api/v1/sales/approvals/action",
            headers=sales_headers,
            json={"order_id": o1_id, "approved": True},
        )
        assert app1.status_code == 200 and app1.json()["status"] == 1

        # Kitchen Board check -> Start & Complete Sponge
        k_tasks = client.get("/api/v1/kitchen/board/tasks", headers=kitchen_headers).json()["data"]
        kt1 = next((t for t in k_tasks if t["order_id"] == o1_id), None)
        assert kt1 is not None, "Flow 1 missing from Kitchen board"
        assert kt1["frosting_color"] is None
        assert float(kt1["diameter_cm"]) == 20.0
        assert kt1["fulfillment_type"] == "DELIVERY"
        assert kt1["catalog_cake_name"] == preorder_cake["cake_name"]

        assert client.post("/api/v1/kitchen/board/start", json={"task_id": kt1["production_task_id"]}, headers=kitchen_headers).json()["status"] == 1
        assert client.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": kt1["production_task_id"]}, headers=kitchen_headers).json()["status"] == 1

        # Decorator Board & Detail check -> Start & Submit QA
        dec_board = client.get("/api/v1/decorator/board/tasks", headers=decor_headers).json()["data"]
        dt1 = next((t for t in dec_board if t["order_id"] == o1_id), None)
        assert dt1 is not None, "Flow 1 missing from Decorator board"
        assert dt1["frosting_color"] is None
        assert float(dt1["diameter_cm"]) == 20.0
        assert dt1["lettering_text"] == "Happy Flow 1"

        dec_detail = client.get(f"/api/v1/decorator/cake/{o1_id}", headers=decor_headers).json()["data"]
        assert dec_detail["frosting_color"] is None
        assert dec_detail["fulfillment_type"] == "DELIVERY"

        assert client.post("/api/v1/decorator/board/start", json={"task_id": kt1["production_task_id"]}, headers=decor_headers).json()["status"] == 1
        qa1 = client.post(
            "/api/v1/decorator/board/submit-qa",
            headers=decor_headers,
            json={
                "task_id": kt1["production_task_id"],
                "cake_pic_url": preorder_cake["image_url"],
                "box_pic_url": "/images/cakes/vanilla_bean_fresh_cream.jpg",
            },
        ).json()
        assert qa1["status"] == 1

        # Sales Handoff (DELIVERY requires OUT_FOR_DELIVERY -> COMPLETED)
        h1_a = client.post("/api/v1/sales/remittance/confirm-handoff", json={"order_id": o1_id}, headers=sales_headers).json()
        assert h1_a["status"] == 1
        h1_b = client.post("/api/v1/sales/remittance/confirm-handoff", json={"order_id": o1_id}, headers=sales_headers).json()
        assert h1_b["status"] == 1

        # =====================================================================
        # FLOW 2: PRE_ORDER (24cm -> base + 40,000) + COD (Cash) + PICKUP (Self)
        # =====================================================================
        r2 = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "PICKUP",
                "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
                "due_time": "2099-12-25T16:00:00+07:00",
                "payment_method": "COD",
                "recipient_name": "E2E Flow2 Customer",
                "recipient_phone": "0905111002",
                "send_email_updates": False,
                "items": [
                    {
                        "cake_id": preorder_id,
                        "cake_name": preorder_cake["cake_name"],
                        "quantity": 1,
                        "selected_size_cm": 24.0,
                        "frosting_color": "",
                        "lettering_text": "Pickup Cash Test",
                    }
                ],
            },
        )
        assert r2.status_code == 200, r2.text
        d2 = r2.json()["data"]
        o2_id, o2_code = d2["order_id"], d2["order_code"]
        created_order_ids.append(o2_id)
        created_order_codes.append(o2_code)

        expected_total_2 = preorder_base + 40000.0
        assert float(d2["grand_total"]) == expected_total_2  # 0 shipping fee on PICKUP

        pending2 = client.get("/api/v1/sales/approvals/pending", headers=sales_headers).json()["data"]
        match2 = next((row for row in pending2 if row["order_id"] == o2_id), None)
        assert match2 is not None
        assert match2["fulfillment_type"] == "PICKUP"
        assert match2["pay_method"] == "COD"
        assert match2["is_cod"] is True
        assert "Frosting" not in match2["custom_specs"]

        assert client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={"order_id": o2_id, "approved": True}).json()["status"] == 1

        k_tasks2 = client.get("/api/v1/kitchen/board/tasks", headers=kitchen_headers).json()["data"]
        kt2 = next((t for t in k_tasks2 if t["order_id"] == o2_id), None)
        assert kt2 is not None and kt2["fulfillment_type"] == "PICKUP" and float(kt2["diameter_cm"]) == 24.0

        client.post("/api/v1/kitchen/board/start", json={"task_id": kt2["production_task_id"]}, headers=kitchen_headers)
        client.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": kt2["production_task_id"]}, headers=kitchen_headers)

        dec_detail2 = client.get(f"/api/v1/decorator/cake/{o2_id}", headers=decor_headers).json()["data"]
        assert dec_detail2["fulfillment_type"] == "PICKUP"
        assert dec_detail2["frosting_color"] is None

        client.post("/api/v1/decorator/board/start", json={"task_id": kt2["production_task_id"]}, headers=decor_headers)
        client.post(
            "/api/v1/decorator/board/submit-qa",
            headers=decor_headers,
            json={
                "task_id": kt2["production_task_id"],
                "cake_pic_url": preorder_cake["image_url"],
                "box_pic_url": "/images/cakes/vanilla_bean_fresh_cream.jpg",
            },
        )
        # Self pickup transitions directly to COMPLETED in confirm-handoff
        h2 = client.post("/api/v1/sales/remittance/confirm-handoff", json={"order_id": o2_id, "cod_collected": expected_total_2}, headers=sales_headers).json()
        assert h2["status"] == 1

        # =====================================================================
        # FLOW 3: READY_TO_EAT (16cm) + VIETQR (SePay) + PICKUP (Self)
        # =====================================================================
        r3 = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "PICKUP",
                "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
                "due_time": "2099-12-25T17:00:00+07:00",
                "payment_method": "VIETQR",
                "recipient_name": "E2E Flow3 Customer",
                "recipient_phone": "0905111003",
                "send_email_updates": False,
                "items": [
                    {
                        "cake_id": rte_id,
                        "cake_name": rte_cake["cake_name"],
                        "quantity": 1,
                        "selected_size_cm": 16.0,
                        "frosting_color": "",
                    }
                ],
            },
        )
        assert r3.status_code == 200, r3.text
        d3 = r3.json()["data"]
        o3_id, o3_code = d3["order_id"], d3["order_code"]
        created_order_ids.append(o3_id)
        created_order_codes.append(o3_code)
        assert float(d3["grand_total"]) == rte_base

        assert client.post(f"/api/v1/client/orders/{o3_code}/simulate-payment", headers=sales_headers).status_code == 200
        assert client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={"order_id": o3_id, "approved": True}).json()["status"] == 1

        # Verify NO production task created for READY_TO_EAT_ONLY, status READY_FOR_HANDOFF
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (o3_id,))
                assert cur.fetchone()["order_status"] == "READY_FOR_HANDOFF"
                cur.execute("SELECT COUNT(*) as cnt FROM production_tasks WHERE order_id = %s;", (o3_id,))
                assert cur.fetchone()["cnt"] == 0

        # =====================================================================
        # FLOW 4: READY_TO_EAT (16cm) + COD (Cash) + DELIVERY
        # =====================================================================
        r4 = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "DELIVERY",
                "delivery_address": "45 Nguyen Van Linh, Hai Chau, Da Nang",
                "due_time": "2099-12-25T18:00:00+07:00",
                "payment_method": "COD",
                "recipient_name": "E2E Flow4 Customer",
                "recipient_phone": "0905111004",
                "send_email_updates": False,
                "items": [
                    {
                        "cake_id": rte_id,
                        "cake_name": rte_cake["cake_name"],
                        "quantity": 1,
                        "selected_size_cm": 16.0,
                        "frosting_color": "",
                    }
                ],
            },
        )
        assert r4.status_code == 200, r4.text
        d4 = r4.json()["data"]
        o4_id, o4_code = d4["order_id"], d4["order_code"]
        created_order_ids.append(o4_id)
        created_order_codes.append(o4_code)
        assert float(d4["grand_total"]) == rte_base + (0.0 if rte_base >= 500000.0 else 15000.0)

        assert client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={"order_id": o4_id, "approved": True}).json()["status"] == 1
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (o4_id,))
                assert cur.fetchone()["order_status"] == "READY_FOR_HANDOFF"
                cur.execute("SELECT frosting_color FROM order_items WHERE order_id = %s;", (o4_id,))
                assert cur.fetchone()["frosting_color"] is None

    finally:
        # Restore stock & clean up all test orders and audit/notification logs cleanly
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE cakes SET daily_stock = %s WHERE cake_id = %s;",
                    (original_rte_stock, rte_id),
                )
                if created_order_ids:
                    cur.execute(
                        """
                        DELETE FROM qa_inspections
                        WHERE production_task_id IN (
                            SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[])
                        );
                        """,
                        (created_order_ids,),
                    )
                    cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                for code in created_order_codes:
                    cur.execute("DELETE FROM notifications WHERE link_url LIKE %s;", (f"%{code}%",))
                    cur.execute("DELETE FROM audit_logs WHERE target_ref LIKE %s;", (f"%{code}%",))


def test_ai_studio_order_preserves_custom_frosting_across_stations():
    """Verify AI Studio orders (blueprint_id != NULL) preserve custom frosting_color in Sales, Kitchen, and Decor."""
    client = TestClient(app)
    sales_headers = _get_sales_headers()
    kitchen_headers = _get_role_headers("KITCHEN")
    decor_headers = _get_role_headers("DECORATOR")
    session_id = str(uuid.uuid4())
    blueprint_id = str(uuid.uuid4())
    created_order_id = None
    created_order_code = None

    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' LIMIT 1;")
                cust_row = cur.fetchone()
                cust_id = cust_row["user_id"]
                cur.execute(
                    """
                    INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, concept_img_url)
                    VALUES (%s, %s, %s, %s);
                    """,
                    (
                        session_id,
                        cust_id,
                        "Custom Studio Pastel Blush Rose Cake",
                        "/images/cakes/vanilla_bean_fresh_cream.jpg",
                    ),
                )
                cur.execute(
                    """
                    INSERT INTO design_blueprints (blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color)
                    VALUES (%s, %s, 20.0, 2, 'Vanille de Madagascar', 'Pastel Blush Pink');
                    """,
                    (blueprint_id, session_id),
                )

        res = client.post(
            "/api/v1/client/orders",
            json={
                "blueprint_id": blueprint_id,
                "fulfillment_type": "DELIVERY",
                "delivery_address": "88 Bach Dang, Hai Chau, Da Nang",
                "due_time": "2099-12-26T14:00:00+07:00",
                "payment_method": "COD",
                "recipient_name": "E2E AI Studio Test",
                "recipient_phone": "0905222001",
                "send_email_updates": False,
                "items": [],
            },
        )
        assert res.status_code == 200, res.text
        data = res.json()["data"]
        created_order_id = data["order_id"]
        created_order_code = data["order_code"]

        pending = client.get("/api/v1/sales/approvals/pending", headers=sales_headers).json()["data"]
        match = next((row for row in pending if row["order_id"] == created_order_id), None)
        assert match is not None
        assert match["custom_specs"]["Frosting"] == "Pastel Blush Pink"

        detail = client.get(f"/api/v1/sales/orders/{created_order_id}", headers=sales_headers).json()["data"]
        assert detail["frosting_color"] == "Pastel Blush Pink"

        assert client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={"order_id": created_order_id, "approved": True}).json()["status"] == 1

        kt = next((t for t in client.get("/api/v1/kitchen/board/tasks", headers=kitchen_headers).json()["data"] if t["order_id"] == created_order_id), None)
        assert kt is not None and kt["frosting_color"] == "Pastel Blush Pink"
        client.post("/api/v1/kitchen/board/start", json={"task_id": kt["production_task_id"]}, headers=kitchen_headers)
        client.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": kt["production_task_id"]}, headers=kitchen_headers)

        dt = next((t for t in client.get("/api/v1/decorator/board/tasks", headers=decor_headers).json()["data"] if t["order_id"] == created_order_id), None)
        assert dt is not None and dt["frosting_color"] == "Pastel Blush Pink"
        dec_detail = client.get(f"/api/v1/decorator/cake/{created_order_id}", headers=decor_headers).json()["data"]
        assert dec_detail["frosting_color"] == "Pastel Blush Pink"

    finally:
        with get_db() as conn:
            with conn.cursor() as cur:
                if created_order_id:
                    cur.execute("DELETE FROM production_tasks WHERE order_id = %s;", (created_order_id,))
                    cur.execute("DELETE FROM payments WHERE order_id = %s;", (created_order_id,))
                    cur.execute("DELETE FROM order_items WHERE order_id = %s;", (created_order_id,))
                    cur.execute("DELETE FROM orders WHERE order_id = %s;", (created_order_id,))
                if created_order_code:
                    cur.execute("DELETE FROM notifications WHERE link_url LIKE %s;", (f"%{created_order_code}%",))
                    cur.execute("DELETE FROM audit_logs WHERE target_ref LIKE %s;", (f"%{created_order_code}%",))
                cur.execute("DELETE FROM design_blueprints WHERE blueprint_id = %s;", (blueprint_id,))
                cur.execute("DELETE FROM ai_design_sessions WHERE session_id = %s;", (session_id,))


def test_catalog_categories_dynamic_sync_and_category_icon():
    """Verify /client/catalog/categories includes cake_count + reflects live category changes, and /cakes includes category_icon."""
    client = TestClient(app)
    temp_cat_id = str(uuid.uuid4())
    temp_cat_name = f"QA Temp Pastry {temp_cat_id[:8]}"
    temp_cat_icon = "bakery_dining"

    try:
        # 1. Existing categories have cake_count (int) and cakes have category_icon
        r_cats = client.get("/api/v1/client/catalog/categories")
        assert r_cats.status_code == 200, r_cats.text
        cats = r_cats.json()["data"]
        assert len(cats) > 0
        for c in cats:
            assert {"category_id", "category_name", "icon", "cake_count"}.issubset(c.keys())
            assert isinstance(c["cake_count"], int)

        r_cakes = client.get("/api/v1/client/catalog/cakes")
        assert r_cakes.status_code == 200, r_cakes.text
        cakes = r_cakes.json()["data"]
        assert len(cakes) > 0
        assert "category_icon" in cakes[0]

        # 2. Create temporary category in PostgreSQL -> immediately visible via API with cake_count == 0
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO cake_categories (category_id, category_name, icon) VALUES (%s, %s, %s);",
                    (temp_cat_id, temp_cat_name, temp_cat_icon),
                )

        r_cats_after = client.get("/api/v1/client/catalog/categories")
        assert r_cats_after.status_code == 200
        matched = next((c for c in r_cats_after.json()["data"] if c["category_id"] == temp_cat_id), None)
        assert matched is not None
        assert matched["category_name"] == temp_cat_name
        assert matched["icon"] == temp_cat_icon
        assert matched["cake_count"] == 0
    finally:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM cake_categories WHERE category_id = %s;", (temp_cat_id,))


def test_custom_cake_name_and_image_linkage_e2e():
    """Verify custom order item data linkage: custom cake_name and image_url are preserved and not overwritten with catalog names."""
    client = TestClient(app)
    sales_headers = {"Authorization": f"Bearer {create_access_token({'sub': str(uuid.uuid4()), 'role': 'SALES', 'email': 'sales@customcakeai.com'})}"}

    # 1. Verify target order 1e46ed88-82b9-4e3a-bb57-40b6a1066ec4 if present in database
    target_order_id = "1e46ed88-82b9-4e3a-bb57-40b6a1066ec4"
    resp = client.get(f"/api/v1/sales/orders/{target_order_id}", headers=sales_headers)
    if resp.status_code == 200:
        order_data = resp.json()["data"]
        assert order_data["order_code"] == "CAKE-20261118-E1A5"
        assert order_data["cake_name"] == "Nobita Doraemon Celebration Cake (Personalized 2D Canvas)"
        assert order_data["image_url"] == "http://127.0.0.1:9000/customcakeai-media/concepts/163678d4-3c73-4495-a071-f6ead00d06fe.jpg"
        assert len(order_data["order_items"]) > 0
        item0 = order_data["order_items"][0]
        assert item0["cake_name"] == "Nobita Doraemon Celebration Cake (Personalized 2D Canvas)"
        assert item0["image_url"] == "http://127.0.0.1:9000/customcakeai-media/concepts/163678d4-3c73-4495-a071-f6ead00d06fe.jpg"

    # 2. Verify creation of new bespoke order preserves custom cake_name without catalog fallback
    session_id = str(uuid.uuid4())
    blueprint_id = str(uuid.uuid4())
    test_cake_name = "Sonic The Hedgehog High-Speed Blue Cake"
    test_concept_img = "http://127.0.0.1:9000/customcakeai-media/concepts/sonic-test.jpg"

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO ai_design_sessions (session_id, prompt_text, concept_img_url)
                VALUES (%s, %s, %s);
            """, (session_id, test_cake_name, test_concept_img))
            cur.execute("""
                INSERT INTO design_blueprints (blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color)
                VALUES (%s, %s, 18.0, 1, 'Vanille de Madagascar', '#BEE1E6');
            """, (blueprint_id, session_id))

    new_order_id = None
    try:
        order_payload = {
            "blueprint_id": blueprint_id,
            "fulfillment_type": "HOME_DELIVERY",
            "delivery_address": "123 Nguyen Van Linh, Da Nang",
            "due_time": "2099-12-27T10:00:00+07:00",
            "items": [
                {
                    "cake_id": "custom",
                    "cake_name": test_cake_name,
                    "image_url": test_concept_img,
                    "quantity": 1,
                    "selected_size_cm": 18.0,
                    "frosting_color": "#BEE1E6",
                    "lettering_text": "Happy Birthday Sonic"
                }
            ]
        }
        create_resp = client.post("/api/v1/client/orders", json=order_payload)
        assert create_resp.status_code == 200, create_resp.text
        created_order = create_resp.json()["data"]
        new_order_id = created_order["order_id"]

        # Fetch sales detail and assert bespoke cake name and image
        sales_detail = client.get(f"/api/v1/sales/orders/{new_order_id}", headers=sales_headers).json()["data"]
        assert sales_detail["cake_name"] == test_cake_name
        assert sales_detail["image_url"] == test_concept_img
        assert sales_detail["order_items"][0]["cake_name"] == test_cake_name
        assert sales_detail["order_items"][0]["image_url"] == test_concept_img
        assert "Botanical" not in sales_detail["cake_name"]
        assert "Botanical" not in sales_detail["order_items"][0]["cake_name"]
    finally:
        if new_order_id:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute("DELETE FROM payments WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("DELETE FROM order_items WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("DELETE FROM orders WHERE order_id = %s::uuid;", (new_order_id,))
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM design_blueprints WHERE blueprint_id = %s::uuid;", (blueprint_id,))
                cur.execute("DELETE FROM ai_design_sessions WHERE session_id = %s::uuid;", (session_id,))



def test_mixed_cart_ai_studio_and_menu_e2e():
    """
    Verify a mixed cart containing BOTH an AI Studio custom cake and Menu cakes
    (READY_TO_EAT + PRE_ORDER) preserves each item's exact name, image,
    stock deduction, and is_custom flag across Sales, Kitchen, and Decorator.
    """
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE role IN ('SALES', 'ADMIN') LIMIT 1;")
            sales_row = cur.fetchone()
    sales_uid = str(sales_row["user_id"]) if sales_row else "00000000-0000-0000-0000-000000000001"
    sales_headers = {"Authorization": f"Bearer {create_access_token({'sub': sales_uid, 'role': 'SALES'})}"}
    kitchen_headers = _get_role_headers("KITCHEN")
    decor_headers = _get_role_headers("DECORATOR")
    client = TestClient(app)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT cake_id, cake_name, image_url, daily_stock FROM cakes WHERE fulfillment_type = 'READY_TO_EAT' AND daily_stock >= 2 LIMIT 1;"
            )
            rte_cake = cur.fetchone()
            cur.execute(
                "SELECT cake_id, cake_name, image_url FROM cakes WHERE fulfillment_type = 'PRE_ORDER' AND cake_name <> 'Botanical Floral Garden Anniversary Cake' LIMIT 1;"
            )
            preorder_cake = cur.fetchone()

    assert rte_cake is not None and preorder_cake is not None
    rte_id = str(rte_cake["cake_id"])
    rte_stock_before = int(rte_cake["daily_stock"])
    preorder_id = str(preorder_cake["cake_id"])

    session_id = str(uuid.uuid4())
    blueprint_id = str(uuid.uuid4())
    custom_name = "Guitar 2-Year-Old Birthday Cake (Personalized 2D Canvas)"
    custom_img = "http://127.0.0.1:9000/customcakeai-media/concepts/guitar-mixed-test.jpg"

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO ai_design_sessions (session_id, prompt_text, concept_img_url) VALUES (%s, %s, %s);",
                (session_id, custom_name, custom_img),
            )
            cur.execute(
                "INSERT INTO design_blueprints (blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color) VALUES (%s, %s, 20.0, 1, 'Vanille de Madagascar', 'Pastel Lemon');",
                (blueprint_id, session_id),
            )

    new_order_id = None
    try:
        resp = client.post(
            "/api/v1/client/orders",
            json={
                "blueprint_id": blueprint_id,
                "fulfillment_type": "DELIVERY",
                "delivery_address": "16 Ly Thai To, Da Nang",
                "due_time": "2099-12-26T15:00:00+07:00",
                "payment_method": "COD",
                "recipient_name": "Mixed Cart Tester",
                "recipient_phone": "0905999888",
                "send_email_updates": False,
                "items": [
                    {
                        "cake_id": "BESPOKE-CANVAS-1",
                        "cake_name": custom_name,
                        "image_url": custom_img,
                        "quantity": 1,
                        "selected_size_cm": 20.0,
                        "frosting_color": "#FFF9C4",
                        "lettering_text": "Happy 2nd Birthday",
                    },
                    {
                        "cake_id": rte_id,
                        "cake_name": rte_cake["cake_name"],
                        "image_url": rte_cake["image_url"],
                        "quantity": 1,
                        "selected_size_cm": 16.0,
                    },
                    {
                        "cake_id": preorder_id,
                        "cake_name": preorder_cake["cake_name"],
                        "image_url": preorder_cake["image_url"],
                        "quantity": 1,
                        "selected_size_cm": 18.0,
                    },
                ],
            },
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()["data"]
        new_order_id = data["order_id"]
        assert data["order_flow_type"] == "MIXED_CONSOLIDATED"

        # Verify READY_TO_EAT stock was decremented even though blueprint_id was present
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s::uuid;", (rte_id,))
                rte_stock_after = int(cur.fetchone()["daily_stock"])
        assert rte_stock_after == rte_stock_before - 1

        # Verify Sales detail returns all 3 distinct items with exact images & is_custom flags
        sales_detail = client.get(f"/api/v1/sales/orders/{new_order_id}", headers=sales_headers).json()["data"]
        s_items = sales_detail["order_items"]
        assert len(s_items) == 3
        by_name = {it["cake_name"]: it for it in s_items}
        assert by_name[custom_name]["image_url"] == custom_img
        assert by_name[custom_name]["is_custom"] is True
        assert by_name[rte_cake["cake_name"]]["image_url"] == rte_cake["image_url"]
        assert by_name[rte_cake["cake_name"]]["is_custom"] is False
        assert by_name[rte_cake["cake_name"]]["item_fulfillment_type"] == "READY_TO_EAT"
        assert by_name[preorder_cake["cake_name"]]["image_url"] == preorder_cake["image_url"]
        assert by_name[preorder_cake["cake_name"]]["is_custom"] is False

        # Approve order -> Verify Kitchen & Decorator see all 3 items cleanly
        app_resp = client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={"order_id": new_order_id, "approved": True})
        assert app_resp.status_code == 200 and app_resp.json()["status"] == 1

        k_tasks = client.get("/api/v1/kitchen/board/tasks", headers=kitchen_headers).json()["data"]
        kt = next((t for t in k_tasks if t["order_id"] == new_order_id), None)
        assert kt is not None and len(kt["order_items"]) == 3
        k_by_name = {it["cake_name"]: it for it in kt["order_items"]}
        assert k_by_name[custom_name]["is_custom"] is True
        assert k_by_name[rte_cake["cake_name"]]["image_url"] == rte_cake["image_url"]

        dec_detail = client.get(f"/api/v1/decorator/cake/{new_order_id}", headers=decor_headers).json()["data"]
        assert len(dec_detail["order_items"]) == 3
        d_by_name = {it["cake_name"]: it for it in dec_detail["order_items"]}
        assert d_by_name[custom_name]["image_url"] == custom_img
        assert d_by_name[custom_name]["is_custom"] is True
        assert d_by_name[preorder_cake["cake_name"]]["is_custom"] is False
    finally:
        if new_order_id:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute("DELETE FROM production_tasks WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("DELETE FROM payments WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("DELETE FROM order_items WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("DELETE FROM orders WHERE order_id = %s::uuid;", (new_order_id,))
                    cur.execute("UPDATE cakes SET daily_stock = %s WHERE cake_id = %s::uuid;", (rte_stock_before, rte_id))
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM design_blueprints WHERE blueprint_id = %s::uuid;", (blueprint_id,))
                cur.execute("DELETE FROM ai_design_sessions WHERE session_id = %s::uuid;", (session_id,))
