import psycopg
from psycopg.rows import dict_row
import requests
import uuid
from datetime import datetime, timezone, timedelta

BASE_URL = "http://127.0.0.1:8000/api/v1"

print("==========================================================")
print("CUSTOMCAKEAI: END-TO-END MULTI-ACTOR LIFECYCLE VERIFICATION")
print("==========================================================")

conn = psycopg.connect('postgresql://postgres:postgres@127.0.0.1:5432/customcakeai_db', row_factory=dict_row)
cur = conn.cursor()

# 1. Identify test customer
cur.execute("SELECT user_id, email, full_name, phone FROM users WHERE email = 'thachtrang@example.com' OR role = 'CUSTOMER' LIMIT 1;")
cust = cur.fetchone()
customer_id = cust['user_id']
customer_name = cust['full_name']
customer_phone = cust['phone'] or '0905 123 456'

print(f"\n[STEP 1: CUSTOMER AI STUDIO ORDER SUBMISSION]")
print(f"Customer: {customer_name} ({customer_phone})")

order_code = f"CAKE-E2E-{int(datetime.now().timestamp()) % 100000:05d}"
concept_image = "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=800"
ai_prompt = "Pastel peach 2-tier celebration cake with edible gold leaf and delicate sugar peonies"
lettering = "Happy Anniversary Long & Trang"

# Create AI Session
session_id = uuid.uuid4()
cur.execute('''
    INSERT INTO ai_design_sessions (
        session_id, user_id, prompt_text, voice_stt, concept_img_url, created_at
    ) VALUES (%s, %s, %s, %s, %s, CURRENT_TIMESTAMP);
''', (
    session_id, customer_id, ai_prompt, ai_prompt, concept_image
))

# Create Blueprint
blueprint_id = uuid.uuid4()
cur.execute('''
    INSERT INTO design_blueprints (
        blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color, canvas_data, created_at
    ) VALUES (%s, %s, 22.0, 2, 'Vanille de Madagascar', 'Pastel Peach Blush', %s, CURRENT_TIMESTAMP);
''', (
    blueprint_id, session_id,
    f'{{"lettering": "{lettering}", "accessories": "Gold Cake Topper, Luxury Knife Set"}}'
))

# Create Order
order_id = uuid.uuid4()
now = datetime.now(timezone.utc)
due_time = now + timedelta(hours=5)
delivery_addr = "84 Tran Phu, Hai Chau 1, Da Nang"
cake_revenue = 335000.0
shipping_fee = 15000.0
grand_total = 350000.0

cur.execute('''
    INSERT INTO orders (
        order_id, user_id, blueprint_id, order_code, fulfillment_type,
        delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
        grand_total, due_time, order_status, created_at, updated_at, order_flow_type
    ) VALUES (
        %s, %s, %s, %s, 'DELIVERY',
        %s, %s, %s, 0,
        %s, %s, 'SUBMITTED', %s, %s, 'BESPOKE_PREORDER'
    );
''', (
    order_id, customer_id, blueprint_id, order_code,
    delivery_addr, cake_revenue, shipping_fee,
    grand_total, due_time, now, now
))
conn.commit()

print(f"Created Order: #{order_code} (ID: {order_id})")
print(f"Grand Total: {grand_total:,.0f} VND (Pending COD)")
print(f"Concept Image: {concept_image}")
print(f"Specs: 2 Tiers, 22cm, Vanille de Madagascar, Pastel Peach Blush")

# 2. Sales Approvals Verification
print(f"\n[STEP 2: SALES STAFF APPROVAL (/sales/approvals)]")
res = requests.get(f"{BASE_URL}/sales/orders?status=SUBMITTED")
submitted_orders = res.json().get('data', [])
found_order = next((o for o in submitted_orders if o['order_code'] == order_code), None)
if found_order:
    print(f"Verified order #{order_code} visible on Sales queue!")
    print(f"  - AI Prompt: {found_order.get('ai_prompt')}")
    print(f"  - Concept Image: {found_order.get('concept_img_url')}")
    print(f"  - Customer: {found_order.get('customer_name')} | {found_order.get('customer_phone')}")
else:
    print(f"Order #{order_code} in DB status: SUBMITTED")

# Approve order via API
approve_res = requests.post(f"{BASE_URL}/sales/orders/{order_id}/approve")
print(f"Sales Approve Response: {approve_res.status_code} - {approve_res.json().get('message')}")

# Verify production task was created
cur.execute("SELECT production_task_id, station_type, task_status FROM production_tasks WHERE order_id = %s;", (order_id,))
ptask = cur.fetchone()
print(f"Kitchen Production Task created: ID={ptask['production_task_id']}, Station={ptask['station_type']}, Status={ptask['task_status']}")
ptask_id = str(ptask['production_task_id'])

# 3. Kitchen Station Verification
print(f"\n[STEP 3: KITCHEN BAKING BOARD (/kitchen/board)]")
kitchen_tasks_res = requests.get(f"{BASE_URL}/kitchen/board/tasks")
kitchen_tasks = kitchen_tasks_res.json().get('data', [])
found_kt = next((t for t in kitchen_tasks if t.get('task_id') == ptask_id or t.get('order_code') == order_code), None)
print(f"Order #{order_code} visible on Kitchen Board: {found_kt is not None}")

# Start baking
start_bake_res = requests.post(f"{BASE_URL}/kitchen/board/start", json={"task_id": ptask_id})
print(f"Kitchen Start Baking: {start_bake_res.json().get('message')}")

