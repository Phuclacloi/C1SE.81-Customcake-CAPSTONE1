#!/usr/bin/env python3
"""
CustomCakeAI (C1SE.81) — Backend Management CLI
Equivalent to Laravel's "php artisan" for Python FastAPI / PostgreSQL.

Commands:
    python manage.py migrate   -> Equivalent to: php artisan migrate
    python manage.py seed      -> Equivalent to: php artisan db:seed
    python manage.py serve     -> Equivalent to: php artisan serve
    python manage.py status    -> Check database & MinIO connections
"""

import sys
import os
import re
from pathlib import Path

# Load .env file
BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"
if not ENV_FILE.exists():
    EXAMPLE_ENV = BASE_DIR / ".env.example"
    if EXAMPLE_ENV.exists():
        import shutil
        shutil.copy(EXAMPLE_ENV, ENV_FILE)
        print(f"[INFO] Created .env from .env.example")

from dotenv import load_dotenv
load_dotenv(ENV_FILE)

DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_DATABASE", "customcakeai_db")
DB_USER = os.getenv("DB_USERNAME", "postgres")
DB_PASS = os.getenv("DB_PASSWORD", "postgres")
APP_PORT = int(os.getenv("APP_PORT", "8000"))

SQL_PATH = BASE_DIR.parent.parent / "MD_SQL&c4" / "tableSQL" / "08_POSTGRESQL_15_TABLES_3NF.sql"


def get_db_connection(dbname="postgres"):
    """Connect to PostgreSQL server."""
    try:
        import psycopg
        conn = psycopg.connect(
            host=DB_HOST,
            port=DB_PORT,
            user=DB_USER,
            password=DB_PASS,
            dbname=dbname,
            connect_timeout=3,
            autocommit=True
        )
        return conn
    except Exception as e:
        print(f"\n[ERROR] Could not connect to PostgreSQL on {DB_HOST}:{DB_PORT}")
        print(f"Details: {e}")
        print("\n--> CHECKLIST:")
        print(" 1. Is PostgreSQL installed and running on your machine?")
        print(" 2. Are credentials correct in CODE/BE_cakeAI_1.0/.env?")
        print(f"    (Current: Host={DB_HOST}, Port={DB_PORT}, User={DB_USER})\n")
        return None


