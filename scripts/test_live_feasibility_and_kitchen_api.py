import urllib.request
import json
import uuid
import sys
import psycopg

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

BASE_URL = "http://127.0.0.1:8000"

print("=" * 80)
print("  TESTING LIVE KITCHEN & FEASIBILITY ENGINE ENDPOINTS (:8000)")
print("  Principal Investigator: Thông (CustomCakeAI Lead Engineer - RQ3)")
print("=" * 80)

# Helper function
def post_json(path: str, data: dict):
    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        return resp.status, json.loads(resp.read().decode("utf-8"))

# ------------------------------------------------------------------------------
# 1. TEST FEASIBILITY VALIDATION (/api/feasibility/validate & /api/v1/feasibility/validate)
# ------------------------------------------------------------------------------
print("\n--- 1. TESTING FEASIBILITY VALIDATION ENDPOINTS ---")

# Test 1.1: Valid 2-tier cake (24cm base, 18cm top, Butter Cake)
valid_payload = {
    "tiers": 2,
    "base_diameter_cm": 24.0,
    "sponge_flavor": "Butter Cake",
    "total_height_cm": 20.0,
    "tiers_info": [
        {"tier_index": 1, "diameter_cm": 24.0, "height_cm": 10.0},
        {"tier_index": 2, "diameter_cm": 18.0, "height_cm": 10.0}
    ]
}
status_code, res = post_json("/api/feasibility/validate", valid_payload)
assert status_code == 200 and res["data"]["is_feasible"] is True, f"Failed: {res}"
print(f"[PASS] POST /api/feasibility/validate (Valid 2-tier) | Status: {res['data']['status']} | Score: {res['data']['score']}")

# Test 1.2: Phi lý 1 - Đầu to đít teo (16cm đáy, 22cm đỉnh)
top_heavy_payload = {
    "tiers": 2,
    "base_diameter_cm": 16.0,
    "sponge_flavor": "Butter Cake",
    "tiers_info": [
        {"tier_index": 1, "diameter_cm": 16.0, "height_cm": 10.0},
        {"tier_index": 2, "diameter_cm": 22.0, "height_cm": 10.0}
    ]
}
status_code, res = post_json("/api/v1/feasibility/validate", top_heavy_payload)
assert status_code == 200 and res["data"]["is_feasible"] is False, f"Failed: {res}"
print(f"[PASS] POST /api/v1/feasibility/validate (Đầu to đít teo) | Violations: {res['data']['violations'][0][:50]}...")
print(f"       Gợi ý thông minh: {res['data']['suggestions'][0]}")

# Test 1.3: Phi lý 2 - Cốt Chiffon 3 tầng nặng 6kg
chiffon_3tier_payload = {
    "tiers": 3,
    "base_diameter_cm": 24.0,
    "sponge_flavor": "Vanilla Chiffon",
    "tiers_info": [
        {"tier_index": 1, "diameter_cm": 24.0, "height_cm": 10.0},
        {"tier_index": 2, "diameter_cm": 18.0, "height_cm": 10.0},
        {"tier_index": 3, "diameter_cm": 14.0, "height_cm": 10.0}
    ]
}
status_code, res = post_json("/api/feasibility/validate", chiffon_3tier_payload)
assert status_code == 200 and res["data"]["is_feasible"] is False, f"Failed: {res}"
print(f"[PASS] POST /api/feasibility/validate (Cốt Chiffon 3 tầng) | Status: {res['data']['status']}")
print(f"       Gợi ý thông minh: {res['data']['suggestions'][0]}")

# Test 1.4: Phi lý 3 - Bánh tháp cao lênh khênh (Đế 16cm, cao 36cm -> Aspect Ratio = 2.25)
tower_payload = {
    "tiers": 3,
    "base_diameter_cm": 16.0,
    "sponge_flavor": "Butter Cake",
    "total_height_cm": 36.0
}
status_code, res = post_json("/api/feasibility/validate", tower_payload)
assert status_code == 200 and res["data"]["is_feasible"] is False, f"Failed: {res}"
print(f"[PASS] POST /api/feasibility/validate (Tháp cao quá khổ) | Aspect Ratio: {res['data']['specifications']['aspect_ratio']}")

# ------------------------------------------------------------------------------
# 2. SEED LIVE PRODUCTION TASK FOR CLAIM & QA INSPECTION
# ------------------------------------------------------------------------------
print("\n--- 2. SEEDING TEST PRODUCTION TASK IN DATABASE ---")
conn = psycopg.connect("postgresql://postgres:postgres@127.0.0.1:5432/customcakeai_db", autocommit=True)
cur = conn.cursor()

# Get customer user_id
cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' LIMIT 1;")
cust = cur.fetchone()
customer_id = cust[0]

# Create AI Design Session first
cur.execute("""
    INSERT INTO ai_design_sessions (user_id, prompt_text)
    VALUES (%s, 'Test session for Feasibility Engine and Kitchen QA')
    RETURNING session_id;
""", (customer_id,))
session_id = cur.fetchone()[0]

