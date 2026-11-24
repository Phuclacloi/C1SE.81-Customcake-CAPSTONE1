import sys
import os
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import psycopg
from app.core.config import settings


def run():
    print("Connecting to PostgreSQL to check and patch table columns...")
    with psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE
    ) as conn:
        with conn.cursor() as cur:
            # 1. cakes.daily_stock (DEFAULT 0 per app/models/cake.py:17)
            cur.execute("""
                ALTER TABLE cakes ADD COLUMN IF NOT EXISTS daily_stock INT NOT NULL DEFAULT 0;
            """)
            # 2. cakes.fulfillment_type
            cur.execute("""
                ALTER TABLE cakes ADD COLUMN IF NOT EXISTS fulfillment_type VARCHAR(30) NOT NULL DEFAULT 'PRE_ORDER';
            """)
            # 3. cakes.prep_time_minutes
            cur.execute("""
                ALTER TABLE cakes ADD COLUMN IF NOT EXISTS prep_time_minutes INT NOT NULL DEFAULT 30;
            """)
            # 4. order_items.item_fulfillment_type
            cur.execute("""
                ALTER TABLE order_items ADD COLUMN IF NOT EXISTS item_fulfillment_type VARCHAR(30) DEFAULT 'PRE_ORDER';
            """)
            # 5. cakes.description
            cur.execute("""
                ALTER TABLE cakes ADD COLUMN IF NOT EXISTS description TEXT DEFAULT 'Artisanal atelier recipe baked fresh daily with premium ingredients.';
            """)
            cur.execute("""
                UPDATE cakes SET description = 'Artisanal atelier recipe baked fresh daily with premium ingredients.' WHERE description IS NULL;
            """)
            conn.commit()
            print("Successfully updated cakes and order_items columns!")


if __name__ == "__main__":
    run()
