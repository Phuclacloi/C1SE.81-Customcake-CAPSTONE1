import json
import re
import os
from pathlib import Path
import psycopg
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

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
    except Exception as e:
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

# 2. Connect to PostgreSQL
conn = psycopg.connect("host=127.0.0.1 port=5432 user=postgres password=postgres dbname=customcakeai_db")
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

    # Insert cakes
    inserted = 0
    for c in cakes:
        cat_id = cat_map.get(c.get("category"), default_cat_id)
        name = c["name"]
        price = float(c["price"])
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
