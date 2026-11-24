import sys
import json
import httpx
import time
import random
from pathlib import Path

backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.database import get_db

BASE_URL = "http://127.0.0.1:8000"
TUNNEL_URL = "https://permit-belle-cartoon-wide.trycloudflare.com"

client_local = httpx.Client(base_url=BASE_URL, timeout=15.0)
client_tunnel = httpx.Client(base_url=TUNNEL_URL, timeout=20.0)

def run_fresh_order_e2e():
    print("=" * 80)
    print("  PART 2: CREATE & TRACE A FRESH CUSTOM ORDER (E2E WITH SEPAY & TUNNEL)")
    print("=" * 80)

    # Step 1: Create a fresh custom cake order via Client API
    print("\n--- STEP 1: CREATE FRESH CUSTOM ORDER ---")
    order_payload = {
        "fulfillment_type": "DELIVERY",
        "order_flow_type": "BESPOKE_PREORDER",
        "delivery_address": "120 Nguyen Thi Minh Khai, Da Nang",
        "recipient_name": "Demo Morning Test Customer",
        "recipient_phone": "0905888777",
        "recipient_email": "demo.customcake@gmail.com",
        "payment_method": "VIETQR",
        "blueprint_id": "594ee9d8-d65d-4774-8615-5b204cb433f2",
        "items": [
            {
                "cake_name": "Artisanal Celebration Cake",
                "quantity": 1,
                "selected_size_cm": 20.0,
                "frosting_color": "Blush Pink",
                "lettering_text": "Happy Morning Demo 2026"
            }
        ]
    }

    r_create = client_local.post("/api/v1/client/orders", json=order_payload)
    print(f"POST /api/v1/client/orders -> HTTP {r_create.status_code}")
    create_json = r_create.json()
    print("Order Create Response:", json.dumps(create_json, indent=2, ensure_ascii=False))
    assert r_create.status_code == 200, f"Order creation failed: {create_json}"

    order_data = create_json.get("data", {})
    fresh_order_id = str(order_data.get("order_id"))
    fresh_order_code = str(order_data.get("order_code"))
    fresh_grand_total = float(order_data.get("grand_total", 0.0))

    print(f"\n[FRESH ORDER CREATED]")
    print(f"  Order ID:    {fresh_order_id}")
    print(f"  Order Code:  {fresh_order_code}")
    print(f"  Grand Total: {fresh_grand_total:,.0f} VND")
    print(f"  Status:      {order_data.get('order_status')}")

    assert fresh_order_id and fresh_order_code
    assert order_data.get("order_status") == "SUBMITTED"

    # Step 2: Settle payment via SePay Webhook through Cloudflare Tunnel
    print("\n--- STEP 2: SETTLE PAYMENT VIA SEPAY WEBHOOK (TUNNEL & LOCAL) ---")
    sepay_tx_id = random.randint(100000000, 999999999)
    clean_code = fresh_order_code.replace("-", "").upper()

    sepay_payload = {
        "id": sepay_tx_id,
        "gateway": "VietinBank",
        "transactionDate": time.strftime("%Y-%m-%d %H:%M:%S"),
        "accountNumber": "10387654321",
        "subAccount": None,
        "code": None,
        "content": f"{clean_code} Thanh toan don hang {fresh_order_code} VietQR",
        "transferType": "in",
        "transferAmount": int(fresh_grand_total),
        "accumulated": 50000000,
        "referenceCode": f"FT{sepay_tx_id}"
    }

    print(f"Delivering SePay webhook via Cloudflare Tunnel: {TUNNEL_URL}/api/v1/webhook/sepay")
    try:
        r_webhook = client_tunnel.post("/api/v1/webhook/sepay", json=sepay_payload)
        print(f"TUNNEL POST /api/v1/webhook/sepay -> HTTP {r_webhook.status_code}")
        webhook_resp = r_webhook.json()
        print("Tunnel Response:", json.dumps(webhook_resp, indent=2, ensure_ascii=False))
        tunnel_success = r_webhook.status_code == 200
    except Exception as e:
        print(f"[TUNNEL WARNING] Error connecting to tunnel: {e}, falling back to local backend")
        tunnel_success = False

    if not tunnel_success:
        r_webhook = client_local.post("/api/v1/webhook/sepay", json=sepay_payload)
        print(f"LOCAL POST /api/v1/webhook/sepay -> HTTP {r_webhook.status_code}")
        webhook_resp = r_webhook.json()
        print("Local Response:", json.dumps(webhook_resp, indent=2, ensure_ascii=False))
        assert r_webhook.status_code == 200

    # Verify DB state post-webhook: payment settled & order status is PAID_PENDING_APPROVAL
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (fresh_order_id,))
            post_pay_status = cur.fetchone()["order_status"]
            cur.execute("SELECT payment_id, pay_method, amount, pay_status, sepay_tx_id FROM payments WHERE order_id = %s::uuid;", (fresh_order_id,))
            payment_row = cur.fetchone()

    print(f"\n[DB POST-PAYMENT]")
    print(f"  Order Status:   {post_pay_status}")
    print(f"  Payment ID:     {payment_row['payment_id']}")
    print(f"  Pay Method:     {payment_row['pay_method']}")
    print(f"  Pay Status:     {payment_row['pay_status']}")
    print(f"  SePay TxID:     {payment_row['sepay_tx_id']}")

    assert post_pay_status == "PAID_PENDING_APPROVAL", f"Expected PAID_PENDING_APPROVAL, got {post_pay_status}"
    assert payment_row["pay_status"] == "SUCCESS"

    # Step 3: Trigger Sales Approval for the fresh order
    print("\n--- STEP 3: SALES APPROVAL FOR FRESH ORDER ---")
    approve_url = f"/api/v1/sales/orders/{fresh_order_id}/approve"
    r_app = client_local.post(approve_url)
    print(f"POST {approve_url} -> HTTP {r_app.status_code}")
    app_json = r_app.json()
    print("Sales Approve Response:", json.dumps(app_json, indent=2, ensure_ascii=False))
    assert r_app.status_code == 200

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (fresh_order_id,))
            app_status = cur.fetchone()["order_status"]
            cur.execute("SELECT production_task_id, station_type, task_status FROM production_tasks WHERE order_id = %s::uuid;", (fresh_order_id,))
            task_row = cur.fetchone()

    assert app_status == "APPROVED_FOR_PRODUCTION"
    assert task_row is not None
    assert task_row["station_type"] == "KITCHEN"
    assert task_row["task_status"] == "PENDING"
    fresh_task_id = str(task_row["production_task_id"])
    print(f"[DB POST-APPROVAL] Task ID: {fresh_task_id}, Station: {task_row['station_type']}, Status: {task_row['task_status']}")

    # Step 4: Kitchen Station Lifecycle
    print("\n--- STEP 4: KITCHEN STATION (VERIFY -> START BAKING -> COMPLETE SPONGE) ---")
    r_kboard = client_local.get("/api/v1/kitchen/board/tasks")
    assert r_kboard.status_code == 200
    k_tasks = r_kboard.json().get("data", [])
    k_task = next((t for t in k_tasks if t.get("order_code") == fresh_order_code), None)
    assert k_task is not None, f"Order {fresh_order_code} not visible on Kitchen Board!"
    print(f"[KITCHEN BOARD] Order {fresh_order_code} found with status {k_task['task_status']}")

    # Start baking
    r_kbake = client_local.post("/api/v1/kitchen/board/start", json={"task_id": fresh_task_id})
    assert r_kbake.status_code == 200
    print(f"POST /api/v1/kitchen/board/start -> HTTP {r_kbake.status_code} (Order Baking)")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (fresh_order_id,))
            assert cur.fetchone()["order_status"] == "BAKING"

    # Complete sponge baking
    r_kdone = client_local.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": fresh_task_id})
    assert r_kdone.status_code == 200
    print(f"POST /api/v1/kitchen/board/complete-sponge -> HTTP {r_kdone.status_code} (Transferred to DECOR)")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (fresh_order_id,))
            assert cur.fetchone()["order_status"] == "DECORATING"
            cur.execute("SELECT station_type, task_status FROM production_tasks WHERE production_task_id = %s::uuid;", (fresh_task_id,))
            t = cur.fetchone()
            assert t["station_type"] == "DECOR"
            assert t["task_status"] == "PENDING"

    # Step 5: Decorator Station Lifecycle
    print("\n--- STEP 5: DECORATOR STATION (VERIFY -> START DECOR -> SUBMIT QA) ---")
    r_dboard = client_local.get("/api/v1/decorator/board/tasks")
    assert r_dboard.status_code == 200
    d_tasks = r_dboard.json().get("data", [])
    d_task = next((t for t in d_tasks if t.get("order_code") == fresh_order_code), None)
    assert d_task is not None, f"Order {fresh_order_code} not visible on Decorator Board!"
    print(f"[DECORATOR BOARD] Found Order {fresh_order_code}")
    print(f"  Station:          {d_task['station_type']}")
    print(f"  Status:           {d_task['task_status']}")
    print(f"  Custom Lettering: {d_task.get('custom_lettering')}")
    print(f"  Concept Image:    {d_task.get('concept_img_url')}")
    assert "Happy Morning Demo 2026" in (d_task.get("custom_lettering") or d_task.get("lettering_text"))

    # Start decorating
    r_dstart = client_local.post("/api/v1/decorator/board/start", json={"task_id": fresh_task_id})
    assert r_dstart.status_code == 200
    print(f"POST /api/v1/decorator/board/start -> HTTP {r_dstart.status_code} (Decorating In Progress)")

    # Submit QA Inspection
    qa_data = {
        "task_id": fresh_task_id,
        "cake_pic_url": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800",
        "box_pic_url": "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800",
    }
    r_dqa = client_local.post("/api/v1/decorator/board/submit-qa", json=qa_data)
    assert r_dqa.status_code == 200
    qa_resp = r_dqa.json()
    print("Submit QA Response:", json.dumps(qa_resp, indent=2, ensure_ascii=False))

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (fresh_order_id,))
            final_status = cur.fetchone()["order_status"]
            cur.execute("SELECT task_status, completed_at FROM production_tasks WHERE production_task_id = %s::uuid;", (fresh_task_id,))
            final_task = cur.fetchone()
            cur.execute("SELECT inspection_id FROM qa_inspections WHERE production_task_id = %s::uuid;", (fresh_task_id,))
            final_qa = cur.fetchone()

    print(f"\n[FINAL ORDER VERIFICATION]")
    print(f"  Order Status:   {final_status}")
    print(f"  Task Status:    {final_task['task_status']}")
    print(f"  Completed At:   {final_task['completed_at']}")
    print(f"  Inspection ID:  {final_qa['inspection_id']}")

    assert final_status == "READY_FOR_HANDOFF"
    assert final_task["task_status"] == "COMPLETED"
    assert final_qa is not None

    print("\n" + "=" * 80)
    print(f"  SUCCESS! FRESH ORDER #{fresh_order_code} FULL E2E LIFECYCLE VERIFIED!")
    print("=" * 80)

if __name__ == '__main__':
    run_fresh_order_e2e()
