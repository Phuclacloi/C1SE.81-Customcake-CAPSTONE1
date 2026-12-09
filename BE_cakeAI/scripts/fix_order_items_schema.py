import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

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
            # 1. Ensure columns cake_name and image_url exist
            cur.execute("""
                ALTER TABLE order_items ADD COLUMN IF NOT EXISTS cake_name VARCHAR(255);
            """)
            cur.execute("""
                ALTER TABLE order_items ADD COLUMN IF NOT EXISTS image_url TEXT;
            """)
            conn.commit()

            # 2. Update specific order item
            target_item_id = '05da8b71-af6b-4b52-a775-d1180a15461c'
            target_cake_name = 'Nobita Doraemon Celebration Cake (Personalized 2D Canvas)'
            target_image_url = 'http://127.0.0.1:9000/customcakeai-media/concepts/163678d4-3c73-4495-a071-f6ead00d06fe.jpg'

            cur.execute("""
                UPDATE order_items
                SET cake_name = %s, image_url = %s
                WHERE order_item_id = %s
            """, (target_cake_name, target_image_url, target_item_id))
            print(f"Updated target order item ({target_item_id}): {cur.rowcount} row(s)")
            conn.commit()

            # 3. Backfill other order_items where cake_name is null using cakes.cake_name and cakes.image_url
            cur.execute("""
                UPDATE order_items oi
                SET
                    cake_name = COALESCE(oi.cake_name, c.cake_name),
                    image_url = COALESCE(oi.image_url, c.image_url)
                FROM cakes c
                WHERE oi.cake_id = c.cake_id
                  AND (oi.cake_name IS NULL OR oi.image_url IS NULL)
            """)
            print(f"Backfilled from cakes table: {cur.rowcount} row(s)")
            conn.commit()

            # 4. Verify target order
            cur.execute("""
                SELECT o.order_id, o.order_code, oi.order_item_id, oi.cake_name, oi.image_url
                FROM orders o
                JOIN order_items oi ON oi.order_id = o.order_id
                WHERE o.order_id = '1e46ed88-82b9-4e3a-bb57-40b6a1066ec4'
            """)
            rows = cur.fetchall()
            print("\nOrder 1e46ed88 items:")
            for r in rows:
                print(f"  order_code={r[1]}, item_id={r[2]}, cake_name={r[3]!r}, image_url={r[4]!r}")

            # 5. Check remaining nulls
            cur.execute("SELECT COUNT(*) FROM order_items WHERE cake_name IS NULL")
            null_count = cur.fetchone()[0]
            print(f"\norder_items with null cake_name remaining: {null_count}")

            # 6. Check total order_items count
            cur.execute("SELECT COUNT(*) FROM order_items")
            total_count = cur.fetchone()[0]
            print(f"Total order_items: {total_count}")

    print("\nDatabase schema & data update complete.")

if __name__ == '__main__':
    run()
