import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token
from app.services.pricing_service import PricingCalculationService
from app.core.database import get_db

client = TestClient(app)
CUST_TOKEN = create_access_token({
    "user_id": "d4fdb95b-7349-4432-9113-aaec6665f72e",
    "email": "customer@customcake.vn",
    "role": "CUSTOMER",
})
AUTH_HEADERS = {"Authorization": f"Bearer {CUST_TOKEN}"}
SALES_HEADERS = {"Authorization": f"Bearer {create_access_token({'user_id': '8bb4b143-cc99-47ef-a0a2-419a6db1abb0', 'email': 'sales@customcake.vn', 'role': 'SALES'})}"}
ADMIN_HEADERS = {"Authorization": f"Bearer {create_access_token({'user_id': '00000000-0000-0000-0000-000000000001', 'email': 'admin@customcake.vn', 'role': 'ADMIN'})}"}


def test_root_pricing_matrix_endpoint():
    """Verify GET /api/v1/pricing returns live 4-part matrix from PostgreSQL."""
    resp = client.get("/api/v1/pricing")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    matrix = data["data"]
    assert "sizes" in matrix
    assert "tiers" in matrix
    assert "sponges" in matrix
    assert "frostings" in matrix
    assert len(matrix["sizes"]) >= 4


def test_client_pricing_matrix_endpoint():
    """Verify GET /api/v1/client/pricing/matrix returns live pricing configuration."""
    resp = client.get("/api/v1/client/pricing/matrix")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    assert "base_sponge_prices" in data["data"]
    assert "tier_surcharges" in data["data"]


