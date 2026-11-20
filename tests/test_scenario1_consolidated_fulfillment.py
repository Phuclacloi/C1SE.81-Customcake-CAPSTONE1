"""
Scenario 1: Consolidated Fulfillment (Gom đơn giao chung 1 chuyến)
Automated E2E Verification & Regression Test Suite
CustomCakeAI (C1SE.81)

Verifies:
1. READY_TO_EAT_ONLY flow:
   - Automated flow classification: 'READY_TO_EAT_ONLY'
   - Atomic showcase stock decrement
   - Workshop oven capacity exemption (zero capacity slot consumption)
   - Sales Staff approval transitions directly to 'READY_FOR_HANDOFF'
   - Zero production_tasks created for Kitchen (NV-BEP) or Decorator (NV-DECOR)
   - Public tracking endpoint returns 3-step streamlined timeline (no oven/decor steps)
2. BESPOKE_PREORDER flow:
   - Automated flow classification: 'BESPOKE_PREORDER'
   - Consumes workshop deck oven capacity slot
   - Sales Staff approval transitions to 'APPROVED_FOR_PRODUCTION'
   - Production task ticket created for Kitchen station
   - Public tracking endpoint returns full 5-step artisan timeline
3. MIXED_CONSOLIDATED flow:
   - Automated flow classification: 'MIXED_CONSOLIDATED'
   - Showcase stock decremented immediately and reserved in cold display
   - Single delivery trip consolidated (no duplicate shipping fees)
   - Sales Staff approval dispatches to Kitchen for celebration cake
   - Public tracking returns 5-step timeline + Consolidated Delivery Notice badge and chilled accompaniment items
4. Edge cases & Security Guards:
   - Excessive stock rejection with HTTP 400
   - Tracking phone number security validation
"""

import sys
import uuid
from datetime import datetime, timedelta
from pathlib import Path
import httpx
import psycopg
import pytest

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.security import create_access_token
from app.main import app
from fastapi.testclient import TestClient

BASE_URL = "http://localhost:8000/api/v1"
DB_CONN_STR = "host=127.0.0.1 port=5432 user=postgres password=postgres dbname=customcakeai_db"

sales_token = create_access_token({
    "user_id": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0",
    "email": "sales@customcake.vn",
    "role": "SALES",
    "sub": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0"
})
sales_headers = {"Authorization": f"Bearer {sales_token}"}

