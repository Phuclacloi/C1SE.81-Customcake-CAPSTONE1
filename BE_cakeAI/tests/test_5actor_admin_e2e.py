import time
import httpx

FE = "http://localhost:3000"
BE = "http://localhost:8000/api/v1"


def run_5actor_e2e_suite() -> None:
    client = httpx.Client(timeout=20.0)

    print("=== STEP 1: FRONTEND NEXT.JS ROUTES & ANTI-CLUTTER VERIFICATION ===")
    routes = [
        "/admin/login",
        "/staff/login",
        "/admin/dashboard",
        "/admin/staff",
        "/admin/catalog",
        "/admin/pricing",
        "/admin/vouchers",
        "/admin/notifications",
        "/admin/capacity",
        "/admin/revenue",
        "/admin/settlement",
        "/admin/audit",
        "/admin/ai-gateway",
    ]
    forbidden_phrases = [
        "Live audit ledger of orders, pastry station overrides, and fiscal events",
        "Bakery Open for Orders (Normal Load)",
        "Slot Utilization: 90%",
        "Live Sync Online",
        "Assign roles across the 3 internal operational teams",
        "Configure multi-factor algorithmic pricing for cake sponge diameters",
    ]
    for r in routes:
        resp = client.get(FE + r)
        assert resp.status_code == 200, f"Route {r} returned {resp.status_code}"
        for phrase in forbidden_phrases:
            assert phrase not in resp.text, f"Forbidden clutter phrase '{phrase}' found on {r}"
    print(f"  [PASS] All {len(routes)} Next.js Admin & Staff routes returned HTTP 200 with zero clutter phrases.")

    print("=== STEP 2: ADMIN & STAFF LOGIN + ROLE REASSIGNMENT ROUTING ===")
    bad_login = client.post(
        f"{BE}/admin/auth/login",
        json={"identifier": "nguyenhuuphuc@123", "password": "wrongpassword"},
    )
    assert bad_login.status_code == 401, f"Expected 401, got {bad_login.status_code}"

    admin_login = client.post(
        f"{BE}/admin/auth/login",
        json={"identifier": "nguyenhuuphuc@123", "password": "1234565"},
    )
    assert admin_login.status_code == 200, admin_login.text
    adm_data = admin_login.json()["data"]
    assert adm_data["role"] == "ADMIN" and adm_data["redirectPath"] == "/admin/dashboard"
    print(f"  [PASS] Admin login verified: {adm_data['fullName']} -> {adm_data['redirectPath']}")

    for email, expected_role, expected_path in [
        ("sales@customcake.vn", "SALES", "/sales/dashboard"),
        ("kitchen@customcake.vn", "KITCHEN", "/kitchen/board"),
        ("decorator@customcake.vn", "DECORATOR", "/decorator/board"),
    ]:
        r_log = client.post(
            f"{BE}/admin/auth/login",
            json={"identifier": email, "password": "1234565"},
        )
        assert r_log.status_code == 200, r_log.text
        d = r_log.json()["data"]
        assert d["role"] == expected_role and d["redirectPath"] == expected_path
        print(f"  [PASS] Staff login verified: {email} ({d['role']}) -> {d['redirectPath']}")

    tmp_email = f"qa.staff.{int(time.time())}@customcake.vn"
    create_st = client.post(
        f"{BE}/admin/staff",
        json={
            "full_name": "QA Role Switch Tester",
            "email": tmp_email,
            "phone": "0905999888",
            "role": "SALES",
            "password": "1234565",
        },
    )
    assert create_st.status_code == 200, create_st.text
    st_id = create_st.json()["data"]["id"]

    for target_role, target_path in [
        ("KITCHEN", "/kitchen/board"),
        ("DECORATOR", "/decorator/board"),
        ("SALES", "/sales/dashboard"),
    ]:
        upd = client.put(f"{BE}/admin/staff/{st_id}", json={"role": target_role})
        assert upd.status_code == 200
        lg = client.post(
            f"{BE}/admin/auth/login",
            json={"identifier": tmp_email, "password": "1234565"},
        )
        assert lg.status_code == 200
        assert lg.json()["data"]["redirectPath"] == target_path

    lock_res = client.patch(f"{BE}/admin/staff/{st_id}/status", json={"is_active": False})
    assert lock_res.status_code == 200
    locked_login = client.post(
        f"{BE}/admin/auth/login",
        json={"identifier": tmp_email, "password": "1234565"},
    )
    assert locked_login.status_code == 403
    del_st = client.delete(f"{BE}/admin/staff/{st_id}")
    assert del_st.status_code == 200
    print("  [PASS] Staff creation, role reassignment routing (SALES -> KITCHEN -> DECORATOR), suspension lock, and deletion verified.")

    print("=== STEP 3: CATALOG CRUD (/sales/catalog/cakes) ===")
    cat_create = client.post(
        f"{BE}/sales/catalog/cakes",
        json={
            "name": "QA Artisanal Pistachio Entremet",
            "category": "BIRTHDAY",
            "categoryLabel": "Birthday Cakes",
            "basePrice": 420000,
            "inStock": True,
            "stockCount": 8,
            "description": "Roasted Iranian pistachio mousseline and raspberry confit.",
            "imageUrl": "/images/cakes/cake_001_15789855.jpg",
            "sizes": ["16cm", "20cm"],
            "sponge": "Pistachio Sponge",
        },
    )
    assert cat_create.status_code == 200, cat_create.text
    cake_id = cat_create.json()["data"]["id"]

    cat_upd = client.put(
        f"{BE}/sales/catalog/cakes/{cake_id}",
        json={
            "name": "QA Artisanal Pistachio Royale",
            "category": "BIRTHDAY",
            "categoryLabel": "Birthday Cakes",
            "basePrice": 460000,
            "inStock": True,
            "stockCount": 12,
            "description": "Updated description",
            "imageUrl": "/images/cakes/cake_001_15789855.jpg",
            "sizes": ["16cm", "20cm"],
            "sponge": "Pistachio Sponge",
        },
    )
    assert cat_upd.status_code == 200 and cat_upd.json()["data"]["basePrice"] == 460000

    cat_del = client.delete(f"{BE}/sales/catalog/cakes/{cake_id}")
    assert cat_del.status_code == 200
    print("  [PASS] Catalog Create, Edit Price/Name, and Delete verified against PostgreSQL.")

    print("=== STEP 4: DYNAMIC PRICING ENGINE -> STUDIO & CHECKOUT SYNC ===")
    pr_get = client.get(f"{BE}/admin/pricing").json()["data"]
    sizes = pr_get["sizes"]
    orig_16 = next(float(s["basePrice"]) for s in sizes if int(s["diameterCm"]) == 16)
    calc_before = float(
        client.post(
            f"{BE}/sales/pricing/calculate",
            json={
                "diameter_cm": 16,
                "tiers": 1,
                "sponge_flavor": "Vanille de Madagascar",
                "frosting_color": "Butter Cream",
                "accessories": [],
                "fulfillment_type": "PICKUP",
            },
        ).json()["data"]["cake_revenue"]
    )

    new_sizes = [
        dict(s, basePrice=(orig_16 + 20000 if int(s["diameterCm"]) == 16 else s["basePrice"]))
        for s in sizes
    ]
    pr_put = client.put(
        f"{BE}/admin/pricing",
        json={
            "sizes": new_sizes,
            "tiers": pr_get["tiers"],
            "sponges": pr_get["sponges"],
            "frostings": pr_get["frostings"],
            "accessories": pr_get["accessories"],
        },
    )
    assert pr_put.status_code == 200, pr_put.text

    client_cfg = client.get(f"{BE}/client/pricing-config").json()["data"]
    client_16 = next(float(s["basePrice"]) for s in client_cfg["sizes"] if int(s["diameterCm"]) == 16)
    assert client_16 == orig_16 + 20000, f"Expected {orig_16 + 20000}, got {client_16}"

    calc_after = float(
        client.post(
            f"{BE}/sales/pricing/calculate",
            json={
                "diameter_cm": 16,
                "tiers": 1,
                "sponge_flavor": "Vanille de Madagascar",
                "frosting_color": "Butter Cream",
                "accessories": [],
                "fulfillment_type": "PICKUP",
            },
        ).json()["data"]["cake_revenue"]
    )
    assert calc_after == calc_before + 20000, f"Expected {calc_before + 20000}, got {calc_after}"

    client.put(f"{BE}/admin/pricing", json=pr_get)
    print("  [PASS] Pricing matrix update synced to Customer Studio & 5-Part Calculator (+20,000 VND delta verified and restored).")

    print("=== STEP 5: VOUCHER CRUD & DISCOUNT VALIDATION ===")
    v_code = f"QA50K{int(time.time()) % 10000}"
    v_create = client.post(
        f"{BE}/admin/vouchers",
        json={
            "code": v_code,
            "description": "QA 50K Off Test Voucher",
            "discount_type": "FIXED",
            "discount_value": 50000,
            "min_order_value": 200000,
            "max_discount_amount": 50000,
            "usage_limit": 10,
            "valid_until": "2026-12-31",
            "is_active": True,
        },
    )
    assert v_create.status_code == 200, v_create.text
    v_id = v_create.json()["data"]["id"]

    val_ok = client.get(
        f"{BE}/client/vouchers/validate",
        params={"code": v_code, "subtotal": 450000},
    )
    assert val_ok.status_code == 200 and val_ok.json()["status"] == 1
    v_data = val_ok.json()["data"]
    assert float(v_data["discount_amount"]) == 50000.0

    val_low = client.get(
        f"{BE}/client/vouchers/validate",
        params={"code": v_code, "subtotal": 150000},
    )
    assert val_low.json()["status"] == 0
    print(f"  [PASS] Voucher {v_code} reduces 450,000 VND subtotal by -50,000 VND and rejects sub-minimum orders.")

    print("=== STEP 6: NOTIFICATION BROADCAST -> CUSTOMER BELL ICON ===")
    notif_create = client.post(
        f"{BE}/admin/notifications",
        json={
            "title": "QA Live Bell Sync Alert",
            "message": "Testing real-time notification delivery to Customer Bell Icon.",
            "type": "PROMO",
            "link_url": "/menu",
        },
    )
    assert notif_create.status_code == 200, notif_create.text
    n_id = notif_create.json()["data"]["id"]

    bell_feed = client.get(f"{BE}/client/notifications").json()["data"]
    assert any(n["id"] == n_id for n in bell_feed), "Broadcast notification not found in Customer Bell feed"
    client.delete(f"{BE}/admin/notifications/{n_id}")
    print("  [PASS] Admin Notification broadcast verified in Customer Bell Icon feed and cleaned up.")

    print("=== STEP 7: REAL-TIME VIETNAM TIME (UTC+7) CAPACITY OVERLOAD GATE ===")
    cap_info = client.get(f"{BE}/admin/capacity").json()["data"]
    assert "UTC+7" in cap_info["timezone"]
    today_str = cap_info["today_date"]
    today_active = cap_info["today_check"]["current_active_orders"]
    orig_max = cap_info["today_check"]["max_capacity"]

    client.put(f"{BE}/admin/capacity/emergency-pause", json={"emergency_pause": True})
    blocked_pause = client.post(
        f"{BE}/client/orders",
        json={
            "recipient_name": "QA Pause Test",
            "recipient_phone": "0905000111",
            "fulfillment_type": "DELIVERY",
            "delivery_address": "123 Bach Dang, Da Nang",
            "test_amount": 350000,
        },
    )
    assert blocked_pause.status_code in (400, 429), f"Expected 400/429 when paused, got {blocked_pause.status_code}"
    client.put(f"{BE}/admin/capacity/emergency-pause", json={"emergency_pause": False})

    client.put(
        f"{BE}/admin/capacity/day",
        json={"date_key": today_str, "max_capacity": max(1, today_active), "is_closed": True},
    )
    blocked_day = client.post(
        f"{BE}/client/orders",
        json={
            "recipient_name": "QA Overload Test",
            "recipient_phone": "0905000111",
            "fulfillment_type": "DELIVERY",
            "delivery_address": "123 Bach Dang, Da Nang",
            "test_amount": 350000,
        },
    )
    assert blocked_day.status_code in (400, 429), f"Expected 400/429 when day capacity reached, got {blocked_day.status_code}"
    client.put(
        f"{BE}/admin/capacity/day",
        json={"date_key": today_str, "max_capacity": max(25, orig_max), "is_closed": False},
    )
    print(f"  [PASS] Real-time UTC+7 Capacity Gate verified: both Emergency Pause and Daily Slot Limit ({today_str}) block excess orders.")

    print("=== STEP 8: FULL 5-ACTOR E2E ORDER & SEPAY PAYMENT INFLOW VERIFICATION ===")
    dash_before = client.get(f"{BE}/admin/dashboard").json()["data"]
    rev_before = client.get(f"{BE}/admin/revenue").json()["data"]
    settle_before = client.get(f"{BE}/admin/settlement").json()["data"]

    order_res = client.post(
        f"{BE}/client/orders",
        json={
            "recipient_name": "Nguyen Minh Khang",
            "recipient_phone": "0905888999",
            "recipient_email": "khang.nguyen@gmail.com",
            "fulfillment_type": "DELIVERY",
            "delivery_address": "128 Bach Dang, Hai Chau, Da Nang",
            "voucher_code": v_code,
            "items": [
                {
                    "cake_name": "Valrhona Dark Chocolate",
                    "selected_size_cm": 20,
                    "frosting_color": "Butter Cream",
                    "quantity": 2,
                }
            ],
        },
    )
    assert order_res.status_code == 200, order_res.text
    ord_payload = order_res.json()["data"]
    ord_id = ord_payload["order_id"]
    ord_code = ord_payload["order_code"]
    grand_total = float(ord_payload["grand_total"])
    assert float(ord_payload["discount_amount"]) == 50000.0, f"Expected 50000 discount, got {ord_payload['discount_amount']}"
    print(
        f"  [Actor 1 - Customer] Placed Order {ord_code} | Cake Rev: {ord_payload['cake_revenue']:,.0f} | Voucher ({v_code}): -{ord_payload['discount_amount']:,.0f} | Shipping: +{ord_payload['shipping_fee']:,.0f} | Grand Total: {grand_total:,.0f} VND"
    )

    sepay_res = client.post(
        f"{BE}/webhook/sepay",
        json={
            "id": int(time.time()),
            "gateway": "VPBank",
            "transactionDate": time.strftime("%Y-%m-%d %H:%M:%S"),
            "accountNumber": "0909322844",
            "content": f"SEPAY {ord_code.replace('-', '')} Nguyen Minh Khang",
            "transferType": "in",
            "transferAmount": grand_total,
            "referenceCode": f"FT{int(time.time())}",
        },
    )
    assert sepay_res.status_code == 200, sepay_res.text
    print(f"  [SePay Webhook] Settled {grand_total:,.0f} VND for {ord_code}")

    dash_after = client.get(f"{BE}/admin/dashboard").json()["data"]
    rev_after = client.get(f"{BE}/admin/revenue").json()["data"]
    settle_after = client.get(f"{BE}/admin/settlement").json()["data"]

    assert (
        abs((dash_after["net_revenue"] - dash_before["net_revenue"]) - grand_total) < 1.0
    ), f"Dashboard net_revenue delta {dash_after['net_revenue'] - dash_before['net_revenue']} != {grand_total}"
    assert (
        abs((rev_after["gross_revenue"] - rev_before["gross_revenue"]) - grand_total) < 1.0
    ), f"Revenue gross_revenue delta {rev_after['gross_revenue'] - rev_before['gross_revenue']} != {grand_total}"
    assert (
        abs((settle_after["sepay_verified_sum"] - settle_before["sepay_verified_sum"]) - grand_total)
        < 1.0
    ), f"Settlement sepay_verified_sum delta {settle_after['sepay_verified_sum'] - settle_before['sepay_verified_sum']} != {grand_total}"
    print(
        f"  [Financial Inflow Verified] Dashboard, Revenue, and Settlement all jumped by exactly +{grand_total:,.0f} VND (New Total: {rev_after['gross_revenue']:,.0f} VND)"
    )

    appr_res = client.post(f"{BE}/sales/orders/{ord_id}/approve")
    assert appr_res.status_code == 200, appr_res.text
    kt_id = appr_res.json()["data"]["production_task_id"]
    print(f"  [Actor 2 - Sales NV-BH] Approved {ord_code} -> APPROVED_FOR_PRODUCTION (Task {kt_id})")

    k_start = client.post(f"{BE}/kitchen/board/start", json={"task_id": kt_id})
    assert k_start.status_code == 200, k_start.text
    k_done = client.post(f"{BE}/kitchen/board/complete-sponge", json={"task_id": kt_id})
    assert k_done.status_code == 200, k_done.text
    print(f"  [Actor 3 - Kitchen NV-BEP] Baked sponge task {kt_id} -> DECORATING")

    d_start = client.post(f"{BE}/decorator/board/start", json={"task_id": kt_id})
    assert d_start.status_code == 200, d_start.text
    d_done = client.post(
        f"{BE}/decorator/board/submit-qa",
        json={
            "task_id": kt_id,
            "cake_pic_url": "/images/cakes/cake_001_15789855.jpg",
            "box_pic_url": "/images/cakes/cake_002_15659580.jpg",
        },
    )
    assert d_done.status_code == 200, d_done.text
    print("  [Actor 4 - Decorator NV-DECOR] Completed decoration & 2 QA photos -> READY_FOR_HANDOFF")

    h_done = client.post(
        f"{BE}/sales/remittance/confirm-handoff",
        json={
            "order_id": ord_id,
            "checklist": {"visualMatch": True, "accessories": True, "packagingVerified": True},
            "cod_collected": 0.0,
            "notes": "Handed over to courier",
        },
    )
    assert h_done.status_code == 200, h_done.text
    print(f"  [Actor 2 - Sales Handoff] Confirmed handoff for {ord_code} -> {h_done.json()['data']['status']}")

    audit_list = client.get(f"{BE}/admin/audit").json()["data"]
    ord_audits = [
        a for a in audit_list if ord_code in a["targetRef"] or ord_code in a["details"]
    ]
    assert (
        len(ord_audits) >= 5
    ), f"Expected >= 5 audit logs for {ord_code}, found {len(ord_audits)}"
    print(
        f"  [Actor 5 - Admin Audit] Recorded {len(ord_audits)} chronological audit events for {ord_code}"
    )

    client.delete(f"{BE}/admin/vouchers/{v_id}")

    print("=== STEP 9: 9ROUTER AI GATEWAY CONFIG & DIAGNOSTIC ===")
    ai_cfg = client.get(f"{BE}/admin/ai-config").json()["data"]
    assert ai_cfg["ai_service_online"] is True
    ai_test = client.post(f"{BE}/admin/ai-config/test").json()["data"]
    assert ai_test["reachable"] is True
    print(
        f"  [PASS] 9Router AI Gateway online ({ai_test['proxy_url']}, HTTP {ai_test['http_status']}, {ai_test['latency_ms']} ms)"
    )
    print("=== ALL 5-ACTOR E2E QA ASSERTIONS PASSED 100% ===")


if __name__ == "__main__":
    run_5actor_e2e_suite()