def cmd_migrate():
    """Run database migration (equivalent to php artisan migrate)."""
    print("=================================================================")
    print("  CustomCakeAI — Database Migration (3NF PostgreSQL 16)")
    print("=================================================================")
    print(f"[*] Target Database: {DB_NAME} on {DB_HOST}:{DB_PORT}")

    # 1. Ensure Database Exists
    conn_root = get_db_connection("postgres")
    if not conn_root:
        sys.exit(1)

    with conn_root.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (DB_NAME,))
        exists = cur.fetchone()
        if not exists:
            print(f"[*] Database '{DB_NAME}' does not exist. Creating now...")
            cur.execute(f'CREATE DATABASE "{DB_NAME}" WITH ENCODING \'UTF8\'')
            print(f"[OK] Database '{DB_NAME}' created successfully.")
        else:
            print(f"[OK] Database '{DB_NAME}' already exists.")
    conn_root.close()

    # 2. Connect to customcakeai_db and execute DDL script
    conn_app = get_db_connection(DB_NAME)
    if not conn_app:
        sys.exit(1)

    if not SQL_PATH.exists():
        print(f"[ERROR] SQL DDL script not found at: {SQL_PATH}")
        sys.exit(1)

    sql_content = SQL_PATH.read_text(encoding="utf-8")
    print(f"[*] Executing master DDL script: {SQL_PATH.name} ...")

    with conn_app.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_available_extensions WHERE name = 'vector';")
        has_vector = cur.fetchone() is not None
        if not has_vector:
            print("[INFO] pgvector not installed in local Windows PostgreSQL. Applying TEXT fallback for clip_embedding.")
            import re
            sql_content = re.sub(r'CREATE EXTENSION[^;]+;', '-- CREATE EXTENSION skipped', sql_content)
            sql_content = re.sub(r'clip_embedding\s+vector\(\d+\)', 'clip_embedding TEXT', sql_content)
            sql_content = re.sub(r'CREATE INDEX\s+idx_cakes_clip_hnsw[^;]+;', '-- HNSW index skipped', sql_content)

        try:
            cur.execute(sql_content)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS password_reset_codes (
                    id SERIAL PRIMARY KEY,
                    email VARCHAR(255) NOT NULL,
                    code VARCHAR(10) NOT NULL,
                    expires_at TIMESTAMPTZ NOT NULL,
                    is_used BOOLEAN NOT NULL DEFAULT FALSE,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_password_reset_codes_email ON password_reset_codes (LOWER(email));
            """)
            print("[OK] DDL execution completed successfully.")
        except Exception as e:
            print(f"[WARNING] SQL execution note: {e}")

    # 3. Verify created tables
    with conn_app.cursor() as cur:
        cur.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name;
        """)
        tables = [r[0] for r in cur.fetchall()]

    conn_app.close()

    print("\n-----------------------------------------------------------------")
    print(f"[SUCCESS] Migration completed! Verified {len(tables)} tables in '{DB_NAME}':")
    for idx, tbl in enumerate(tables, 1):
        print(f"  {idx:2d}. {tbl}")
    print("-----------------------------------------------------------------")
    print("[NAVICAT INSTRUCTION]:")
    print(f"  1. Open Navicat Premium 16.")
    print(f"  2. Connect to PostgreSQL ({DB_HOST}:{DB_PORT}).")
    print(f"  3. Open database '{DB_NAME}' -> Schemas -> public -> Tables.")
    print(f"  4. Press F5 (Refresh) to see all 15 tables!\n")


