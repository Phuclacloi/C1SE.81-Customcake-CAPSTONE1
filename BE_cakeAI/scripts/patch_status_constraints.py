import psycopg
from app.core.config import settings

def run():
    with psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE
    ) as conn:
        with conn.cursor() as cur:
            cur.execute("""
                ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
                ALTER TABLE orders ADD CONSTRAINT orders_order_status_check CHECK (
                    order_status IN (
                        'SUBMITTED', 'PENDING_PAYMENT', 'PAID_PENDING_APPROVAL', 
                        'APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING', 
                        'COMPLETED_QA', 'READY_FOR_HANDOFF', 'OUT_FOR_DELIVERY', 
                        'DELIVERED', 'CANCELLED'
                    )
                );
                ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_pay_status_check;
                ALTER TABLE payments ADD CONSTRAINT payments_pay_status_check CHECK (
                    pay_status IN ('PENDING', 'UNPAID', 'SUCCESS', 'PAID', 'FAILED')
                );
            """)
            conn.commit()
    print("Database constraints updated successfully!")

if __name__ == "__main__":
    run()
