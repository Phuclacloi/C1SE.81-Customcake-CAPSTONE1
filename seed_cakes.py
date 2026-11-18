import json
import re
import os
import sys
from pathlib import Path
import psycopg
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
load_dotenv(BASE_DIR / ".env")

from app.core.config import settings

# 1. Parse mockCakes.ts
mock_cakes_path = BASE_DIR.parent / "FE_cakeAI_1.0" / "src" / "data" / "mockCakes.ts"
with open(mock_cakes_path, "r", encoding="utf-8") as f:
    content = f.read()

cakes = []
raw_blocks = content.split("{\n    \"id\":")
for block in raw_blocks[1:]:
    block = "{\n    \"id\":" + block
    block = block.split("},\n  {")[0]
    block = block.split("}\n];")[0]
    if not block.strip().endswith("}"):
        block = block.strip() + "\n}"
    try:
        data = json.loads(block)
        cakes.append(data)
    except Exception:
        # Fallback regex
        m_id = re.search(r'"id":\s*"([^"]+)"', block)
        m_name = re.search(r'"name":\s*"([^"]+)"', block)
        m_price = re.search(r'"price":\s*(\d+)', block)
        m_cat = re.search(r'"category":\s*"([^"]+)"', block)
        m_url = re.search(r'"url":\s*"([^"]+)"', block)
        if m_id and m_name and m_price and m_url:
            cakes.append({
                "id": m_id.group(1),
                "name": m_name.group(1),
                "price": int(m_price.group(1)),
                "category": m_cat.group(1) if m_cat else "Artisanal Seasonal Menus",
                "url": m_url.group(1)
            })

print(f"Parsed {len(cakes)} cakes from mockCakes.ts!")

# 2. Connect to PostgreSQL via .env / settings
conn = psycopg.connect(
    host=settings.DB_HOST,
    port=settings.DB_PORT,
    user=settings.DB_USERNAME,
    password=settings.DB_PASSWORD,
    dbname=settings.DB_DATABASE,
)
with conn.cursor() as cur:
    # Ensure categories exist
    cur.execute("SELECT category_id, category_name FROM cake_categories;")
    cat_map = {row[1]: row[0] for row in cur.fetchall()}
    default_cat_id = list(cat_map.values())[0]

    # Category mappings
    category_aliases = {
        "Chocolate Indulgence": "Signature Velvet & Fondant",
        "Fresh Fruit & Chiffon": "Artisanal Seasonal Menus",
        "Luxury Multitier Wedding": "Bespoke Wedding Multitier",
        "Minimalist & Bento Aesthetic": "Petite & Bento Boxes",
        "Artisan Celebration Cakes": "Signature Velvet & Fondant",
        "Artisanal Seasonal Menus": "Artisanal Seasonal Menus"
    }

    # Ensure all aliases exist in cat_map
    for alias, standard_name in category_aliases.items():
        if alias not in cat_map and standard_name in cat_map:
            cat_map[alias] = cat_map[standard_name]

    STUDENT_PRICE_BY_NAME = {
        "Pure Vanilla Bean Fresh Cream Cake": 95000.0,
        "Wild Berry Coulis Panna Cotta Cake": 105000.0,
        "Classic Strawberry Fresh Milk Cream Cake": 110000.0,
        "Kyoto Uji Matcha Chiffon Mousse Cake": 115000.0,
        "Tropical Mango Passionfruit Panna Cotta Cake": 115000.0,
        "Artisan Salted Egg Pork Floss Sponge Cake": 120000.0,
        "Korean Vintage Pastel Rose Anniversary Cake": 120000.0,
        "Botanical Floral Garden Anniversary Cake": 125000.0,
        "Double Cheese Lava Salted Egg Sponge": 125000.0,
        "San Sebastian Basque Burnt Cheesecake": 125000.0,
        "Triple Belgian Dark Chocolate Mousse": 130000.0,
        "Atelier Royal Mango Charlotte": 130000.0,
        "Italian Espresso Cocoa Tiramisu Cake": 130000.0,
        "New York Baked Raspberry Cheesecake": 135000.0,
        "Raspberry Heart Velvet Anniversary Cake": 135000.0,
        "Teddy Bear Cloud Fantasy Birthday Cake": 135000.0,
        "Royal Princess Crown Pastel Cake": 140000.0,
        "French Butter Macaron Gift Box (12 Pcs)": 75000.0,
        "Parisian Almond Financiers Box (8 Pcs)": 65000.0,
        "Artisan Chocolate Sable Cookies Jar": 55000.0,
        "Bridal Ivory Silk 1-Tier Wedding Cake": 150000.0,
        "Royal Princess 2-Tier Banquet Cake": 180000.0,
        "Ivory White Pearl 2-Tier Wedding Cake": 195000.0,
        "Grand Imperial 3-Tier Golden Wedding Cake": 220000.0,
    }

    # Insert cakes
    inserted = 0
    for c in cakes:
        cat_id = cat_map.get(c.get("category"), default_cat_id)
        name = c["name"]
        price = float(STUDENT_PRICE_BY_NAME.get(name, c["price"]))
        img_url = c["url"]

        # Check if already exists
        cur.execute("SELECT cake_id FROM cakes WHERE cake_name = %s;", (name,))
        if not cur.fetchone():
            cur.execute("""
                INSERT INTO cakes (category_id, cake_name, image_url, base_price, is_available)
                VALUES (%s, %s, %s, %s, TRUE);
            """, (cat_id, name, img_url, price))
            inserted += 1

    conn.commit()
    cur.execute("SELECT COUNT(*) FROM cakes;")
    total = cur.fetchone()[0]
    print(f"Successfully seeded {inserted} new cakes! Total cakes in PostgreSQL: {total}")

conn.close()
