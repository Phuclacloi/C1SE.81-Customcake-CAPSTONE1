import requests
import psycopg
from psycopg.rows import dict_row
import uuid
from datetime import datetime, timezone, timedelta

BASE = 'http://127.0.0.1:8000/api/v1'

print("==========================================================")
print("CUSTOMCAKEAI: COMPREHENSIVE VERIFICATION SUITE")
print("==========================================================")

# ----------------------------------------------------
# STEP 1: SEED 3 COD ORDERS (180K, 240K, 320K = 740K)
# ----------------------------------------------------
print("\n[PHASE 1: SEEDING 3 COD ORDERS (180K, 240K, 320K)]")
import subprocess
seed_proc = subprocess.run(['uv', 'run', 'python', 'seed_cod_orders.py'], capture_output=True, text=True)
print(seed_proc.stdout)
assert seed_proc.returncode == 0, "seed_cod_orders.py failed!"

# Verify remittance overview after seeding
ov_seeded = requests.get(f'{BASE}/sales/remittance/overview').json()['data']
print("Remittance Overview After Seeding:")
print(f"  - Ready Count: {ov_seeded['ready_count']}")
print(f"  - Pending COD Total: {ov_seeded['pending_cod_total']:,.0f} VND")
print(f"  - Pending Orders Count: {ov_seeded['pending_cod_orders_count']}")
print(f"  - Total Settled: {ov_seeded['total_settled']:,.0f} VND")
print(f"  - Dispatched Today: {ov_seeded['dispatched_today']}")
print(f"  - Dispatch Success Rate: {ov_seeded.get('dispatch_success_rate')}")
assert ov_seeded['pending_cod_total'] == 740000.0, f"Expected pending_cod_total 740,000, got {ov_seeded['pending_cod_total']}"
assert ov_seeded['pending_cod_orders_count'] == 3, f"Expected 3 pending COD orders, got {ov_seeded['pending_cod_orders_count']}"

# Verify queue items don't have cold zone strings
queue_seeded = requests.get(f'{BASE}/sales/remittance/queue').json()['data']
for item in queue_seeded:
    driver_zone = item.get('driverZone') or ''
    assert 'cold zone' not in driver_zone.lower(), f"Forbidden cold zone found in driverZone: {driver_zone}"
    assert '4°c' not in driver_zone.lower(), f"Forbidden 4°C found in driverZone: {driver_zone}"
print("Verified all queue items have zero Cold Zone or 4°C references!")

# ----------------------------------------------------
# STEP 2: TEST CONFIRMING COD ORDER (CAKE-COD-180K)
# ----------------------------------------------------
print("\n[PHASE 2: CONFIRMING COD ORDER CAKE-COD-180K (180,000 VND)]")
rev_before = requests.get(f'{BASE}/sales/revenue/overview').json()['data']
admin_rev_before = requests.get(f'{BASE}/admin/revenue').json()['data']

confirm_res = requests.post(f'{BASE}/sales/remittance/confirm-handoff', json={
    'order_id': 'CAKE-COD-180K',
    'cod_collected': 180000.0,
    'notes': 'Verified handoff to courier by Ta Quoc Thong (NV-BH)'
})
print("Confirm Response:", confirm_res.status_code, confirm_res.json())
assert confirm_res.status_code == 200, "confirm-handoff failed!"

# 1. DB Payment check
conn = psycopg.connect('postgresql://postgres:postgres@127.0.0.1:5432/customcakeai_db', row_factory=dict_row)
cur = conn.cursor()
cur.execute('''
    SELECT p.*, o.order_code 
    FROM payments p 
    JOIN orders o ON p.order_id = o.order_id 
    WHERE o.order_code = 'CAKE-COD-180K';
''')
payment = cur.fetchone()
print(f"DB Payment Created: ID={payment['payment_id']}, Method={payment['pay_method']}, Amount={payment['amount']:,.0f} VND, Status={payment['pay_status']}")
assert payment['pay_method'] == 'CASH', "pay_method must be CASH"
assert float(payment['amount']) == 180000.0, "amount must be 180,000"
assert payment['pay_status'] == 'SUCCESS', "pay_status must be SUCCESS"

