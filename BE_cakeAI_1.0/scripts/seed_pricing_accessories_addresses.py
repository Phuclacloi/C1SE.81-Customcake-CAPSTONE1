import psycopg2
from psycopg2.extras import RealDictCursor
import uuid
import json

def seed_pricing_accessories_addresses():
    conn = psycopg2.connect('postgresql://postgres:postgres@localhost:5432/customcakeai_db')
    cur = conn.cursor(cursor_factory=RealDictCursor)

    print("[1] Seeding customer_addresses table...")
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
    cur.execute("SELECT count(*) FROM customer_addresses;")
    addr_cnt = cur.fetchone()["count"]

    print("\n=== FINAL VERIFICATION COUNTS ===")
    print(f"customer_addresses count: {addr_cnt}")

    cur.close()
    conn.close()

if __name__ == "__main__":
    seed_pricing_accessories_addresses()