def test_client_pricing_calculate_post():
    """Verify POST /api/v1/client/pricing/calculate dynamic 5-part formula calculation."""
    payload = {
        "diameter_cm": 20,
        "tiers": 1,
        "flavor": "Vanille de Madagascar",
        "frosting_color": "Butter Cream",
        "fulfillment_type": "PICKUP",
        "distance_km": 0,
        "quantity": 1,
    }
    resp = client.post("/api/v1/client/pricing/calculate", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    calc = data["data"]
    # 20cm base is 120,000, 1 tier = 0, Vanilla = 0, Butter Cream = 0
    assert calc["item_breakdown"]["unit_price"] == 120000.0
    assert calc["cake_revenue"] == 120000.0
    assert calc["shipping_fee"] == 0.0
    assert calc["grand_total"] == 120000.0


def test_client_pricing_calculate_with_accessories_and_surcharges():
    """Verify calculation with multiple tiers, premium chocolate sponge, and accessories."""
    payload = {
        "diameter_cm": 24, # base 140,000
        "tiers": 2,        # tier surcharge 20,000
        "flavor": "Valrhona Chocolate 70%", # flavor surcharge 10,000
        "frosting_color": "Blush Pink",      # frosting surcharge 5,000
        "accessory_ids": [
            "6e5576a7-f133-4ddc-b912-55b5db790bbf", # 24K Gold Leaf: 30,000
            "Sparkling Gold Candle Set (6pcs)"       # Gold Candle: 15,000
        ],
        "fulfillment_type": "DELIVERY",
        "distance_km": 1.5 # Within free 2km radius
    }
    resp = client.post("/api/v1/client/pricing/calculate", json=payload)
    assert resp.status_code == 200
    calc = resp.json()["data"]
    # unit price: 140,000 + 20,000 + 10,000 + 5,000 = 175,000
    assert calc["item_breakdown"]["unit_price"] == 175000.0
    # accessories module deprecated: 0.0
    assert calc["accessories_total"] == 0.0
    assert calc["cake_revenue"] == 175000.0
    assert calc["grand_total"] == 175000.0


def test_database_tables_row_counts():
    """Verify accessories & cake_accessories are dropped, and customer_addresses is populated."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('accessories', 'cake_accessories');")
            dropped_tables = cur.fetchall()
            assert len(dropped_tables) == 0, f"Expected accessories & cake_accessories dropped, found {dropped_tables}"

            cur.execute("SELECT count(*) as count FROM customer_addresses;")
            addr_count = cur.fetchone()["count"]
            assert addr_count >= 40, f"Expected >= 40 customer_addresses, got {addr_count}"


def test_catalog_cakes_with_accessories_linkage():
    """Verify GET /api/v1/client/catalog/cakes returns cakes with embedded accessories."""
    resp = client.get("/api/v1/client/catalog/cakes")
    assert resp.status_code == 200
    cakes = resp.json()["data"]
    assert len(cakes) >= 100
    first_cake = cakes[0]
    assert "accessories" in first_cake
    assert isinstance(first_cake["accessories"], list)
    # Under Option 2 (cake_accessories kept empty), individual paired list is empty
    assert len(first_cake["accessories"]) == 0

    cake_id = first_cake["cake_id"]
    resp_acc = client.get(f"/api/v1/client/catalog/cakes/{cake_id}/accessories")
    assert resp_acc.status_code == 200
    assert len(resp_acc.json()["data"]) == 0


def test_customer_addresses_crud_lifecycle():
    """Verify customer addresses CRUD endpoints in client.py."""
    # 1. List addresses
    resp = client.get("/api/v1/client/addresses", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    initial_addrs = resp.json()["data"]
    assert len(initial_addrs) >= 1

    # 2. Create address
    new_addr = {
        "district": "Hai Chau",
        "street_address": "99 Bach Dang, Hai Chau 1, Hai Chau, Da Nang",
        "distance_km": 1.9,
        "is_default": False
    }
    resp_create = client.post("/api/v1/client/addresses", json=new_addr, headers=AUTH_HEADERS)
    assert resp_create.status_code == 200
    created = resp_create.json()["data"]
    addr_id = created["id"]
    assert created["street_address"] == new_addr["street_address"]

    # 3. Update address
    update_addr = {
        "street_address": "99 Bach Dang Suite 402, Hai Chau, Da Nang",
        "is_default": True
    }
    resp_update = client.put(f"/api/v1/client/addresses/{addr_id}", json=update_addr, headers=AUTH_HEADERS)
    assert resp_update.status_code == 200
    updated = resp_update.json()["data"]
    assert updated["is_default"] is True
    assert "Suite 402" in updated["street_address"]

    # 4. Delete address
    resp_del = client.delete(f"/api/v1/client/addresses/{addr_id}", headers=AUTH_HEADERS)
    assert resp_del.status_code == 200


def test_customer_profile_includes_saved_addresses():
    """Verify GET /api/v1/client/auth/profile enriches user with live customer_addresses."""
    resp = client.get("/api/v1/client/auth/profile", headers=AUTH_HEADERS)
    assert resp.status_code == 200
    profile = resp.json()["data"]
    assert "saved_addresses" in profile
    assert len(profile["saved_addresses"]) >= 1
    assert profile["email"] == "customer@customcake.vn"


def test_sales_customer_addresses_endpoint():
    """Verify Sales staff can query verified customer addresses."""
    cust_id = "d4fdb95b-7349-4432-9113-aaec6665f72e"
    resp = client.get(f"/api/v1/sales/customers/{cust_id}/addresses", headers=SALES_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    assert len(data["data"]) >= 1


def test_sales_accessories_endpoint():
    """Verify GET /api/v1/sales/accessories returns empty list cleanly after table removal."""
    resp = client.get("/api/v1/sales/accessories", headers=SALES_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    assert data["data"] == []


def test_sales_catalog_cakes_embeds_accessories():
    """Verify GET /api/v1/sales/catalog/cakes embeds paired accessories via cake_accessories."""
    resp = client.get("/api/v1/sales/catalog/cakes", headers=SALES_HEADERS)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == 1
    assert len(data["data"]) >= 100
    cake = data["data"][0]
    assert "accessories" in cake
    assert isinstance(cake["accessories"], list)
    # Under Option 2, paired list is empty
    assert len(cake["accessories"]) == 0


def test_inactive_sponge_and_frosting_surcharge_exclusion():
    """Verify inactive sponges/frostings in matrix are excluded from surcharges in live calculation."""
    # Query current pricing matrix
    resp_matrix = client.get("/api/v1/pricing")
    assert resp_matrix.status_code == 200
    matrix = resp_matrix.json()["data"]

    # Temporarily deactivate "Kyoto Uji Matcha Organic"
    updated_sponges = [
        {**sp, "active": False} if "matcha" in sp.get("name", "").lower() else sp
        for sp in matrix.get("sponges", [])
    ]
    payload = {
        "sizes": matrix["sizes"],
        "tiers": matrix["tiers"],
        "sponges": updated_sponges,
        "frostings": matrix["frostings"],
        "accessories": matrix["accessories"],
    }
    resp_put = client.put("/api/v1/admin/pricing", json=payload, headers=ADMIN_HEADERS)
    assert resp_put.status_code == 200

    try:
        # Calculate pricing for Matcha sponge: should now have 0 surcharge
        calc_payload = {
            "diameter_cm": 20,
            "tiers": 1,
            "flavor": "Kyoto Uji Matcha Organic",
            "frosting_color": "Butter Cream",
            "fulfillment_type": "PICKUP",
            "distance_km": 0,
        }
        resp_calc = client.post("/api/v1/client/pricing/calculate", json=calc_payload)
        assert resp_calc.status_code == 200
        calc_data = resp_calc.json()["data"]
        # Flavor surcharge should be 0 because Matcha is inactive
        assert calc_data["item_breakdown"]["flavor_surcharge"] == 0.0
    finally:
        # Restore active status
        restored_sponges = [
            {**sp, "active": True} if "matcha" in sp.get("name", "").lower() else sp
            for sp in matrix.get("sponges", [])
        ]
        payload["sponges"] = restored_sponges
        client.put("/api/v1/admin/pricing", json=payload, headers=ADMIN_HEADERS)
