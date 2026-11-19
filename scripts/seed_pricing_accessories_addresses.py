import psycopg2
from psycopg2.extras import RealDictCursor
import uuid
import json

def seed_pricing_accessories_addresses():
    conn = psycopg2.connect('postgresql://postgres:postgres@localhost:5432/customcakeai_db')
    cur = conn.cursor(cursor_factory=RealDictCursor)

    print("[1] Enhancing accessories table...")
    # List of realistic artisanal accessories
    accessories_seed = [
        # Existing ones (update or insert)
        {"id": "6e5576a7-f133-4ddc-b912-55b5db790bbf", "name": "24K Edible Gold Leaf Flakes", "category": "Toppers", "price": 30000.0, "stock_qty": 60, "image_url": "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=400&q=80"},
        {"id": "4ce5123e-bbf1-44b1-9cbe-52ce8411a51e", "name": "Artisanal Velvet Cake Box & Ribbon", "category": "Packaging & Ribbons", "price": 20000.0, "stock_qty": 150, "image_url": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&q=80"},
        {"id": "065aaad1-3aca-4e4b-9a04-0eab98cacf41", "name": "Crown Royal Topper (Gold Plated)", "category": "Toppers", "price": 25000.0, "stock_qty": 80, "image_url": "https://images.unsplash.com/photo-1535141192574-5d4897c13136?w=400&q=80"},
        {"id": "1a5bff6b-0d9a-4827-8c4e-592d635683dd", "name": "Custom Calligraphy Wood Card", "category": "Toppers", "price": 10000.0, "stock_qty": 300, "image_url": "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=400&q=80"},
        {"id": "38ce6c3d-bdd3-449c-9c07-ef4a430e1fea", "name": "French Macaron Trio Topper", "category": "Candies & Sweets", "price": 25000.0, "stock_qty": 90, "image_url": "https://images.unsplash.com/photo-1569864321340-9a25b38d3f11?w=400&q=80"},
        {"id": "1a80f791-f595-4962-973a-07448c8ca85d", "name": "Fresh Dalat Strawberry Crown", "category": "Fresh Fruits", "price": 20000.0, "stock_qty": 75, "image_url": "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400&q=80"},
        {"id": "735a4aec-c89a-46a9-894e-4aebc6a5cdfb", "name": "Handcrafted Satin Ribbon Bow Set", "category": "Packaging & Ribbons", "price": 15000.0, "stock_qty": 120, "image_url": "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?w=400&q=80"},
        {"id": "02656a9a-9a44-4a37-a979-958c6ad83652", "name": "Sparkling Gold Candle Set (6pcs)", "category": "Candles & Toppers", "price": 15000.0, "stock_qty": 200, "image_url": "https://images.unsplash.com/photo-1574870111867-089730e5a72b?w=400&q=80"},
        # Additional rich accessories
        {"id": "b1a2c3d4-e5f6-4a1b-8c2d-3e4f5a6b7c8d", "name": "Luxury Rose Gold Cake Knife & Server", "category": "Tableware", "price": 35000.0, "stock_qty": 85, "image_url": "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=400&q=80"},
        {"id": "c2b3a4d5-e6f7-4b2c-9d3e-4f5a6b7c8d9e", "name": "Sweet Organic Blueberries Garnish", "category": "Fresh Fruits", "price": 30000.0, "stock_qty": 45, "image_url": "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=400&q=80"},
        {"id": "d3c4b5a6-e7f8-4c3d-ae4f-5a6b7c8d9e0f", "name": "Golden Sun-Dried Raisins & Pecans", "category": "Candies & Sweets", "price": 15000.0, "stock_qty": 65, "image_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80"},
        {"id": "e4d5c6b7-a8f9-4d4e-bf5a-6b7c8d9e0f1a", "name": "Handmade Belgian Chocolate Pearls", "category": "Candies & Sweets", "price": 25000.0, "stock_qty": 95, "image_url": "https://images.unsplash.com/photo-1548848221-0c2e497ed557?w=400&q=80"},
        {"id": "f5e6d7c8-b9a0-4e5f-c06b-7c8d9e0f1a2b", "name": "Pastel Macaron Rainbow Tower (5pcs)", "category": "Candies & Sweets", "price": 40000.0, "stock_qty": 50, "image_url": "https://images.unsplash.com/photo-1569864321340-9a25b38d3f11?w=400&q=80"},
        {"id": "a6f7e8d9-c0b1-4f6a-d17c-8d9e0f1a2b3c", "name": "Vintage Brass Number Candle Set (0-9)", "category": "Candles & Toppers", "price": 20000.0, "stock_qty": 140, "image_url": "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=400&q=80"},
        {"id": "b7a8f9e0-d1c2-4a7b-e28d-9e0f1a2b3c4d", "name": "French Candied Orange Peel Rosettes", "category": "Fresh Fruits", "price": 18000.0, "stock_qty": 40, "image_url": "https://images.unsplash.com/photo-1557800636-894a64c1696f?w=400&q=80"},
        {"id": "c8b9a0f1-e2d3-4b8c-f39e-0f1a2b3c4d5e", "name": "Wild Mountain Berry Compote Jar", "category": "Candies & Sweets", "price": 22000.0, "stock_qty": 60, "image_url": "https://images.unsplash.com/photo-1506459225024-1428097a7e18?w=400&q=80"}
    ]

    for acc in accessories_seed:
        cur.execute("""
            INSERT INTO accessories (accessory_id, name, category, price, stock_qty, is_active, image_url)
            VALUES (%(id)s::uuid, %(name)s, %(category)s, %(price)s, %(stock_qty)s, true, %(image_url)s)
            ON CONFLICT (accessory_id) DO UPDATE SET
                name = EXCLUDED.name,
                category = EXCLUDED.category,
                price = EXCLUDED.price,
                stock_qty = EXCLUDED.stock_qty,
                is_active = EXCLUDED.is_active,
                image_url = EXCLUDED.image_url;
        """, acc)

    conn.commit()
    print(f"Accessories seeded: {len(accessories_seed)} items.")

    print("\n[2] Synchronizing system_settings 'pricing_matrix'...")
    cur.execute("SELECT setting_value FROM system_settings WHERE setting_key = 'pricing_matrix'")
    pm_row = cur.fetchone()
    if pm_row and pm_row["setting_value"]:
        matrix = dict(pm_row["setting_value"])
    else:
        matrix = {}

    cur.execute("SELECT accessory_id, name, category, price, stock_qty, is_active FROM accessories ORDER BY name;")
    all_acc = cur.fetchall()
    matrix["accessories"] = [
        {
            "id": str(r["accessory_id"]),
            "name": r["name"],
            "category": r["category"] or "Toppers",
            "unitPrice": float(r["price"]),
            "stockQty": int(r["stock_qty"]),
            "active": bool(r["is_active"])
        }
        for r in all_acc
    ]

    cur.execute("""
        INSERT INTO system_settings (setting_key, setting_value, updated_at)
        VALUES ('pricing_matrix', %s::jsonb, CURRENT_TIMESTAMP)
        ON CONFLICT (setting_key) DO UPDATE
        SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
    """, (json.dumps(matrix),))
    conn.commit()
    print("Pricing matrix synchronized with accessories.")

    print("\n[3] Seeding cake_accessories table...")
    # Fetch all cakes
    cur.execute("SELECT cake_id, cake_name, category_id FROM cakes ORDER BY cake_name;")
    cakes = cur.fetchall()
    print(f"Found {len(cakes)} cakes in catalog.")

    # Group accessories by type
    acc_by_id = {str(a["accessory_id"]): a for a in all_acc}
    gold_leaf_id = "6e5576a7-f133-4ddc-b912-55b5db790bbf"
    velvet_box_id = "4ce5123e-bbf1-44b1-9cbe-52ce8411a51e"
    crown_topper_id = "065aaad1-3aca-4e4b-9a04-0eab98cacf41"
    wood_card_id = "1a5bff6b-0d9a-4827-8c4e-592d635683dd"
    macaron_trio_id = "38ce6c3d-bdd3-449c-9c07-ef4a430e1fea"
    strawberry_crown_id = "1a80f791-f595-4962-973a-07448c8ca85d"
    satin_ribbon_id = "735a4aec-c89a-46a9-894e-4aebc6a5cdfb"
    sparkling_candle_id = "02656a9a-9a44-4a37-a979-958c6ad83652"
    knife_server_id = "b1a2c3d4-e5f6-4a1b-8c2d-3e4f5a6b7c8d"
    blueberries_id = "c2b3a4d5-e6f7-4b2c-9d3e-4f5a6b7c8d9e"
    chocolate_pearls_id = "e4d5c6b7-a8f9-4d4e-bf5a-6b7c8d9e0f1a"
    number_candles_id = "a6f7e8d9-c0b1-4f6a-d17c-8d9e0f1a2b3c"

    cake_acc_pairs = set()

    for idx, c in enumerate(cakes):
        c_id = str(c["cake_id"])
        c_name = c["cake_name"].lower()

        # Context-based realistic pairings
        assigned_accs = []
        if any(w in c_name for w in ["birthday", "doraemon", "frozen", "car", "monster", "construction", "doodle"]):
            assigned_accs.extend([sparkling_candle_id, wood_card_id, number_candles_id, macaron_trio_id])
        elif any(w in c_name for w in ["anniversary", "love", "wedding", "blush", "crimson", "floral"]):
            assigned_accs.extend([velvet_box_id, satin_ribbon_id, gold_leaf_id, knife_server_id])
        elif any(w in c_name for w in ["whiskey", "gentleman", "g-wagon", "royal", "charcoal", "beer"]):
            assigned_accs.extend([crown_topper_id, gold_leaf_id, velvet_box_id, chocolate_pearls_id])
        elif any(w in c_name for w in ["strawberry", "fruit", "matcha", "salted egg", "earl grey", "vanille"]):
            assigned_accs.extend([strawberry_crown_id, blueberries_id, macaron_trio_id, satin_ribbon_id])
        else:
            # General premium defaults
            assigned_accs.extend([sparkling_candle_id, wood_card_id, satin_ribbon_id])

        # Pick 2-4 distinct accessories
        for aid in assigned_accs[:3]:
            if aid in acc_by_id:
                cake_acc_pairs.add((c_id, aid))

    # Insert pairs
    cur.execute("DELETE FROM cake_accessories;")
    for cid, aid in cake_acc_pairs:
        cur.execute("""
            INSERT INTO cake_accessories (cake_id, accessory_id)
            VALUES (%s::uuid, %s::uuid)
            ON CONFLICT DO NOTHING;
        """, (cid, aid))

    conn.commit()
    print(f"cake_accessories seeded: {len(cake_acc_pairs)} links created across {len(cakes)} cakes.")

    print("\n[4] Seeding customer_addresses table...")
    # Fetch customers
    cur.execute("SELECT user_id, full_name, email, phone FROM users WHERE role = 'CUSTOMER';")
    customers = cur.fetchall()
    print(f"Found {len(customers)} customers in database.")

    # High-profile specific customers
    cur.execute("DELETE FROM customer_addresses;")

    # Defined realistic addresses in Da Nang
    da_nang_addresses_pool = [
        ("Hai Chau", "45 Bach Dang, Thach Thang, Hai Chau, Da Nang", 1.8),
        ("Hai Chau", "123 Tran Phu, Hai Chau 1, Hai Chau, Da Nang", 1.5),
        ("Hai Chau", "02 2 Thang 9 Street, Binh Hien, Hai Chau, Da Nang", 2.4),
        ("Hai Chau", "290 Hung Vuong, Vinh Trung, Hai Chau, Da Nang", 2.1),
        ("Thanh Khe", "254 Nguyen Van Linh, Thac Gian, Thanh Khe, Da Nang", 3.2),
        ("Thanh Khe", "234 Dien Bien Phu, Chinh Gian, Thanh Khe, Da Nang", 3.8),
        ("Son Tra", "Han River Bridge Entrance, An Hai Bac, Son Tra, Da Nang", 2.9),
        ("Son Tra", "Vo Nguyen Giap, Phuoc My, Son Tra, Da Nang", 4.5),
        ("Ngu Hanh Son", "81 Huyen Tran Cong Chua, Hoa Hai, Ngu Hanh Son, Da Nang", 7.5),
        ("Cam Le", "29 Thang 3 Street, Hoa Xuan, Cam Le, Da Nang", 6.2),
        ("Lien Chieu", "54 Nguyen Luong Bang, Hoa Khanh Bac, Lien Chieu, Da Nang", 9.1),
    ]

    addr_count = 0
    for i, cust in enumerate(customers):
        uid = str(cust["user_id"])
        email = cust.get("email") or ""

        # Nguyen Hoai An (default customer member)
        if "customer@customcake.vn" in email or uid == "d4fdb95b-7349-4432-9113-aaec6665f72e":
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Hai Chau', '45 Bach Dang, Thach Thang, Hai Chau, Da Nang', 1.8, true);
            """, (uid,))
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Thanh Khe', '254 Nguyen Van Linh, Thac Gian, Thanh Khe, Da Nang', 3.2, false);
            """, (uid,))
            addr_count += 2
        elif "thachtrang" in email or "thach" in cust.get("full_name", "").lower():
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Hai Chau', '123 Tran Phu, Hai Chau 1, Hai Chau, Da Nang', 1.5, true);
            """, (uid,))
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Hai Chau', '02 2 Thang 9 Street, Binh Hien, Hai Chau, Da Nang', 2.4, false);
            """, (uid,))
            addr_count += 2
        elif "celebration" in email:
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Ngu Hanh Son', '81 Huyen Tran Cong Chua, Hoa Hai, Ngu Hanh Son, Da Nang', 7.5, true);
            """, (uid,))
            addr_count += 1
        elif "snacker" in email:
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, 'Thanh Khe', '234 Dien Bien Phu, Chinh Gian, Thanh Khe, Da Nang', 3.8, true);
            """, (uid,))
            addr_count += 1
        else:
            # Seed 1 address for other customers from pool
            dist_name, street_name, km = da_nang_addresses_pool[i % len(da_nang_addresses_pool)]
            cur.execute("""
                INSERT INTO customer_addresses (user_id, district, street_address, distance_km, is_default)
                VALUES (%s::uuid, %s, %s, %s, true);
            """, (uid, dist_name, street_name, km))
            addr_count += 1

    conn.commit()
    print(f"customer_addresses seeded: {addr_count} addresses created.")

    # Verification counts
    cur.execute("SELECT count(*) FROM accessories;")
    acc_cnt = cur.fetchone()["count"]
    cur.execute("SELECT count(*) FROM cake_accessories;")
    ca_cnt = cur.fetchone()["count"]
    cur.execute("SELECT count(*) FROM customer_addresses;")
    addr_cnt = cur.fetchone()["count"]

    print("\n=== FINAL VERIFICATION COUNTS ===")
    print(f"accessories count: {acc_cnt}")
    print(f"cake_accessories count: {ca_cnt}")
    print(f"customer_addresses count: {addr_cnt}")

    cur.close()
    conn.close()

if __name__ == "__main__":
    seed_pricing_accessories_addresses()