# Create Blueprint
cur.execute("""
    INSERT INTO design_blueprints (session_id, diameter_cm, tiers, sponge_flavor, frosting_color)
    VALUES (%s, 24.0, 2, 'Butter Cake', 'Classic Ivory')
    RETURNING blueprint_id;
""", (session_id,))
blueprint_id = cur.fetchone()[0]

# Create Order
order_code = f"CAKE-FEAS-{uuid.uuid4().hex[:6].upper()}"
cur.execute("""
    INSERT INTO orders (user_id, blueprint_id, order_code, fulfillment_type, delivery_address_snapshot, grand_total, order_status, due_time)
    VALUES (%s, %s, %s, 'DELIVERY', '439 Phan Chau Trinh, Hai Chau, Da Nang', 450000.0, 'APPROVED_FOR_PRODUCTION', CURRENT_TIMESTAMP + INTERVAL '1 day')
    RETURNING order_id;
""", (customer_id, blueprint_id, order_code))
order_id = cur.fetchone()[0]

# Create Production Task for Kitchen
cur.execute("""
    INSERT INTO production_tasks (order_id, station_type, task_status)
    VALUES (%s, 'KITCHEN', 'PENDING')
    RETURNING production_task_id;
""", (order_id,))
kitchen_task_id = str(cur.fetchone()[0])
print(f"[OK] Created Kitchen Production Task: {kitchen_task_id} for Order: {order_code}")

# ------------------------------------------------------------------------------
# 3. TEST PRODUCTION TASK CLAIM (/api/production-tasks/{id}/claim)
# ------------------------------------------------------------------------------
print("\n--- 3. TESTING PRODUCTION TASK CLAIM ENDPOINTS ---")

claim_payload = {"notes": "Thợ Thông nhận ca nướng cốt bánh bơ"}
status_code, res = post_json(f"/api/production-tasks/{kitchen_task_id}/claim", claim_payload)
assert status_code == 200 and res["data"]["task_status"] == "IN_PROGRESS", f"Failed claim: {res}"
print(f"[PASS] POST /api/production-tasks/{{id}}/claim | HTTP {status_code} | Task Status: {res['data']['task_status']} | Staff ID: {res['data']['assigned_staff_id']}")

# Check database order status updated to 'BAKING'
cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (order_id,))
db_order_status = cur.fetchone()[0]
assert db_order_status == "BAKING", f"Expected BAKING, got {db_order_status}"
print(f"[PASS] Database Synchronized: Order status updated to '{db_order_status}'")

# ------------------------------------------------------------------------------
# 4. TEST QA INSPECTION SUBMISSION (/api/qa/inspections)
# ------------------------------------------------------------------------------
print("\n--- 4. TESTING QA INSPECTIONS ENDPOINT (DUAL PHOTO EVIDENCE) ---")

qa_payload = {
    "task_id": kitchen_task_id,
    "cake_pic": "https://storage.customcakeai.com/media/inspections/cake_finished_24cm.jpg",
    "box_pic": "https://storage.customcakeai.com/media/inspections/cake_boxed_secure.jpg",
    "notes": "Bánh hoàn thiện đạt chuẩn chất lượng, đã đóng hộp có đệm gia cố"
}
status_code, res = post_json("/api/qa/inspections", qa_payload)
assert status_code == 200 and "inspection_id" in res["data"], f"Failed QA inspection: {res}"
print(f"[PASS] POST /api/qa/inspections | HTTP {status_code} | Inspection ID: {res['data']['inspection_id']}")
print(f"       Cake Pic: {res['data']['cake_pic']}")
print(f"       Box Pic : {res['data']['box_pic']}")

# Verify Database state
cur.execute("SELECT task_status FROM production_tasks WHERE production_task_id = %s;", (kitchen_task_id,))
task_status_final = cur.fetchone()[0]
assert task_status_final == "COMPLETED", f"Expected COMPLETED, got {task_status_final}"

cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (order_id,))
order_status_final = cur.fetchone()[0]
assert order_status_final == "READY_FOR_HANDOFF", f"Expected READY_FOR_HANDOFF, got {order_status_final}"

cur.execute("SELECT COUNT(*) FROM qa_inspections WHERE production_task_id = %s;", (kitchen_task_id,))
qa_count = cur.fetchone()[0]
assert qa_count >= 1, f"Expected QA record in db, got {qa_count}"

print(f"[PASS] Database Verified:")
print(f"       - production_tasks.task_status = '{task_status_final}'")
print(f"       - orders.order_status          = '{order_status_final}'")
print(f"       - qa_inspections record count  = {qa_count}")

# Also test /api/v1/ aliases
status_code, res = post_json(f"/api/v1/production-tasks/{kitchen_task_id}/claim", {})
assert status_code == 200
print(f"[PASS] POST /api/v1/production-tasks/{{id}}/claim (v1 alias operational)")

print("\n" + "=" * 80)
print("  >>> ALL KITCHEN & FEASIBILITY ENGINE ENDPOINTS TESTED LIVE AND PASSED 100%! <<<")
print("=" * 80)
