import io, sys
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
sys.path.insert(0, r"c:\CAPSTONE1_THACHHOAITRANG\CODE\BE_cakeAI_1.0")

from app.core.database import get_db

with get_db() as conn:
    with conn.cursor() as cur:
        cur.execute("SELECT order_id FROM orders WHERE order_code = 'CAKE-20261104-0F5A';")
        order_id = cur.fetchone()["order_id"]

        cur.execute("SELECT user_id FROM users WHERE role = 'DECORATOR' LIMIT 1;")
        decorator_id = cur.fetchone()["user_id"]

        # Update order status
        cur.execute("UPDATE orders SET order_status = 'COMPLETED_QA', updated_at = CURRENT_TIMESTAMP WHERE order_id = %s;", (order_id,))

        # Insert production task
        cur.execute("""
            INSERT INTO production_tasks (order_id, assigned_staff_id, task_type, task_status)
            VALUES (%s, %s, 'DECORATING', 'COMPLETED')
            RETURNING production_task_id;
        """, (order_id, decorator_id))
        task_id = cur.fetchone()["production_task_id"]

        # Insert QA inspection
        cur.execute("""
            INSERT INTO qa_inspections (production_task_id, inspected_by_id, cake_pic, box_pic)
            VALUES (
                %s, %s,
                'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80',
                'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'
            );
        """, (task_id, decorator_id))
        print("Successfully advanced order to COMPLETED_QA with real QA inspection photos!")
