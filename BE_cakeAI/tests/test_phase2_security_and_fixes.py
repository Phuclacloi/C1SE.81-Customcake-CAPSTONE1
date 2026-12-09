"""
Phase 2 Security, RBAC, Pricing, SSRF, Feasibility & Mail Regression Tests.
All DB/order artifacts use QA_TEST_* markers and clean up deterministically in try...finally.
"""

from __future__ import annotations

import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService

client = TestClient(app)


def _make_headers(role: str, user_id: str | None = None) -> dict[str, str]:
    uid = user_id or str(uuid.uuid4())
    token = create_access_token({"sub": uid, "email": f"qa_test_{role.lower()}@example.com", "role": role})
    return {"Authorization": f"Bearer {token}"}


def _future_due(days: int = 10) -> str:
    return (datetime.now(timezone(timedelta(hours=7))) + timedelta(days=days)).isoformat()


def _cleanup_orders(order_ids: list[str], order_codes: list[str]) -> None:
    if not order_ids and not order_codes:
        return
    with get_db() as conn:
        with conn.cursor() as cur:
            if order_ids:
                cur.execute(
                    "DELETE FROM qa_inspections WHERE production_task_id IN "
                    "(SELECT production_task_id FROM production_tasks WHERE order_id = ANY(%s::uuid[]));",
                    (order_ids,),
                )
                cur.execute("DELETE FROM production_tasks WHERE order_id = ANY(%s::uuid[]);", (order_ids,))
                cur.execute("DELETE FROM payments WHERE order_id = ANY(%s::uuid[]);", (order_ids,))
                cur.execute("DELETE FROM order_items WHERE order_id = ANY(%s::uuid[]);", (order_ids,))
                cur.execute("DELETE FROM orders WHERE order_id = ANY(%s::uuid[]);", (order_ids,))
            for code in order_codes:
                cur.execute("DELETE FROM notifications WHERE link_url LIKE %s;", (f"%{code}%",))
                cur.execute("DELETE FROM audit_logs WHERE target_ref LIKE %s;", (f"%{code}%",))


def test_mock_tokens_are_rejected_everywhere():
    mock_tokens = [
        "mock-staff-token-admin",
        "mock-staff-token-sales",
        "staff-token-kitchen",
        "mock-cust-token",
        "dev-mode-token",
        "dev-token",
        "token-abc",
    ]
    for tok in mock_tokens:
        hdrs = {"Authorization": f"Bearer {tok}"}
        assert client.get("/api/v1/client/auth/profile", headers=hdrs).status_code == 401
        assert client.get("/api/v1/admin/users", headers=hdrs).status_code == 401
        assert client.get("/api/v1/sales/dashboard/overview", headers=hdrs).status_code == 401