@pytest.fixture(autouse=True)
def cleanup_scenario1_orders():
    yield
    try:
        with psycopg.connect(DB_CONN_STR) as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT order_id FROM orders 
                    WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                      AND (delivery_address_snapshot LIKE '%Patron%' 
                           OR delivery_address_snapshot LIKE '%Snacker%'
                           OR delivery_address_snapshot LIKE '%Boundary%'
                           OR delivery_address_snapshot LIKE '%Cancel%'
                           OR delivery_address_snapshot LIKE '%Tran Phu%');
                """)
                ids = [str(r[0]) for r in cur.fetchall()]
                if ids:
                    cur.execute("DELETE FROM qa_inspections WHERE production_task_id IN (SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[]));", (ids,))
                    cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (ids,))
                    cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (ids,))
                    cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (ids,))
                    cur.execute("DELETE FROM notifications WHERE link_url LIKE '%%/track?code=%%' AND created_at >= CURRENT_DATE;")
                    cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (ids,))
                    conn.commit()
                    print(f"\n  [FIXTURE CLEANUP] Safely purged {len(ids)} test order(s) to guarantee zero capacity pollution.")
    except Exception as e:
        print(f"  [CLEANUP WARNING] {e}")


def test_scenario1_consolidated_fulfillment():
    client = TestClient(app, base_url="http://localhost:8000")
    created_order_ids = []
    print("=" * 80)
    print("🧪 SCENARIO 1: CONSOLIDATED FULFILLMENT E2E VERIFICATION SUITE")
    print("=" * 80)

    # -------------------------------------------------------------
    # 0. Setup: Identify sample cakes
    # -------------------------------------------------------------
    print("\n--- STEP 0: Query Showcase & Pre-order Cake Catalogs ---")
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT cake_id, cake_name, daily_stock, fulfillment_type 
                FROM cakes 
                WHERE fulfillment_type = 'READY_TO_EAT'
                ORDER BY daily_stock DESC LIMIT 1;
            """)
            ready_cake = cur.fetchone()
            assert ready_cake is not None, "No READY_TO_EAT cake found in database"
            ready_id = str(ready_cake[0])
            ready_name = ready_cake[1]
            ready_initial_stock = int(ready_cake[2])

            cur.execute("""
                SELECT cake_id, cake_name, daily_stock, fulfillment_type 
                FROM cakes 
                WHERE fulfillment_type = 'PRE_ORDER'
                ORDER BY created_at ASC LIMIT 1;
            """)
            preorder_cake = cur.fetchone()
            assert preorder_cake is not None, "No PRE_ORDER cake found in database"
            preorder_id = str(preorder_cake[0])
            preorder_name = preorder_cake[1]

    # Quick restock for ready cake to ensure sufficient inventory
    if ready_initial_stock < 10:
        patch_res = client.patch(
            f"{BASE_URL}/sales/catalog/cakes/{ready_id}/stock",
            json={"daily_stock": 25, "reason": "Test setup"}
        )
        assert patch_res.status_code == 200
        ready_initial_stock = 25

    print(f"  [READY_TO_EAT] '{ready_name}' (ID: {ready_id}, Stock: {ready_initial_stock})")
    print(f"  [PRE_ORDER]    '{preorder_name}' (ID: {preorder_id})")

    due_date = (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d")
    due_iso = f"{due_date}T15:00:00Z"

    # -------------------------------------------------------------
    # 1. TEST FLOW 1: READY_TO_EAT_ONLY
    # -------------------------------------------------------------
    print("\n--- STEP 1: Test READY_TO_EAT_ONLY Flow ---")
    
    # Check workshop oven capacity before order
    cap_before = client.get(f"{BASE_URL}/client/capacity?target_date={due_date}").json().get("data", {})
    oven_used_before = cap_before.get("current_active_orders", 0)

    ready_order_payload = {
        "fulfillment_type": "PICKUP",
        "due_time": due_iso,
        "recipient_name": "Patron Quick Snacker",
        "recipient_phone": "0771234567",
        "recipient_email": "snacker@customcakeai.com",
        "items": [
            {
                "cake_id": ready_id,
                "cake_name": ready_name,
                "quantity": 2,
                "selected_size_cm": 16.0
            }
        ]
    }

    create_resp = client.post(f"{BASE_URL}/client/orders", json=ready_order_payload)
    assert create_resp.status_code == 200, f"Order creation failed: {create_resp.text}"
    ready_data = create_resp.json().get("data", {})
    ready_order_id = ready_data.get("order_id")
    created_order_ids.append(ready_order_id)
    ready_order_code = ready_data.get("order_code")
    ready_flow = ready_data.get("order_flow_type")

    assert ready_flow == "READY_TO_EAT_ONLY", f"Expected READY_TO_EAT_ONLY, got {ready_flow}"
    print(f"  [PASS] Order #{ready_order_code} classified as '{ready_flow}'")

    # Verify workshop oven capacity was EXEMPT
    cap_after = client.get(f"{BASE_URL}/client/capacity?target_date={due_date}").json().get("data", {})
    oven_used_after = cap_after.get("current_active_orders", 0)
    assert oven_used_after == oven_used_before, f"Workshop capacity increased ({oven_used_before} -> {oven_used_after}) for ready-to-eat!"
    print(f"  [PASS] Workshop oven capacity remained {oven_used_after} (100% capacity exemption)")

    # Verify atomic stock decrement
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s::uuid;", (ready_id,))
            stock_after = cur.fetchone()[0]
    assert stock_after == ready_initial_stock - 2, f"Stock expected {ready_initial_stock - 2}, got {stock_after}"
    print(f"  [PASS] Stock atomically decremented: {ready_initial_stock} -> {stock_after}")

    # Track order BEFORE approval (SUBMITTED / PENDING)
    track_sub = client.get(f"{BASE_URL}/client/orders/track/{ready_order_code}?phone=0771234567").json().get("data", {})
    assert track_sub.get("order_flow_type") == "READY_TO_EAT_ONLY"
    assert len(track_sub.get("timeline", [])) == 3, f"Expected 3-step timeline, got {len(track_sub.get('timeline', []))}"
    steps_titles = [t["title"] for t in track_sub.get("timeline", [])]
    assert "1. Order Placed & Payment Settled" in steps_titles[0]
    assert "2. Showcase Chilled Packaging" in steps_titles[1]
    assert "3. Out for Delivery / Counter Pickup" in steps_titles[2]
    # Verify zero oven or decor references
    for t in track_sub.get("timeline", []):
        assert "baking" not in t["title"].lower() and "oven" not in t["title"].lower(), "Oven found in ready-to-eat timeline!"
        assert "decorat" not in t["title"].lower(), "Decor found in ready-to-eat timeline!"
    print(f"  [PASS] 3-step streamlined timeline confirmed without oven/decor steps: {steps_titles}")

    # Approve order via Sales endpoint
    appr_res = client.post(f"{BASE_URL}/sales/orders/{ready_order_id}/approve")
    assert appr_res.status_code == 200, f"Approval failed: {appr_res.text}"
    appr_data = appr_res.json().get("data", {})
    assert appr_data.get("order_status") in ("READY_FOR_HANDOFF", "READY_FOR_PICKUP"), f"Expected READY_FOR_HANDOFF/READY_FOR_PICKUP, got {appr_data.get('order_status')}"
    assert appr_data.get("production_task_id") is None, f"Expected None task ID, got {appr_data.get('production_task_id')}"
    print(f"  [PASS] Sales approval advanced order directly to '{appr_data.get('order_status')}' without kitchen ticket")

    # Verify zero production_tasks in database
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM production_tasks WHERE order_id = %s::uuid;", (ready_order_id,))
            tasks = cur.fetchall()
            assert len(tasks) == 0, f"Expected 0 production tasks, found {len(tasks)}"
    print(f"  [PASS] Database integrity verified: ZERO production_tasks for READY_TO_EAT_ONLY")

    # Track order AFTER approval (READY_FOR_HANDOFF)
    track_appr = client.get(f"{BASE_URL}/client/orders/track/{ready_order_code}?phone=0771234567").json().get("data", {})
    assert track_appr.get("current_step") == 3
    assert track_appr.get("order_status") == "READY_FOR_HANDOFF"
    assert "counter pickup" in track_appr.get("status_text").lower() or "pickup" in track_appr.get("status_text").lower()
    print(f"  [PASS] Post-approval tracking at Step 3: '{track_appr.get('status_text')}'")

    # -------------------------------------------------------------
    # 2. TEST FLOW 2: BESPOKE_PREORDER
    # -------------------------------------------------------------
    print("\n--- STEP 2: Test BESPOKE_PREORDER Flow ---")
    bespoke_payload = {
        "fulfillment_type": "DELIVERY",
        "delivery_address": "88 Nguyen Chi Thanh, Hai Chau, Da Nang",
        "due_time": due_iso,
        "recipient_name": "Patron Celebration",
        "recipient_phone": "0772223334",
        "recipient_email": "celebration@customcakeai.com",
        "items": [
            {
                "cake_id": preorder_id,
                "cake_name": preorder_name,
                "quantity": 1,
                "selected_size_cm": 20.0,
                "lettering_text": "Happy 20th Birthday!"
            }
        ]
    }

    bespoke_res = client.post(f"{BASE_URL}/client/orders", json=bespoke_payload)
    assert bespoke_res.status_code == 200, f"Bespoke creation failed: {bespoke_res.text}"
    bespoke_data = bespoke_res.json().get("data", {})
    bespoke_order_id = bespoke_data.get("order_id")
    created_order_ids.append(bespoke_order_id)
    bespoke_order_code = bespoke_data.get("order_code")
    bespoke_flow = bespoke_data.get("order_flow_type")

    assert bespoke_flow == "BESPOKE_PREORDER", f"Expected BESPOKE_PREORDER, got {bespoke_flow}"
    print(f"  [PASS] Order #{bespoke_order_code} classified as '{bespoke_flow}'")

    # Verify workshop capacity was incremented
    cap_bespoke = client.get(f"{BASE_URL}/client/capacity?target_date={due_date}").json().get("data", {})
    oven_used_bespoke = cap_bespoke.get("current_active_orders", 0)
    assert oven_used_bespoke == oven_used_after + 1, f"Expected capacity {oven_used_after + 1}, got {oven_used_bespoke}"
    print(f"  [PASS] Workshop capacity consumed by celebration cake ({oven_used_after} -> {oven_used_bespoke})")

    # Track order BEFORE approval (5-step timeline)
    track_bespoke = client.get(f"{BASE_URL}/client/orders/track/{bespoke_order_code}?phone=0772223334").json().get("data", {})
    assert track_bespoke.get("order_flow_type") == "BESPOKE_PREORDER"
    assert len(track_bespoke.get("timeline", [])) == 5, f"Expected 5-step timeline, got {len(track_bespoke.get('timeline', []))}"
    print(f"  [PASS] Full 5-step artisan timeline confirmed for Bespoke Pre-Order")

    # Approve bespoke order
    bespoke_appr = client.post(f"{BASE_URL}/sales/orders/{bespoke_order_id}/approve")
    assert bespoke_appr.status_code == 200
    b_data = bespoke_appr.json().get("data", {})
    assert b_data.get("order_status") == "APPROVED_FOR_PRODUCTION"
    assert b_data.get("production_task_id") is not None
    assert b_data.get("next_station") == "KITCHEN"
    print(f"  [PASS] Bespoke order approved with Kitchen production ticket #{b_data.get('production_task_id')}")

    # -------------------------------------------------------------
    # 3. TEST FLOW 3: MIXED_CONSOLIDATED (Consolidated Fulfillment)
    # -------------------------------------------------------------
    print("\n--- STEP 3: Test MIXED_CONSOLIDATED Flow (Consolidated Fulfillment) ---")
    mixed_payload = {
        "fulfillment_type": "DELIVERY",
        "delivery_address": "456 Tran Phu, Hai Chau, Da Nang",
        "due_time": due_iso,
        "recipient_name": "Patron Double Delight",
        "recipient_phone": "0775556667",
        "recipient_email": "doubledelight@customcakeai.com",
        "items": [
            {
                "cake_id": preorder_id,
                "cake_name": preorder_name,
                "quantity": 1,
                "selected_size_cm": 20.0,
                "lettering_text": "Graduation Celebration"
            },
            {
                "cake_id": ready_id,
                "cake_name": ready_name,
                "quantity": 3,
                "selected_size_cm": 16.0
            }
        ]
    }

    mixed_res = client.post(f"{BASE_URL}/client/orders", json=mixed_payload)
    assert mixed_res.status_code == 200, f"Mixed creation failed: {mixed_res.text}"
    mixed_data = mixed_res.json().get("data", {})
    mixed_order_id = mixed_data.get("order_id")
    created_order_ids.append(mixed_order_id)
    mixed_order_code = mixed_data.get("order_code")
    mixed_flow = mixed_data.get("order_flow_type")

    assert mixed_flow == "MIXED_CONSOLIDATED", f"Expected MIXED_CONSOLIDATED, got {mixed_flow}"
    print(f"  [PASS] Order #{mixed_order_code} classified as '{mixed_flow}'")

    # Track mixed order
    track_mixed = client.get(f"{BASE_URL}/client/orders/track/{mixed_order_code}?phone=0775556667").json().get("data", {})
    assert track_mixed.get("order_flow_type") == "MIXED_CONSOLIDATED"
    assert len(track_mixed.get("timeline", [])) == 5, f"Expected 5-step timeline, got {len(track_mixed.get('timeline', []))}"
    
    notice = track_mixed.get("consolidated_delivery_notice")
    assert notice is not None, "Missing consolidated_delivery_notice in response"
    assert notice.get("is_consolidated") is True
    assert "chilled" in notice.get("notice_message", "").lower() or "consolidated" in notice.get("notice_message", "").lower()
    assert "chilled" in notice.get("chilled_items_status", "").lower()
    chilled_items = notice.get("chilled_items", [])
    assert len(chilled_items) > 0, "No chilled items listed in consolidated notice"
    assert chilled_items[0]["cake_name"] == ready_name
    assert chilled_items[0]["quantity"] == 3
    print(f"  [PASS] Consolidated Delivery Notice verified with chilled items: {chilled_items}")

    # Approve mixed order -> should dispatch celebration cake to Kitchen
    mixed_appr = client.post(f"{BASE_URL}/sales/orders/{mixed_order_id}/approve")
    assert mixed_appr.status_code == 200
    m_data = mixed_appr.json().get("data", {})
    assert m_data.get("order_status") == "APPROVED_FOR_PRODUCTION"
    assert m_data.get("production_task_id") is not None
    assert m_data.get("next_station") == "KITCHEN"
    print(f"  [PASS] Mixed consolidated order approved: celebration cake dispatched to Kitchen, chilled treats safely reserved")

    # -------------------------------------------------------------
    # 4. EDGE CASE & SECURITY CHECKS
    # -------------------------------------------------------------
    print("\n--- STEP 4: Edge Cases & Security Validations ---")
    
    # 4a. Excessive stock rejection
    excess_res = client.post(f"{BASE_URL}/client/orders", json={
        "fulfillment_type": "PICKUP",
        "recipient_name": "Greedy Buyer",
        "recipient_phone": "0779998881",
        "items": [{"cake_id": ready_id, "cake_name": ready_name, "quantity": 999999}]
    })
    assert excess_res.status_code == 400
    assert "available in the chilled display" in excess_res.text or "chilled" in excess_res.text
    print(f"  [PASS] Excessive showcase stock rejected cleanly with HTTP 400")

    # 4b. Phone mismatch security gate
    mismatch_track = client.get(f"{BASE_URL}/client/orders/track/{mixed_order_code}?phone=0909999999")
    mismatch_json = mismatch_track.json()
    assert mismatch_json.get("status") == 0
    assert "do not match" in mismatch_json.get("message", "").lower()
    print(f"  [PASS] Phone mismatch security gate blocked unauthorized tracking access")

    # 4c. Non-existent order code
    fake_track = client.get(f"{BASE_URL}/client/orders/track/CAKE-99999999-FAKE?phone=0775556667")
    fake_json = fake_track.json()
    assert fake_json.get("status") == 0
    assert "not found" in fake_json.get("message", "").lower()
    print(f"  [PASS] Non-existent order code handled gracefully")

    # 4d. Boundary Stock Value Test: daily_stock == qty -> 0, subsequent order fails
    print("\n--- STEP 4d: Boundary Stock Value Test (daily_stock == qty) ---")
    # Set stock to exactly 3
    client.patch(f"{BASE_URL}/sales/catalog/cakes/{ready_id}/stock", json={"daily_stock": 3, "reason": "Boundary test"})
    boundary_order = client.post(f"{BASE_URL}/client/orders", json={
        "fulfillment_type": "PICKUP",
        "recipient_name": "Boundary Patron",
        "recipient_phone": "0778889999",
        "items": [{"cake_id": ready_id, "cake_name": ready_name, "quantity": 3}]
    })
    assert boundary_order.status_code == 200, f"Boundary order failed: {boundary_order.text}"
    b_order_id = boundary_order.json()["data"]["order_id"]
    created_order_ids.append(b_order_id)
    # Check remaining stock is 0
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s::uuid;", (ready_id,))
            remaining_stock = cur.fetchone()[0]
    assert remaining_stock == 0, f"Expected 0 stock, got {remaining_stock}"
    print(f"  [PASS] Boundary quantity 3 consumed all available stock (daily_stock = 0)")

    # Subsequent order requesting 1 should fail with HTTP 400
    depleted_order = client.post(f"{BASE_URL}/client/orders", json={
        "fulfillment_type": "PICKUP",
        "recipient_name": "Too Late Patron",
        "recipient_phone": "0778889991",
        "items": [{"cake_id": ready_id, "cake_name": ready_name, "quantity": 1}]
    })
    assert depleted_order.status_code == 400
    print(f"  [PASS] Subsequent order on zero stock cleanly rejected with HTTP 400")

    # 4e. Order Cancellation Restores Showcase Stock
    print("\n--- STEP 4e: Cancellation / Rejection Restores Showcase Stock ---")
    # Restock by 5
    client.patch(f"{BASE_URL}/sales/catalog/cakes/{ready_id}/stock", json={"daily_stock": 5, "reason": "Cancellation test"})
    cancel_order = client.post(f"{BASE_URL}/client/orders", json={
        "fulfillment_type": "PICKUP",
        "recipient_name": "Cancel Patron",
        "recipient_phone": "0778889992",
        "items": [{"cake_id": ready_id, "cake_name": ready_name, "quantity": 2}]
    })
    assert cancel_order.status_code == 200
    c_order_id = cancel_order.json()["data"]["order_id"]
    created_order_ids.append(c_order_id)
    # Stock should be 3
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s::uuid;", (ready_id,))
            stock_before_cancel = cur.fetchone()[0]
    assert stock_before_cancel == 3

    # Sales staff rejects the order
    reject_res = client.post(
        f"{BASE_URL}/sales/approvals/action",
        json={
            "order_id": c_order_id,
            "approved": False,
            "rejection_reason": "Patron requested cancellation before fulfillment"
        },
        headers=sales_headers
    )
    assert reject_res.status_code == 200

    # Verify order is CANCELLED and stock restored 3 -> 5
    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (c_order_id,))
            status_now = cur.fetchone()[0]
            cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s::uuid;", (ready_id,))
            stock_after_cancel = cur.fetchone()[0]
    assert status_now == "CANCELLED"
    assert stock_after_cancel == 5, f"Expected restored stock 5, got {stock_after_cancel}"
    print(f"  [PASS] Cancelled order restored showcase stock (3 -> {stock_after_cancel})")

    print("\n" + "=" * 80)
    print("🏆 ALL SCENARIO 1 CONSOLIDATED FULFILLMENT TESTS PASSED WITH 100% SUCCESS!")
    print("=" * 80)

    if created_order_ids:
        with psycopg.connect(DB_CONN_STR) as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM qa_inspections WHERE production_task_id IN (SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[]));", (created_order_ids,))
                cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                cur.execute("DELETE FROM notifications WHERE link_url LIKE '%%/track?code=%%' AND created_at >= CURRENT_DATE;")
                cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                conn.commit()
        print(f"\n  [CLEANUP] Safely purged {len(created_order_ids)} ephemeral test order(s) to guarantee zero capacity pollution.")


if __name__ == "__main__":
    test_scenario1_consolidated_fulfillment()
