import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import psycopg
from app.core.config import settings

def run():
    print("Connecting to PostgreSQL...")
    with psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE
    ) as conn:
        with conn.cursor() as cur:
            # 1. Add order_flow_type column if not exists
            cur.execute("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM information_schema.columns 
                        WHERE table_name = 'orders' AND column_name = 'order_flow_type'
                    ) THEN
                        ALTER TABLE orders ADD COLUMN order_flow_type VARCHAR(30) NOT NULL DEFAULT 'BESPOKE_PREORDER';
                        ALTER TABLE orders ADD CONSTRAINT check_order_flow_type 
                            CHECK (order_flow_type IN ('READY_TO_EAT_ONLY', 'BESPOKE_PREORDER', 'MIXED_CONSOLIDATED'));
                        RAISE NOTICE 'Added order_flow_type column to orders table';
                    END IF;
                END $$;
            """)
            
            # 2. Ensure orders_order_status_check accepts READY_FOR_HANDOFF and READY_FOR_PICKUP
            cur.execute("""
                ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_status_check;
                ALTER TABLE orders ADD CONSTRAINT orders_order_status_check CHECK (
                    order_status IN (
                        'SUBMITTED', 'PENDING_PAYMENT', 'PAID_PENDING_APPROVAL', 
                        'APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING', 
                        'COMPLETED_QA', 'READY_FOR_HANDOFF', 'READY_FOR_PICKUP',
                        'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED', 'CANCELLED'
                    )
                );
            """)

            conn.commit()
            print("Successfully migrated orders table with order_flow_type and updated status constraints!")

if __name__ == "__main__":
    run()