def test_negative_rbac_matrix_six_roles():
    role_headers = {
        "UNAUTH": {},
        "CUSTOMER": _make_headers("CUSTOMER"),
        "SALES": _make_headers("SALES"),
        "KITCHEN": _make_headers("KITCHEN"),
        "DECORATOR": _make_headers("DECORATOR"),
        "ADMIN": _make_headers("ADMIN"),
    }

    admin_only_routes = [
        ("GET", "/api/v1/admin/vouchers"),
        ("GET", "/api/v1/admin/notifications"),
        ("GET", "/api/v1/admin/audit"),
        ("GET", "/api/v1/admin/revenue"),
        ("GET", "/api/v1/admin/staff"),
        ("GET", "/api/v1/admin/users"),
        ("GET", "/api/v1/admin/ai-studio/options"),
        ("GET", "/api/v1/admin/ai-config"),
    ]
    for method, path in admin_only_routes:
        assert client.request(method, path).status_code == 401, path
        for role in ("CUSTOMER", "SALES", "KITCHEN", "DECORATOR"):
            resp = client.request(method, path, headers=role_headers[role])
            assert resp.status_code == 403, f"{role} bypassed {path}: {resp.status_code}"
        assert client.request(method, path, headers=role_headers["ADMIN"]).status_code == 200, path

    sales_routes = [
        ("GET", "/api/v1/sales/dashboard/overview"),
        ("GET", "/api/v1/sales/revenue/overview"),
        ("GET", "/api/v1/sales/customers"),
        ("POST", "/api/v1/client/orders/QA_TEST_MISSING/simulate-payment"),
        ("POST", "/api/v1/sales/counter/simulate-payment/QA_TEST_MISSING"),
    ]
    for method, path in sales_routes:
        assert client.request(method, path).status_code == 401, path
        for role in ("CUSTOMER", "KITCHEN", "DECORATOR"):
            resp = client.request(method, path, headers=role_headers[role])
            assert resp.status_code == 403, f"{role} bypassed {path}: {resp.status_code}"
        for role in ("SALES", "ADMIN"):
            resp = client.request(method, path, headers=role_headers[role])
            assert resp.status_code not in (401, 403), f"{role} blocked on {path}: {resp.status_code}"

    # Kitchen routes
    assert client.get("/api/v1/kitchen/board/tasks").status_code == 401
    for role in ("CUSTOMER", "SALES", "DECORATOR"):
        assert client.get("/api/v1/kitchen/board/tasks", headers=role_headers[role]).status_code == 403
    for role in ("KITCHEN", "ADMIN"):
        assert client.get("/api/v1/kitchen/board/tasks", headers=role_headers[role]).status_code == 200

    # Decorator routes
    assert client.get("/api/v1/decorator/board/tasks").status_code == 401
    for role in ("CUSTOMER", "SALES", "KITCHEN"):
        assert client.get("/api/v1/decorator/board/tasks", headers=role_headers[role]).status_code == 403
    for role in ("DECORATOR", "ADMIN"):
        assert client.get("/api/v1/decorator/board/tasks", headers=role_headers[role]).status_code == 200

    # Feasibility production claim / QA staff routes
    assert client.post("/api/v1/production-tasks/nonexistent/claim").status_code == 401
    assert client.post("/api/v1/production-tasks/nonexistent/claim", headers=role_headers["CUSTOMER"]).status_code == 403
    assert client.post("/api/v1/production-tasks/nonexistent/claim", headers=role_headers["SALES"]).status_code == 403

    assert client.post("/api/v1/qa/inspections", json={}).status_code == 401
    for role in ("CUSTOMER", "SALES", "KITCHEN"):
        assert client.post("/api/v1/qa/inspections", json={}, headers=role_headers[role]).status_code == 403

    # Decorator submit-qa nonexistent task MUST return 404 (no fallback mutation)
    qa_missing = client.post(
        "/api/v1/decorator/board/submit-qa",
        headers=role_headers["DECORATOR"],
        json={
            "task_id": "QA_TEST_NONEXISTENT_TASK_999",
            "cake_pic_url": "/images/cakes/vanilla_bean_fresh_cream.jpg",
            "box_pic_url": "/images/cakes/vanilla_bean_fresh_cream.jpg",
        },
    )
    assert qa_missing.status_code == 404


def test_public_client_vouchers_and_notifications_endpoints():
    v_res = client.get("/api/v1/client/vouchers/active")
    assert v_res.status_code == 200
    v_body = v_res.json()
    assert v_body["status"] == 1
    assert isinstance(v_body["data"], list)
    for row in v_body["data"]:
        assert row["status"] == "ACTIVE"
        assert "discountType" in row and "discountValue" in row

    n_res = client.get("/api/v1/client/notifications")
    assert n_res.status_code == 200
    n_body = n_res.json()
    assert n_body["status"] == 1
    assert isinstance(n_body["data"], list)
    for row in n_body["data"]:
        if row.get("user_id") is None:
            assert row.get("audience") == "ALL_PATRONS"


def test_sepay_webhook_requires_apikey_and_google_dev_token_rejected():
    payload = {"id": "QA_TEST_WH_1", "transferType": "in", "transferAmount": 1000, "content": "TEST"}
    for endpoint in ("/api/v1/webhook/sepay", "/api/v1/webhooks/sepay", "/"):
        if (settings.SEPAY_API_TOKEN or "").strip():
            assert client.post(endpoint, json=payload).status_code == 401, endpoint
            assert client.post(
                endpoint,
                json=payload,
                headers={"Authorization": "Apikey WRONG_TOKEN_QA"},
            ).status_code == 401, endpoint

    g_res = client.post(
        "/api/v1/client/auth/google",
        json={"id_token": "dev-mode-token", "email": "admin@customcake.vn", "full_name": "Attacker"},
    )
    assert g_res.status_code == 200
    assert g_res.json()["status"] == 0


