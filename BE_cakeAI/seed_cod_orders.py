import psycopg
import uuid
from datetime import datetime, timezone, timedelta

conn = psycopg.connect('postgresql://postgres:postgres@127.0.0.1:5432/customcakeai_db')
cur = conn.cursor()

# Get customer user_id and decorator staff_id
cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' LIMIT 2;")
customers = [r[0] for r in cur.fetchall()]
cust1 = customers[0]
cust2 = customers[1] if len(customers) > 1 else cust1

cur.execute("SELECT user_id FROM users WHERE role = 'DECORATOR' LIMIT 1;")
decor_row = cur.fetchone()
decor_id = decor_row[0] if decor_row else None

cur.execute("SELECT blueprint_id FROM design_blueprints LIMIT 3;")
bps = [r[0] for r in cur.fetchall()]

now = datetime.now(timezone.utc)
due1 = now + timedelta(hours=2)
due2 = now + timedelta(hours=3)
due3 = now + timedelta(hours=4)

orders_data = [
    {
        'code': 'CAKE-COD-180K',
        'user_id': cust1,
        'bp_id': bps[0] if bps else None,
        'fulfillment': 'DELIVERY',
        'address': '72 Le Duan, Hai Chau, Da Nang',
        'cake_rev': 165000,
        'ship': 15000,
        'grand': 180000,
        'due': due1,
        'cake_pic': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600',
        'box_pic': 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600'
    },
    {
        'code': 'CAKE-COD-240K',
        'user_id': cust2,
        'bp_id': bps[1] if len(bps) > 1 else bps[0],
        'fulfillment': 'PICKUP',
        'address': 'Atelier Boutique Flagship - 439 Phan Chau Trinh, Da Nang',
        'cake_rev': 240000,
        'ship': 0,
        'grand': 240000,
        'due': due2,
        'cake_pic': 'https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=600',
        'box_pic': 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600'
    },
    {
        'code': 'CAKE-COD-320K',
        'user_id': cust1,
        'bp_id': bps[2] if len(bps) > 2 else bps[0],
        'fulfillment': 'DELIVERY',
        'address': '188 Nguyen Van Linh, Thanh Khe, Da Nang',
        'cake_rev': 305000,
        'ship': 15000,
        'grand': 320000,
        'due': due3,
        'cake_pic': 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=600',
        'box_pic': 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600'
    }
]

created_ids = []
for o in orders_data:
    # First, cleanup if any existing order with this code exists
    cur.execute("SELECT order_id FROM orders WHERE order_code = %s;", (o['code'],))
    existing = cur.fetchone()
    if existing:
        cur.execute("DELETE FROM qa_inspections WHERE production_task_id IN (SELECT production_task_id FROM production_tasks WHERE order_id = %s);", (existing[0],))
        cur.execute("DELETE FROM production_tasks WHERE order_id = %s;", (existing[0],))
        cur.execute("DELETE FROM payments WHERE order_id = %s;", (existing[0],))
        cur.execute("DELETE FROM orders WHERE order_id = %s;", (existing[0],))

    oid = uuid.uuid4()
    cur.execute('''
        INSERT INTO orders (
            order_id, user_id, blueprint_id, order_code, fulfillment_type,
            delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
            grand_total, due_time, order_status, created_at, updated_at, order_flow_type
        ) VALUES (
            %s, %s, %s, %s, %s,
            %s, %s, %s, 0,
            %s, %s, 'READY_FOR_HANDOFF', %s, %s, 'BESPOKE_PREORDER'
        ) RETURNING order_id, order_code, grand_total;
    ''', (
        oid, o['user_id'], o['bp_id'], o['code'], o['fulfillment'],
        o['address'], o['cake_rev'], o['ship'],
        o['grand'], o['due'], now, now
    ))
    res = cur.fetchone()
    print('Inserted order:', res)
    created_ids.append((oid, o['code'], o['grand']))

    # Production task
    ptid = uuid.uuid4()
    cur.execute('''
        INSERT INTO production_tasks (
            production_task_id, order_id, assigned_staff_id, station_type, task_status, created_at, completed_at
        ) VALUES (
            %s, %s, %s, 'DECOR', 'COMPLETED', %s, %s
        );
    ''', (ptid, oid, decor_id, now, now))

    # QA inspection
    cur.execute('''
        INSERT INTO qa_inspections (
            inspection_id, production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at
        ) VALUES (
            %s, %s, %s, %s, %s, %s
        );
    ''', (uuid.uuid4(), ptid, decor_id, o['cake_pic'], o['box_pic'], now))

conn.commit()
cur.close()
conn.close()
print('Successfully seeded 3 realistic COD orders into READY_FOR_HANDOFF!')