# 2. Financial Metrics Check
ov_after = requests.get(f'{BASE}/sales/remittance/overview').json()['data']
rev_after = requests.get(f'{BASE}/sales/revenue/overview').json()['data']
admin_rev_after = requests.get(f'{BASE}/admin/revenue').json()['data']

print("After Confirmation Metrics:")
print(f"  - Pending COD: {ov_after['pending_cod_total']:,.0f} VND (change: {ov_after['pending_cod_total'] - ov_seeded['pending_cod_total']:,.0f} VND)")
print(f"  - Collected Cash: {ov_after['collected_cash_total']:,.0f} VND (change: +{ov_after['collected_cash_total'] - ov_seeded['collected_cash_total']:,.0f} VND)")
print(f"  - Total Settled: {ov_after['total_settled']:,.0f} VND (change: +{ov_after['total_settled'] - ov_seeded['total_settled']:,.0f} VND)")
print(f"  - Dispatched Today: {ov_after['dispatched_today']} (change: +{ov_after['dispatched_today'] - ov_seeded['dispatched_today']})")
print(f"  - Sales Today Gross: {rev_after['today_gross']:,.0f} VND (change: +{rev_after['today_gross'] - rev_before['today_gross']:,.0f} VND)")
print(f"  - Admin Gross Revenue: {admin_rev_after['gross_revenue']:,.0f} VND (change: +{admin_rev_after['gross_revenue'] - admin_rev_before['gross_revenue']:,.0f} VND)")

assert ov_after['pending_cod_total'] == ov_seeded['pending_cod_total'] - 180000.0
assert ov_after['collected_cash_total'] == ov_seeded['collected_cash_total'] + 180000.0
assert ov_after['total_settled'] == ov_seeded['total_settled'] + 180000.0
assert ov_after['dispatched_today'] == ov_seeded['dispatched_today'] + 1
assert rev_after['today_gross'] == rev_before['today_gross'] + 180000.0
assert admin_rev_after['gross_revenue'] == admin_rev_before['gross_revenue'] + 180000.0

# 3. Audit Log Check
admin_audit = requests.get(f'{BASE}/admin/audit').json()['data']
latest_audit = admin_audit[0]
print(f"Admin Audit Log Verified: Action='{latest_audit['actionTitle']}', Actor='{latest_audit['actorName']} [{latest_audit['actorRole']}]', Target='{latest_audit['targetRef']}'")
assert 'CAKE-COD-180K' in latest_audit['targetRef']
assert latest_audit['category'] == 'ORDER_HANDOFF'

# ----------------------------------------------------
# STEP 3: END-TO-END MULTI-ACTOR AI STUDIO LIFECYCLE
# ----------------------------------------------------
print("\n[PHASE 3: FULL E2E AI STUDIO CUSTOM CAKE LIFECYCLE]")

# 1. Customer
cur.execute("SELECT user_id, full_name, phone FROM users WHERE role = 'CUSTOMER' LIMIT 1;")
cust = cur.fetchone()
cust_id = cust['user_id']
cust_name = cust['full_name']
cust_phone = cust['phone'] or '0905 123 456'

e2e_code = f"CAKE-E2E-{int(datetime.now().timestamp()) % 100000:05d}"
concept_url = "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=800"
prompt_text = "Artisanal 2-tier pastel celebration cake with handmade sugar peonies"
lettering_txt = "Happy Birthday Quoc Thong"

sess_id = uuid.uuid4()
cur.execute('''
    INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, voice_stt, concept_img_url, created_at)
    VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP);
''', (sess_id, cust_id, prompt_text, prompt_text, concept_url))

bp_id = uuid.uuid4()
cur.execute('''
    INSERT INTO design_blueprints (blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color, canvas_data, created_at)
    VALUES (%s, %s, 22.0, 2, 'Vanille de Madagascar', 'Pastel Peach Blush', %s, CURRENT_TIMESTAMP);
''', (bp_id, sess_id, f'{{"lettering": "{lettering_txt}", "accessories": "Candles and Knife"}}'))