def test_client_order_ignores_test_amount_and_prices_mixed_consolidated_accurately():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT cake_id, cake_name, base_price, daily_stock FROM cakes "
                "WHERE is_available = TRUE AND fulfillment_type = 'READY_TO_EAT' AND daily_stock >= 2 LIMIT 1;"
            )
            rte = cur.fetchone()
    assert rte is not None
    rte_id = str(rte["cake_id"])
    orig_stock = int(rte["daily_stock"])

    session_id = str(uuid.uuid4())
    blueprint_id = str(uuid.uuid4())
    created_ids: list[str] = []
    created_codes: list[str] = []

    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO ai_design_sessions (session_id, prompt_text, concept_img_url) VALUES (%s, %s, %s);",
                    (session_id, "QA_TEST_Matcha_Dream", "/images/cakes/vanilla_bean_fresh_cream.jpg"),
                )
                cur.execute(
                    "INSERT INTO design_blueprints (blueprint_id, session_id, diameter_cm, tiers, sponge_flavor, frosting_color) "
                    "VALUES (%s, %s, 20.0, 1, 'Vanille de Madagascar', 'Butter Cream');",
                    (blueprint_id, session_id),
                )

        # 1. Tampering test_amount=2000 must be ignored
        tamper_res = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "PICKUP",
                "delivery_address": "439 Phan Chau Trinh, Da Nang",
                "due_time": _future_due(12),
                "payment_method": "VIETQR",
                "test_amount": 2000.0,
                "recipient_name": "QA_TEST_Tamper",
                "recipient_phone": "0905111222",
                "send_email_updates": False,
                "items": [{"cake_id": rte_id, "cake_name": rte["cake_name"], "quantity": 1, "selected_size_cm": 16.0}],
            },
        )
        assert tamper_res.status_code == 200, tamper_res.text
        tamper_data = tamper_res.json()["data"]
        created_ids.append(tamper_data["order_id"])
        created_codes.append(tamper_data["order_code"])
        assert float(tamper_data["grand_total"]) == float(rte["base_price"])
        assert float(tamper_data["grand_total"]) > 2000.0

        # 2. MIXED_CONSOLIDATED: blueprint_id + bespoke item + catalog RTE item
        bp_calc = PricingCalculationService.calculate_custom_cake(
            diameter_cm=20.0, tiers=1, flavor="Vanille de Madagascar", frosting_color="Butter Cream", fulfillment_type="PICKUP"
        )
        rte_calc = PricingCalculationService.calculate_item_unit_price(
            size_cm=16.0, tiers=1, sponge_flavor="Vanille de Madagascar", frosting_color="", base_catalog_price=rte["base_price"]
        )
        expected_mixed_rev = float(bp_calc["cake_revenue"]) + float(rte_calc["unit_price"])

        mixed_res = client.post(
            "/api/v1/client/orders",
            json={
                "blueprint_id": blueprint_id,
                "fulfillment_type": "PICKUP",
                "delivery_address": "439 Phan Chau Trinh, Da Nang",
                "due_time": _future_due(13),
                "payment_method": "COD",
                "recipient_name": "QA_TEST_Mixed",
                "recipient_phone": "0905111333",
                "send_email_updates": False,
                "items": [
                    {"cake_id": "BESPOKE-QA", "cake_name": "QA_TEST_Bespoke_Matcha", "quantity": 1, "selected_size_cm": 20.0},
                    {"cake_id": rte_id, "cake_name": rte["cake_name"], "quantity": 1, "selected_size_cm": 16.0},
                ],
            },
        )
        assert mixed_res.status_code == 200, mixed_res.text
        mixed_data = mixed_res.json()["data"]
        created_ids.append(mixed_data["order_id"])
        created_codes.append(mixed_data["order_code"])
        assert mixed_data["order_flow_type"] == "MIXED_CONSOLIDATED"
        assert float(mixed_data["cake_revenue"]) == expected_mixed_rev
        assert float(mixed_data["grand_total"]) == expected_mixed_rev

        # Verify MailService Event 1 uses order_items.cake_name for bespoke row
        ctx = MailService.fetch_order_ticket_context(mixed_data["order_code"])
        assert ctx is not None
        item_names = [it["cake_name"] for it in ctx["items"]]
        assert "QA_TEST_Bespoke_Matcha" in item_names
    finally:
        _cleanup_orders(created_ids, created_codes)
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE cakes SET daily_stock = %s WHERE cake_id = %s;", (orig_stock, rte_id))
                cur.execute("DELETE FROM design_blueprints WHERE blueprint_id = %s::uuid;", (blueprint_id,))
                cur.execute("DELETE FROM ai_design_sessions WHERE session_id = %s::uuid;", (session_id,))


