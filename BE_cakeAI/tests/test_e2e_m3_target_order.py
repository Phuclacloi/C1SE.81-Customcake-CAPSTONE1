import sys
import json
import httpx
from pathlib import Path

backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.database import get_db

BASE_URL = "http://127.0.0.1:8000"
TARGET_ORDER_ID = "0b2b45e3-63e4-4957-bac2-24bf519d7d36"
TARGET_ORDER_CODE = "CAKE-20261112-4E22"

client = httpx.Client(base_url=BASE_URL, timeout=15.0)

def run_target_order_e2e():
    print("=" * 80)
    print(f"  PART 1: TARGET ORDER #{TARGET_ORDER_CODE} LIFECYCLE VERIFICATION")
    print("=" * 80)

    # Step 0: Inspect pre-approval database state
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, order_status, grand_total, due_time, order_flow_type
                FROM orders WHERE order_id = %s::uuid;
            """, (TARGET_ORDER_ID,))
            pre_order = cur.fetchone()
            cur.execute("SELECT COUNT(*) as cnt FROM production_tasks WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            pre_tasks = cur.fetchone()["cnt"]

    print(f"[PRE-STATE] Order Code: {pre_order['order_code']}")
    print(f"[PRE-STATE] Initial Order Status: {pre_order['order_status']}")
    print(f"[PRE-STATE] Initial Production Tasks Count: {pre_tasks}")
    assert pre_order['order_status'] == 'PAID_PENDING_APPROVAL', f"Expected PAID_PENDING_APPROVAL, got {pre_order['order_status']}"
    assert pre_tasks == 0, f"Expected 0 production tasks, got {pre_tasks}"

    # Step 1: Trigger Sales Approval
    print("\n--- STEP 1: TRIGGER SALES APPROVAL ---")
    approve_url = f"/api/v1/sales/orders/{TARGET_ORDER_ID}/approve"
    r_approve = client.post(approve_url)
    print(f"POST {approve_url} -> HTTP {r_approve.status_code}")
    approve_json = r_approve.json()
    print("Response:", json.dumps(approve_json, indent=2, ensure_ascii=False))
    assert r_approve.status_code == 200, f"Approve failed with HTTP {r_approve.status_code}"

    # Verify DB state post-approval
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status, approved_by_id FROM orders WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            order_row = cur.fetchone()
            cur.execute("SELECT production_task_id, station_type, task_status FROM production_tasks WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            task_row = cur.fetchone()

    print(f"[DB POST-APPROVAL] order_status: {order_row['order_status']}")
    print(f"[DB POST-APPROVAL] approved_by_id: {order_row['approved_by_id']}")
    print(f"[DB POST-APPROVAL] station_type: {task_row['station_type']}, task_status: {task_row['task_status']}")
    assert order_row['order_status'] == 'APPROVED_FOR_PRODUCTION'
    assert task_row is not None
    assert task_row['station_type'] == 'KITCHEN'
    assert task_row['task_status'] == 'PENDING'
    production_task_id = str(task_row['production_task_id'])
    print(f"[DB POST-APPROVAL] Spawned production_task_id: {production_task_id}")

    # Step 2: Verify Kitchen Board Tasks
    print("\n--- STEP 2: VERIFY KITCHEN BOARD TASKS ---")
    r_kitchen = client.get("/api/v1/kitchen/board/tasks")
    print(f"GET /api/v1/kitchen/board/tasks -> HTTP {r_kitchen.status_code}")
    kitchen_json = r_kitchen.json()
    assert r_kitchen.status_code == 200
    kitchen_tasks = kitchen_json.get("data", [])
    target_k_task = next((t for t in kitchen_tasks if t.get("order_code") == TARGET_ORDER_CODE or t.get("order_id") == TARGET_ORDER_ID), None)
    assert target_k_task is not None, f"Order {TARGET_ORDER_CODE} not found in kitchen tasks!"

    print(f"[KITCHEN BOARD] Found Task ID: {target_k_task['production_task_id']}")
    print(f"[KITCHEN BOARD] Order Code: {target_k_task['order_code']}")
    print(f"[KITCHEN BOARD] Station: {target_k_task['station_type']}")
    print(f"[KITCHEN BOARD] Status: {target_k_task['task_status']}")
    print(f"[KITCHEN BOARD] Sponge Flavor: {target_k_task['sponge_flavor']}")
    print(f"[KITCHEN BOARD] Concept Image URL: {target_k_task['concept_img_url']}")
    print(f"[KITCHEN BOARD] Customer: {target_k_task['customer_name']} ({target_k_task['customer_phone']})")

    assert target_k_task['station_type'] == 'KITCHEN'
    assert target_k_task['task_status'] == 'PENDING'
    assert target_k_task['sponge_flavor'] == 'Vanille de Madagascar'
    assert "7ff3b1c7-9e7d-4f54-ad5b-e0871072d991.jpg" in target_k_task['concept_img_url']

    # Step 3: Start Baking in Kitchen
    print("\n--- STEP 3: START BAKING IN KITCHEN ---")
    start_payload = {"task_id": production_task_id}
    r_start = client.post("/api/v1/kitchen/board/start", json=start_payload)
    print(f"POST /api/v1/kitchen/board/start -> HTTP {r_start.status_code}")
    start_json = r_start.json()
    print("Response:", json.dumps(start_json, indent=2, ensure_ascii=False))
    assert r_start.status_code == 200

    # Verify DB state post-start baking
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            o_status = cur.fetchone()['order_status']
            cur.execute("SELECT task_status, assigned_staff_id FROM production_tasks WHERE production_task_id = %s::uuid;", (production_task_id,))
            t_row = cur.fetchone()

    print(f"[DB POST-START] order_status: {o_status}")
    print(f"[DB POST-START] task_status: {t_row['task_status']}")
    print(f"[DB POST-START] assigned_staff_id: {t_row['assigned_staff_id']}")
    assert o_status == 'BAKING'
    assert t_row['task_status'] == 'IN_PROGRESS'

    # Step 4: Complete Sponge in Kitchen (Handoff to Decorator)
    print("\n--- STEP 4: COMPLETE SPONGE IN KITCHEN ---")
    complete_payload = {"task_id": production_task_id}
    r_complete = client.post("/api/v1/kitchen/board/complete-sponge", json=complete_payload)
    print(f"POST /api/v1/kitchen/board/complete-sponge -> HTTP {r_complete.status_code}")
    complete_json = r_complete.json()
    print("Response:", json.dumps(complete_json, indent=2, ensure_ascii=False))
    assert r_complete.status_code == 200

    # Verify DB state post-sponge completion
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            o_status = cur.fetchone()['order_status']
            cur.execute("SELECT station_type, task_status FROM production_tasks WHERE production_task_id = %s::uuid;", (production_task_id,))
            t_row = cur.fetchone()

    print(f"[DB POST-SPONGE] order_status: {o_status}")
    print(f"[DB POST-SPONGE] station_type: {t_row['station_type']}")
    print(f"[DB POST-SPONGE] task_status: {t_row['task_status']}")
    assert o_status == 'DECORATING'
    assert t_row['station_type'] == 'DECOR'
    assert t_row['task_status'] == 'PENDING'

    # Step 5: Verify Decorator Board Tasks
    print("\n--- STEP 5: VERIFY DECORATOR BOARD TASKS ---")
    r_decor = client.get("/api/v1/decorator/board/tasks")
    print(f"GET /api/v1/decorator/board/tasks -> HTTP {r_decor.status_code}")
    decor_json = r_decor.json()
    assert r_decor.status_code == 200
    decor_tasks = decor_json.get("data", [])
    target_d_task = next((t for t in decor_tasks if t.get("order_code") == TARGET_ORDER_CODE or t.get("order_id") == TARGET_ORDER_ID), None)
    assert target_d_task is not None, f"Order {TARGET_ORDER_CODE} not found in decorator tasks!"

    print(f"[DECORATOR BOARD] Task ID: {target_d_task['production_task_id']}")
    print(f"[DECORATOR BOARD] Station: {target_d_task['station_type']}")
    print(f"[DECORATOR BOARD] Status: {target_d_task['task_status']}")
    print(f"[DECORATOR BOARD] Custom Lettering: {target_d_task.get('custom_lettering')}")
    print(f"[DECORATOR BOARD] Lettering Text: {target_d_task.get('lettering_text')}")
    print(f"[DECORATOR BOARD] Concept Image URL: {target_d_task.get('concept_img_url')}")
    print(f"[DECORATOR BOARD] Customer: {target_d_task.get('customer_name')}")

    assert target_d_task['station_type'] == 'DECOR'
    assert target_d_task['task_status'] == 'PENDING'
    assert "Chúc mừng sinh nhật hoàng" in (target_d_task.get('custom_lettering') or target_d_task.get('lettering_text'))
    assert "7ff3b1c7-9e7d-4f54-ad5b-e0871072d991.jpg" in target_d_task['concept_img_url']

    # Verify Decorator Technical Cake Blueprint
    r_blueprint = client.get(f"/api/v1/decorator/cake/{TARGET_ORDER_CODE}")
    print(f"GET /api/v1/decorator/cake/{TARGET_ORDER_CODE} -> HTTP {r_blueprint.status_code}")
    bp_json = r_blueprint.json().get("data", {})
    print(f"[BLUEPRINT] Lettering: {bp_json.get('lettering_text')}")
    print(f"[BLUEPRINT] Image: {bp_json.get('concept_img_url')}")
    assert "Chúc mừng sinh nhật hoàng" in bp_json.get('lettering_text', '')

    # Step 6: Start Decorating
    print("\n--- STEP 6: START DECORATING ---")
    start_decor_payload = {"task_id": production_task_id}
    r_start_decor = client.post("/api/v1/decorator/board/start", json=start_decor_payload)
    print(f"POST /api/v1/decorator/board/start -> HTTP {r_start_decor.status_code}")
    start_decor_json = r_start_decor.json()
    print("Response:", json.dumps(start_decor_json, indent=2, ensure_ascii=False))
    assert r_start_decor.status_code == 200

    # Verify DB state post-start decorating
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            o_status = cur.fetchone()['order_status']
            cur.execute("SELECT task_status, assigned_staff_id FROM production_tasks WHERE production_task_id = %s::uuid;", (production_task_id,))
            t_row = cur.fetchone()

    print(f"[DB POST-START-DECOR] order_status: {o_status}")
    print(f"[DB POST-START-DECOR] task_status: {t_row['task_status']}")
    assert o_status == 'DECORATING'
    assert t_row['task_status'] == 'IN_PROGRESS'

    # Step 7: Submit Dual-Photo QA Inspection & Handoff
    print("\n--- STEP 7: SUBMIT QA INSPECTION & HANDOFF ---")
    qa_payload = {
        "task_id": production_task_id,
        "cake_pic_url": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800",
        "box_pic_url": "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800",
    }
    r_qa = client.post("/api/v1/decorator/board/submit-qa", json=qa_payload)
    print(f"POST /api/v1/decorator/board/submit-qa -> HTTP {r_qa.status_code}")
    qa_json = r_qa.json()
    print("Response:", json.dumps(qa_json, indent=2, ensure_ascii=False))
    assert r_qa.status_code == 200

    # Verify DB state post-QA submission
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s::uuid;", (TARGET_ORDER_ID,))
            o_status = cur.fetchone()['order_status']
            cur.execute("SELECT station_type, task_status, completed_at FROM production_tasks WHERE production_task_id = %s::uuid;", (production_task_id,))
            t_row = cur.fetchone()
            cur.execute("SELECT inspection_id, cake_pic, box_pic, inspected_at FROM qa_inspections WHERE production_task_id = %s::uuid;", (production_task_id,))
            qa_row = cur.fetchone()

    print(f"[DB POST-QA] order_status: {o_status}")
    print(f"[DB POST-QA] task_status: {t_row['task_status']}")
    print(f"[DB POST-QA] completed_at: {t_row['completed_at']}")
    print(f"[DB POST-QA] inspection_id: {qa_row['inspection_id']}")
    print(f"[DB POST-QA] cake_pic: {qa_row['cake_pic']}")
    print(f"[DB POST-QA] box_pic: {qa_row['box_pic']}")

    assert o_status == 'READY_FOR_HANDOFF'
    assert t_row['task_status'] == 'COMPLETED'
    assert qa_row is not None

    print("\n" + "=" * 80)
    print(f"  SUCCESS! ORDER #{TARGET_ORDER_CODE} COMPLETED FULL E2E LIFECYCLE!")
    print("=" * 80)

if __name__ == '__main__':
    run_target_order_e2e()