e2e_order_id = uuid.uuid4()
now_dt = datetime.now(timezone.utc)
due_dt = now_dt + timedelta(hours=4)
cur.execute('''
    INSERT INTO orders (
        order_id, user_id, blueprint_id, order_code, fulfillment_type,
        delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
        grand_total, due_time, order_status, created_at, updated_at, order_flow_type
    ) VALUES (
        %s, %s, %s, %s, 'DELIVERY',
        '84 Tran Phu, Hai Chau 1, Da Nang', 335000.0, 15000.0, 0,
        350000.0, %s, 'SUBMITTED', %s, %s, 'BESPOKE_PREORDER'
    );
''', (e2e_order_id, cust_id, bp_id, e2e_code, due_dt, now_dt, now_dt))
conn.commit()
print(f"1. AI Studio Order Submitted: #{e2e_code} (Grand Total: 350,000 VND, Concept Image: {concept_url})")

# 2. Sales Approval
appr = requests.post(f"{BASE}/sales/orders/{e2e_order_id}/approve")
assert appr.status_code == 200
print(f"2. Sales Staff Approved: Status 200 - {appr.json().get('message')}")

cur.execute("SELECT production_task_id FROM production_tasks WHERE order_id = %s;", (e2e_order_id,))
ptask_id = str(cur.fetchone()['production_task_id'])

# 3. Kitchen Station
k_start = requests.post(f"{BASE}/kitchen/board/start", json={"task_id": ptask_id})
assert k_start.status_code == 200
k_comp = requests.post(f"{BASE}/kitchen/board/complete-sponge", json={"task_id": ptask_id})
assert k_comp.status_code == 200
print(f"3. Kitchen Station: Sponge baked and routed to Decorator station.")

# 4. Decorator Station
d_start = requests.post(f"{BASE}/decorator/board/start", json={"task_id": ptask_id})
assert d_start.status_code == 200
cake_qa_pic = "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=600"
box_qa_pic = "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
d_qa = requests.post(f"{BASE}/decorator/board/submit-qa", json={
    "task_id": ptask_id,
    "cake_pic_url": cake_qa_pic,
    "box_pic_url": box_qa_pic,
    "notes": "Verified turntable finished cake and sealed presentation box."
})
assert d_qa.status_code == 200
print(f"4. Decorator Station: Dual QA inspection photos attached, order is READY_FOR_HANDOFF.")

cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (e2e_order_id,))
assert cur.fetchone()['order_status'] == 'READY_FOR_HANDOFF'

# 5. Remittance Queue & Handoff
queue_check = requests.get(f"{BASE}/sales/remittance/queue?filter_type=ALL").json()['data']
found_e2e = next((q for q in queue_check if q['orderCode'] == e2e_code), None)
assert found_e2e is not None, f"Order #{e2e_code} must appear in Remittance Queue!"
print(f"5. Sales Remittance Queue Verified:")
print(f"  - Order: {found_e2e['orderCode']}")
print(f"  - Customer: {found_e2e['customerName']}")
print(f"  - Address: {found_e2e['deliveryAddress']}")
print(f"  - Cake Pic: {found_e2e['cakePic']}")
print(f"  - Box Pic: {found_e2e['boxPic']}")
print(f"  - Driver Zone: {found_e2e['driverZone']}")

# Confirm handoff
h_conf = requests.post(f"{BASE}/sales/remittance/confirm-handoff", json={
    "order_id": e2e_code,
    "cod_collected": 350000.0,
    "notes": "Verified handoff by Sales Staff"
})
assert h_conf.status_code == 200
print(f"  - Handoff confirmed: Status OUT_FOR_DELIVERY, 350,000 VND COD collected.")

# 6. Admin Verification
admin_final = requests.get(f"{BASE}/admin/revenue").json()['data']
latest_admin = admin_final['settled_orders'][0]
print(f"6. Admin Revenue Portal Verified:")
print(f"  - Latest Settled Order: #{latest_admin['orderCode']} ({latest_admin['netSettled']:,.0f} VND via {latest_admin['paymentMethod']})")
print(f"  - Total Gross Revenue: {admin_final['gross_revenue']:,.0f} VND")
print(f"  - Total Settled Count: {admin_final['settled_count']}")
assert latest_admin['orderCode'].lstrip('#') == e2e_code

cur.close()
conn.close()

print("\n==========================================================")
print("ALL VERIFICATIONS COMPLETED SUCCESSFULLY WITH ZERO ERRORS!")
print("==========================================================")