def test_sales_reject_by_id_restores_ready_to_eat_stock_once():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT cake_id, cake_name, daily_stock FROM cakes "
                "WHERE is_available = TRUE AND fulfillment_type = 'READY_TO_EAT' AND daily_stock >= 2 LIMIT 1;"
            )
            rte = cur.fetchone()
    assert rte is not None
    rte_id = str(rte["cake_id"])
    orig_stock = int(rte["daily_stock"])
    created_ids: list[str] = []
    created_codes: list[str] = []

    try:
        res = client.post(
            "/api/v1/client/orders",
            json={
                "fulfillment_type": "PICKUP",
                "delivery_address": "439 Phan Chau Trinh, Da Nang",
                "due_time": _future_due(14),
                "payment_method": "COD",
                "recipient_name": "QA_TEST_RejectStock",
                "recipient_phone": "0905111444",
                "send_email_updates": False,
                "items": [{"cake_id": rte_id, "cake_name": rte["cake_name"], "quantity": 1, "selected_size_cm": 16.0}],
            },
        )
        assert res.status_code == 200
        d = res.json()["data"]
        oid, ocode = d["order_id"], d["order_code"]
        created_ids.append(oid)
        created_codes.append(ocode)

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s;", (rte_id,))
                assert int(cur.fetchone()["daily_stock"]) == orig_stock - 1

        sales_hdrs = _make_headers("SALES")
        rej1 = client.post(f"/api/v1/sales/orders/{oid}/reject", headers=sales_hdrs, json={"reason": "QA_TEST reject"})
        assert rej1.status_code == 200
        assert rej1.json()["data"]["order_status"] == "CANCELLED"

        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s;", (rte_id,))
                assert int(cur.fetchone()["daily_stock"]) == orig_stock

        # Second reject call must be idempotent and NOT double-increment stock
        rej2 = client.post(f"/api/v1/sales/orders/{oid}/reject", headers=sales_hdrs, json={"reason": "QA_TEST duplicate"})
        assert rej2.status_code == 200
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT daily_stock FROM cakes WHERE cake_id = %s;", (rte_id,))
                assert int(cur.fetchone()["daily_stock"]) == orig_stock
    finally:
        _cleanup_orders(created_ids, created_codes)
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("UPDATE cakes SET daily_stock = %s WHERE cake_id = %s;", (orig_stock, rte_id))


def test_ssrf_allowlist_and_feasibility_matcha_alias_english():
    for blocked_url in (
        "http://169.254.169.254/latest/meta-data/",
        "https://evil.example.com/payload.png",
        "http://user:pass@localhost:9000/bucket/test.png",
    ):
        r = client.post("/api/v1/client/catalog/recommendations/by-image", json={"image_url": blocked_url, "limit": 4})
        assert r.status_code == 400, f"Expected SSRF 400 for {blocked_url}, got {r.status_code}: {r.text}"

    # Matcha 3 tiers + diameter_cm=24 alias (base_diameter_cm omitted)
    res_m3 = client.post(
        "/api/v1/feasibility/validate",
        json={"tiers": 3, "diameter_cm": 24.0, "sponge_flavor": "Kyoto Uji Matcha Organic"},
    )
    assert res_m3.status_code == 200
    d3 = res_m3.json()["data"]
    assert d3["is_feasible"] is False
    assert d3["status"] == "REJECTED"
    assert d3["specifications"]["base_diameter_cm"] == 24.0
    assert d3["specifications"]["sponge_density_class"] == "CLASS_C"
    assert any("delicate" in v.lower() for v in d3["violations"])

    # diameter_cm=16 alias should not silently default to 20.0
    res_d16 = client.post(
        "/api/v1/feasibility/validate",
        json={"tiers": 1, "diameter_cm": 16.0, "sponge_flavor": "Butter Cake"},
    )
    assert res_d16.status_code == 200
    assert res_d16.json()["data"]["specifications"]["base_diameter_cm"] == 16.0