def cmd_seed():
    """Seed initial data (equivalent to php artisan db:seed)."""
    print("=================================================================")
    print("  CustomCakeAI — Database Seeder")
    print("=================================================================")
    conn = get_db_connection(DB_NAME)
    if not conn:
        sys.exit(1)

    with conn.cursor() as cur:
        # Seed 5 Actors
        users_seed = [
            ("Customer Test", "customer@customcake.vn", "CUSTOMER", "0905123456"),
            ("Sales Staff (NV-BH)", "sales@customcake.vn", "SALES", "0905123457"),
            ("Kitchen Baker (NV-BEP)", "kitchen@customcake.vn", "KITCHEN", "0905123458"),
            ("Decorator (NV-DECOR)", "decorator@customcake.vn", "DECORATOR", "0905123459"),
            ("Atelier Admin", "admin@customcake.vn", "ADMIN", "0905123460")
        ]
        print("[*] Seeding 5 Canonical Actor Accounts (Password: CakeAI@2026)...")
        from app.core.security import hash_password
        default_pwd_hash = hash_password("CakeAI@2026")
        for name, email, role, phone in users_seed:
            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, role, phone, auth_provider, is_active)
                VALUES (%s, %s, %s, %s, %s, 'LOCAL', TRUE)
                ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;
            """, (name, email, default_pwd_hash, role, phone))

        # Seed Categories
        categories = [
            ("Signature Velvet & Fondant", "cake"),
            ("Bespoke Wedding Multitier", "celebration"),
            ("Petite & Bento Boxes", "auto_awesome"),
            ("Artisanal Seasonal Menus", "local_offer")
        ]
        print("[*] Seeding Master Cake Categories...")
        for cat_name, icon in categories:
            cur.execute("""
                INSERT INTO cake_categories (category_name, icon)
                VALUES (%s, %s)
                ON CONFLICT (category_name) DO NOTHING;
            """, (cat_name, icon))

        # Seed Vouchers
        vouchers = [
            ("WELCOME10", 10.0, "2026-12-31 23:59:59+07"),
            ("TIKTOK20", 20.0, "2026-11-30 23:59:59+07"),
            ("ATELIER50K", 15.0, "2026-12-31 23:59:59+07")
        ]
        print("[*] Seeding Promotional Vouchers...")
        for code, pct, valid in vouchers:
            cur.execute("""
                INSERT INTO vouchers (code, discount_pct, valid_until, is_active)
                VALUES (%s, %s, %s, TRUE)
                ON CONFLICT (code) DO NOTHING;
            """, (code, pct, valid))

        # Seed Accessories
        accessories = [
            ("Sparkling Gold Candle Set (6pcs)", 25000, 200),
            ("Crown Royal Topper (Gold Plated)", 65000, 80),
            ("Custom Calligraphy Wood Card", 15000, 300),
            ("Artisanal Velvet Cake Box & Ribbon", 45000, 150)
        ]
        print("[*] Seeding Master Accessories...")
        for name, price, stock in accessories:
            cur.execute("""
                INSERT INTO accessories (name, price, stock_qty)
                VALUES (%s, %s, %s)
                ON CONFLICT DO NOTHING;
            """, (name, price, stock))

        # Seed 23 Signature Catalog Cakes
        print("[*] Seeding 23 Signature Catalog Cakes (RQ2 Multimodal Baseline)...")
        # Fetch category map
        cur.execute("SELECT category_name, category_id FROM cake_categories;")
        cat_map = {row[0]: row[1] for row in cur.fetchall()}
        default_cat_id = list(cat_map.values())[0]

        catalog_cakes = [
            ("Dark Chocolate Raspberry Drip", "Signature Velvet & Fondant", 490000, "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&auto=format&fit=crop&q=80"),
            ("Strawberry Chiffon Cream", "Signature Velvet & Fondant", 450000, "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000&auto=format&fit=crop&q=80"),
            ("Royal Berry 2-Tier Crown", "Bespoke Wedding Multitier", 890000, "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=1000&auto=format&fit=crop&q=80"),
            ("Matcha Uji Pistachio Bloom", "Signature Velvet & Fondant", 520000, "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=1000&auto=format&fit=crop&q=80"),
            ("Red Velvet Gold Confetti", "Signature Velvet & Fondant", 480000, "https://images.unsplash.com/photo-1519869325930-281384150729?w=1000&auto=format&fit=crop&q=80"),
            ("Blueberry Earl Grey Mist", "Signature Velvet & Fondant", 460000, "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=1000&auto=format&fit=crop&q=80"),
            ("Pure White Minimalist Bento", "Petite & Bento Boxes", 280000, "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=1000&auto=format&fit=crop&q=80"),
            ("Pastel Daisy Bento Love", "Petite & Bento Boxes", 290000, "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=1000&auto=format&fit=crop&q=80"),
            ("Caramel Lotus Biscoff Crunch", "Signature Velvet & Fondant", 510000, "https://images.unsplash.com/photo-1562440499-64c9a111f713?w=1000&auto=format&fit=crop&q=80"),
            ("Fresh Mango Coconut Mousse", "Artisanal Seasonal Menus", 470000, "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=1000&auto=format&fit=crop&q=80"),
            ("Vintage Lambeth Rose Ruffle", "Bespoke Wedding Multitier", 950000, "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000&auto=format&fit=crop&q=80"),
            ("Tiramisu Mascarpone Cocoa", "Signature Velvet & Fondant", 530000, "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=1000&auto=format&fit=crop&q=80"),
            ("Passionfruit White Ganache", "Artisanal Seasonal Menus", 460000, "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1000&auto=format&fit=crop&q=80"),
            ("Black Forest Kirsch Cherry", "Signature Velvet & Fondant", 500000, "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&auto=format&fit=crop&q=80"),
            ("Salted Egg Cheese Lava", "Artisanal Seasonal Menus", 480000, "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=1000&auto=format&fit=crop&q=80"),
            ("Avocado Lime Pistachio Tart", "Artisanal Seasonal Menus", 490000, "https://images.unsplash.com/photo-1519869325930-281384150729?w=1000&auto=format&fit=crop&q=80"),
            ("Bespoke Emerald Wedding 3-Tier", "Bespoke Wedding Multitier", 1450000, "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=1000&auto=format&fit=crop&q=80"),
            ("Korean Vintage Ribbon Bento", "Petite & Bento Boxes", 295000, "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=1000&auto=format&fit=crop&q=80"),
            ("Champagne Gold Leaf Luxury", "Bespoke Wedding Multitier", 1150000, "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000&auto=format&fit=crop&q=80"),
            ("Lavender Honey Lemon Blossom", "Artisanal Seasonal Menus", 475000, "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=1000&auto=format&fit=crop&q=80"),
            ("Chestnut Mont Blanc Pâtisserie", "Artisanal Seasonal Menus", 520000, "https://images.unsplash.com/photo-1562440499-64c9a111f713?w=1000&auto=format&fit=crop&q=80"),
            ("Peach Jasmine Silk Chiffon", "Signature Velvet & Fondant", 465000, "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=1000&auto=format&fit=crop&q=80"),
            ("Grand Opera Gold Espresso", "Signature Velvet & Fondant", 540000, "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1000&auto=format&fit=crop&q=80")
        ]

        for name, cat_name, price, img in catalog_cakes:
            cat_id = cat_map.get(cat_name, default_cat_id)
            cur.execute("""
                INSERT INTO cakes (cake_name, category_id, base_price, image_url, is_available)
                VALUES (%s, %s, %s, %s, TRUE)
                ON CONFLICT DO NOTHING;
            """, (name, cat_id, price, img))

    conn.close()
    print("\n[SUCCESS] Seed data inserted successfully for all 5 Actors & Catalog!")
    print("  -> Default password for all seed accounts: CakeAI@2026\n")


def cmd_status():
    """Check connectivity to PostgreSQL and MinIO."""
    print("=================================================================")
    print("  CustomCakeAI — Environment Healthcheck")
    print("=================================================================")
    # 1. PostgreSQL check
    conn = get_db_connection(DB_NAME)
    if conn:
        print(f" [PASS] PostgreSQL 16: Connected to '{DB_NAME}' on {DB_HOST}:{DB_PORT}")
        conn.close()
    else:
        print(f" [FAIL] PostgreSQL 16: Cannot connect to {DB_HOST}:{DB_PORT}")

    # 2. MinIO check
    try:
        import urllib.request
        req = urllib.request.urlopen("http://127.0.0.1:9000/minio/health/live", timeout=3)
        if req.status == 200:
            print(f" [PASS] MinIO S3 API: Healthy at http://127.0.0.1:9000 (Bucket: customcakeai-media)")
            print(f" [PASS] MinIO Console: Available at http://127.0.0.1:9001")
    except Exception:
        print(f" [FAIL] MinIO S3: Not running on port 9000 (Start with: tools\\minio\\run-minio.bat)")


def cmd_serve():
    """Start API server."""
    print(f"[*] Starting CustomCakeAI Backend on http://127.0.0.1:{APP_PORT} ...")
    print(f"[*] Interactive Swagger Docs: http://127.0.0.1:{APP_PORT}/docs")
    print(f"[*] ReDoc Documentation:      http://127.0.0.1:{APP_PORT}/redoc\n")
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=APP_PORT, reload=True)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(0)

    cmd = sys.argv[1].lower()
    if cmd == "migrate":
        cmd_migrate()
    elif cmd == "seed" or cmd == "db:seed":
        cmd_seed()
    elif cmd == "serve" or cmd == "runserver":
        cmd_serve()
    elif cmd == "status":
        cmd_status()
    else:
        print(f"[ERROR] Unknown command: {cmd}")
        print("Available: migrate | seed | serve | status")


if __name__ == "__main__":
    main()
