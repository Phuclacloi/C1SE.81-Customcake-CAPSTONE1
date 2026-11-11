import sys
import time
from datetime import datetime, timedelta
import httpx

BE = "http://localhost:8000/api/v1"

import pytest
import psycopg

DB_CONN_STR = "host=127.0.0.1 port=5432 user=postgres password=postgres dbname=customcakeai_db"

@pytest.fixture(autouse=True)
def cleanup_dual_track_orders():
    yield
    try:
        with psycopg.connect(DB_CONN_STR) as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT order_id FROM orders 
                    WHERE created_at >= CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                      AND (delivery_address_snapshot LIKE '%Celebration Customer%' 
                           OR delivery_address_snapshot LIKE '%Excessive Customer%'
                           OR delivery_address_snapshot LIKE '%123 Tran Phu%');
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
                    print(f"\n  [FIXTURE CLEANUP] Safely purged {len(ids)} dual-track test order(s).")
    except Exception as e:
        print(f"  [CLEANUP WARNING] {e}")


def test_dual_track_e2e():
    client = httpx.Client(timeout=30.0)
    created_order_ids = []
    print("=" * 70)
    print("🧪 DUAL-TRACK FULFILLMENT E2E VERIFICATION SUITE")
    print("=" * 70)

    # 1. Verify Catalog Endpoints
    print("\n--- STEP 1: Verify Catalog API Schema & Fields ---")
    resp = client.get(f"{BE}/sales/catalog/cakes")
    assert resp.status_code == 200, f"Sales catalog failed: {resp.status_code}"
    sales_cakes = resp.json().get("data", [])
    assert len(sales_cakes) > 0, "No cakes found in sales catalog"
    
    # Check fields present
    first_cake = sales_cakes[0]
    assert "dailyStock" in first_cake or "daily_stock" in first_cake, "Missing dailyStock"
    assert "fulfillmentType" in first_cake or "fulfillment_type" in first_cake, "Missing fulfillmentType"
    assert "prepTimeMinutes" in first_cake or "prep_time_minutes" in first_cake, "Missing prepTimeMinutes"
    print(f"  [PASS] Sales Catalog returned {len(sales_cakes)} cakes with Dual-Track fields.")

    resp_client = client.get(f"{BE}/client/catalog/cakes")
    assert resp_client.status_code == 200, f"Client catalog failed: {resp_client.status_code}"
    client_cakes = resp_client.json().get("data", [])
    assert len(client_cakes) > 0, "No cakes found in client catalog"
    c_first = client_cakes[0]
    assert "daily_stock" in c_first, "Missing daily_stock in client catalog"
    assert "fulfillment_type" in c_first, "Missing fulfillment_type in client catalog"
    print(f"  [PASS] Client Catalog returned {len(client_cakes)} cakes with Dual-Track fields.")

    # Find a READY_TO_EAT cake and a PRE_ORDER cake
    ready_cake = next((c for c in sales_cakes if (c.get("fulfillmentType") or c.get("fulfillment_type")) == "READY_TO_EAT"), None)
    assert ready_cake is not None, "No READY_TO_EAT cake found in database"
    preorder_cake = next((c for c in sales_cakes if (c.get("fulfillmentType") or c.get("fulfillment_type")) == "PRE_ORDER"), None)
    assert preorder_cake is not None, "No PRE_ORDER cake found in database"

    ready_id = ready_cake["id"]
    ready_name = ready_cake["name"]
    preorder_id = preorder_cake["id"]
    preorder_name = preorder_cake["name"]
    print(f"  Found Ready-to-Eat Cake: '{ready_name}' (ID: {ready_id})")
    print(f"  Found Pre-Order Cake:    '{preorder_name}' (ID: {preorder_id})")

    # 2. Test Quick Restock API
    print("\n--- STEP 2: Verify Quick Restock Endpoint ---")
    restock_target = 15
    patch_resp = client.patch(
        f"{BE}/sales/catalog/cakes/{ready_id}/stock",
        json={"daily_stock": restock_target, "reason": "Test Suite Setup"}
    )
    assert patch_resp.status_code == 200, f"Restock failed: {patch_resp.text}"
    patch_data = patch_resp.json().get("data", {})
    assert patch_data.get("daily_stock") == restock_target, f"Expected {restock_target}, got {patch_data.get('daily_stock')}"
    print(f"  [PASS] Quick Restock PATCH set '{ready_name}' stock to {restock_target}.")

    # 3. Test Ready-to-Eat Order Placement: Stock Decrement & Workshop Capacity Exemption
    print("\n--- STEP 3: Ready-to-Eat Order Placement & Capacity Exemption ---")
    due_date = (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d")
    
    # Check initial oven capacity for that date
    cap_resp_before = client.get(f"{BE}/client/capacity?target_date={due_date}")
    assert cap_resp_before.status_code == 200, f"Capacity check failed: {cap_resp_before.text}"
    cap_data_before = cap_resp_before.json().get("data", {})
    used_before = cap_data_before.get("current_active_orders", 0)

    # Place order for 2 units of Ready-to-Eat cake
    order_payload = {
        "fulfillment_type": "PICKUP",
        "due_time": f"{due_date}T15:00:00Z",
        "recipient_name": "Test Ready-to-Eat Customer",
        "recipient_phone": "0905111222",
        "recipient_email": "readytoeat@customcakeai.com",
        "items": [
            {
                "cake_id": ready_id,
                "cake_name": ready_name,
                "quantity": 2,
                "selected_size_cm": 16.0
            }
        ]
    }
    order_resp = client.post(f"{BE}/client/orders", json=order_payload)
    assert order_resp.status_code == 200, f"Ready-to-eat order failed: {order_resp.text}"
    order_data = order_resp.json().get("data", {})
    order_id = order_data.get("order_id")
    if order_id:
        created_order_ids.append(order_id)
    print(f"  [PASS] Created Ready-to-Eat Order '{order_data.get('order_code')}' (ID: {order_id}).")

    # Verify stock decremented by 2
    cat_after = client.get(f"{BE}/sales/catalog/cakes").json().get("data", [])
    updated_ready = next((c for c in cat_after if c["id"] == ready_id), None)
    expected_stock = restock_target - 2
    actual_stock = updated_ready.get("dailyStock") if "dailyStock" in updated_ready else updated_ready.get("daily_stock")
    assert actual_stock == expected_stock, f"Expected stock {expected_stock}, got {actual_stock}"
    print(f"  [PASS] Atomic stock decrement verified: {restock_target} -> {actual_stock}.")

    # Verify oven capacity DID NOT increase (Capacity Exemption verified!)
    cap_resp_after = client.get(f"{BE}/client/capacity?target_date={due_date}")
    cap_data_after = cap_resp_after.json().get("data", {})
    used_after = cap_data_after.get("current_active_orders", 0)
    assert used_after == used_before, f"Workshop capacity increased from {used_before} to {used_after} for a Ready-to-Eat order!"
    print(f"  [PASS] Workshop oven capacity count remained {used_after} (100% capacity exemption for ready-to-eat!).")

    # 4. Test Pre-Order Cake Placement: Consumes Workshop Capacity & Leaves Stock Untouched
    print("\n--- STEP 4: Pre-Order Cake Placement & Workshop Capacity Occupation ---")
    preorder_payload = {
        "fulfillment_type": "DELIVERY",
        "delivery_address": "123 Tran Phu, Da Nang",
        "due_time": f"{due_date}T16:00:00Z",
        "recipient_name": "Test Celebration Customer",
        "recipient_phone": "0905333444",
        "recipient_email": "celebration@customcakeai.com",
        "items": [
            {
                "cake_id": preorder_id,
                "cake_name": preorder_name,
                "quantity": 1,
                "selected_size_cm": 20.0,
                "lettering_text": "Happy Birthday Test!"
            }
        ]
    }
    pre_resp = client.post(f"{BE}/client/orders", json=preorder_payload)
    assert pre_resp.status_code == 200, f"Pre-order failed: {pre_resp.text}"
    pre_data = pre_resp.json().get("data", {})
    pre_order_id = pre_data.get("order_id")
    if pre_order_id:
        created_order_ids.append(pre_order_id)
    print(f"  [PASS] Created Pre-Order '{pre_data.get('order_code')}'.")

    # Verify oven capacity increased by 1
    cap_resp_pre = client.get(f"{BE}/client/capacity?target_date={due_date}")
    used_pre = cap_resp_pre.json().get("data", {}).get("current_active_orders", 0)
    assert used_pre == used_after + 1, f"Expected capacity {used_after + 1}, got {used_pre}"
    print(f"  [PASS] Workshop oven capacity correctly incremented by 1 slot ({used_after} -> {used_pre}).")

    # 5. Test Insufficient Stock Guard
    print("\n--- STEP 5: Insufficient Showcase Stock Guard ---")
    excessive_qty = actual_stock + 100
    excess_payload = {
        "fulfillment_type": "PICKUP",
        "due_time": f"{due_date}T15:00:00Z",
        "recipient_name": "Excessive Customer",
        "recipient_phone": "0905999999",
        "items": [
            {
                "cake_id": ready_id,
                "cake_name": ready_name,
                "quantity": excessive_qty,
                "selected_size_cm": 16.0
            }
        ]
    }
    excess_resp = client.post(f"{BE}/client/orders", json=excess_payload)
    assert excess_resp.status_code == 400, f"Expected HTTP 400 for excessive stock, got {excess_resp.status_code}"
    err_json = excess_resp.json()
    err_msg = str(err_json)
    print(f"  [PASS] Rejected excessive quantity order with HTTP 400: {err_msg[:100]}...")

    # Verify stock remained unchanged
    cat_final = client.get(f"{BE}/sales/catalog/cakes").json().get("data", [])
    final_ready = next((c for c in cat_final if c["id"] == ready_id), None)
    final_stock = final_ready.get("dailyStock") if "dailyStock" in final_ready else final_ready.get("daily_stock")
    assert final_stock == actual_stock, f"Stock was modified on failed transaction: {final_stock} vs {actual_stock}"
    print(f"  [PASS] Stock rollback confirmed: stock remains {final_stock}.")

    print("\n" + "=" * 70)
    print("🏆 ALL DUAL-TRACK FULFILLMENT TESTS PASSED WITH 100% SUCCESS!")
    print("=" * 70)

    if created_order_ids:
        try:
            with psycopg.connect(DB_CONN_STR) as conn:
                with conn.cursor() as cur:
                    cur.execute("DELETE FROM qa_inspections WHERE production_task_id IN (SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[]));", (created_order_ids,))
                    cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    cur.execute("DELETE FROM notifications WHERE link_url LIKE '%%/track?code=%%' AND created_at >= CURRENT_DATE;")
                    cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (created_order_ids,))
                    conn.commit()
            print(f"  [CLEANUP] Safely purged {len(created_order_ids)} ephemeral test order(s).")
        except Exception as e:
            print(f"  [CLEANUP WARNING] Failed to purge test orders: {e}")

run_dual_track_e2e = test_dual_track_e2e

if __name__ == "__main__":
    run_dual_track_e2e()