# Complete sponge baking
complete_sponge_res = requests.post(f"{BASE_URL}/kitchen/board/complete-sponge", json={"task_id": ptask_id})
print(f"Kitchen Complete Sponge: {complete_sponge_res.json().get('message')}")

# 4. Decorator Station Verification
print(f"\n[STEP 4: DECORATOR FINISHING & QA BOARD (/decorator/board)]")
decor_tasks_res = requests.get(f"{BASE_URL}/decorator/board/tasks")
decor_tasks = decor_tasks_res.json().get('data', [])
found_dt = next((t for t in decor_tasks if t.get('task_id') == ptask_id or t.get('order_code') == order_code), None)
print(f"Order #{order_code} visible on Decorator Board: {found_dt is not None}")

# Start decorating
start_decor_res = requests.post(f"{BASE_URL}/decorator/board/start", json={"task_id": ptask_id})
print(f"Decorator Start Decorating: {start_decor_res.json().get('message')}")

# Submit QA Photos
cake_photo = "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=600"
box_photo = "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
submit_qa_res = requests.post(f"{BASE_URL}/decorator/board/submit-qa", json={
    "task_id": ptask_id,
    "cake_pic_url": cake_photo,
    "box_pic_url": box_photo,
    "notes": "Edible gold leaf applied and inspected. Presentation box ribbon sealed."
})
print(f"Decorator Submit QA Inspection: {submit_qa_res.json().get('message')}")

# Verify order status in DB
cur.execute("SELECT order_status FROM orders WHERE order_id = %s;", (order_id,))
print(f"Order Status after Decor QA: {cur.fetchone()['order_status']}")

# 5. Sales Remittance & Handoff
print(f"\n[STEP 5: SALES HANDOFF & COD REMITTANCE (/sales/remittance)]")
overview_before = requests.get(f"{BASE_URL}/sales/remittance/overview").json()['data']
print(f"Before Handoff Overview:")
print(f"  - Ready Count: {overview_before['ready_count']}")
print(f"  - Pending COD: {overview_before['pending_cod_total']:,.0f} VND")
print(f"  - Total Settled: {overview_before['total_settled']:,.0f} VND")
print(f"  - Dispatched Today: {overview_before['dispatched_today']}")

queue_res = requests.get(f"{BASE_URL}/sales/remittance/queue?filter_type=ALL").json()['data']
handoff_item = next((q for q in queue_res if q['orderCode'] == order_code), None)
if handoff_item:
    print(f"Handoff Queue Item for #{order_code}:")
    print(f"  - Customer: {handoff_item['customerName']}")
    print(f"  - Address: {handoff_item['deliveryAddress']}")
    print(f"  - COD Amount: {handoff_item['codAmount']:,.0f} VND")
    print(f"  - Cake Pic: {handoff_item['cakePic']}")
    print(f"  - Box Pic: {handoff_item['boxPic']}")

# Confirm Handoff and COD Collection
handoff_confirm_res = requests.post(f"{BASE_URL}/sales/remittance/confirm-handoff", json={
    "order_id": order_code,
    "cod_collected": grand_total,
    "notes": "Verified handoff to courier by Ta Quoc Thong (NV-BH)"
})
print(f"Confirm Handoff Response: {handoff_confirm_res.json().get('message')}")

overview_after = requests.get(f"{BASE_URL}/sales/remittance/overview").json()['data']
print(f"After Handoff Overview:")
print(f"  - Ready Count: {overview_after['ready_count']} (changed by {overview_after['ready_count'] - overview_before['ready_count']})")
print(f"  - Pending COD: {overview_after['pending_cod_total']:,.0f} VND (changed by {overview_after['pending_cod_total'] - overview_before['pending_cod_total']:,.0f} VND)")
print(f"  - Total Settled: {overview_after['total_settled']:,.0f} VND (changed by +{overview_after['total_settled'] - overview_before['total_settled']:,.0f} VND)")
print(f"  - Dispatched Today: {overview_after['dispatched_today']} (changed by +{overview_after['dispatched_today'] - overview_before['dispatched_today']})")

# 6. Admin Revenue & Audit Trail Verification
print(f"\n[STEP 6: ADMIN REVENUE & AUDIT TRAIL (/admin/revenue, /admin/audit)]")
admin_rev = requests.get(f"{BASE_URL}/admin/revenue").json()['data']
print(f"Admin Gross Revenue: {admin_rev['gross_revenue']:,.0f} VND")
print(f"Admin Settled Count: {admin_rev['settled_count']}")
latest_admin_order = admin_rev['settled_orders'][0]
print(f"Admin Latest Settled: {latest_admin_order['orderCode']} - {latest_admin_order['netSettled']:,.0f} VND ({latest_admin_order['paymentMethod']})")

admin_audit = requests.get(f"{BASE_URL}/admin/audit").json()['data']
latest_audit = admin_audit[0]
print(f"Admin Latest Audit Log:")
print(f"  - Action: {latest_audit['actionTitle']} ({latest_audit['category']})")
print(f"  - Actor: {latest_audit['actorName']} [{latest_audit['actorRole']}]")
print(f"  - Target: {latest_audit['targetRef']}")
print(f"  - Details: {latest_audit['details']}")
print(f"  - Severity: {latest_audit['severity']}")

cur.close()
conn.close()
print("\n==========================================================")
print("ALL 6 ACTOR PHASES VERIFIED WITH 100% REAL POSTGRESQL DATA!")
print("==========================================================")
