import pytest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import get_db
from app.services.pricing_service import PricingCalculationService

client = TestClient(app)
TEST_PHONE = "0774568699"


@pytest.fixture(autouse=True)
def cleanup_test_orders():
    """Ensure test orders are cleanly deleted before and after each test run."""
    def _do_clean():
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM order_items WHERE order_id IN (SELECT order_id FROM orders WHERE delivery_address_snapshot ILIKE %s);",
                    (f"%{TEST_PHONE}%",),
                )
                cur.execute(
                    "DELETE FROM payments WHERE order_id IN (SELECT order_id FROM orders WHERE delivery_address_snapshot ILIKE %s);",
                    (f"%{TEST_PHONE}%",),
                )
                cur.execute(
                    "DELETE FROM orders WHERE delivery_address_snapshot ILIKE %s;",
                    (f"%{TEST_PHONE}%",),
                )

    _do_clean()
    yield
    _do_clean()


def _get_future_due(days: int = 14) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def test_checkout_shipping_fee_under_2km():
    """Verify orders within 2.0 km get 0 VND shipping fee (free radius)."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
            "distance_km": 0.1,
            "due_time": _get_future_due(14),
            "payment_method": "VIETQR",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["shipping_fee"] == 0.0
    taxable = float(data["cake_revenue"]) - float(data["discount_amount"])
    expected_grand_total = taxable  # VAT-inclusive: subtotal already includes 10% VAT
    assert float(data["grand_total"]) == expected_grand_total


def test_checkout_shipping_fee_address_inferred_free():
    """Verify orders with address containing '439 Phan Chau Trinh' infer free shipping if distance_km omitted."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
            "due_time": _get_future_due(15),
            "payment_method": "COD",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["shipping_fee"] == 0.0


def test_checkout_shipping_fee_exact_2km_boundary():
    """Verify delivery at exactly 2.0 km is free (<= 2.0 km)."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "Hai Chau, Da Nang",
            "distance_km": 2.0,
            "due_time": _get_future_due(16),
            "payment_method": "VIETQR",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["data"]["shipping_fee"] == 0.0


def test_checkout_shipping_fee_just_over_2km():
    """Verify delivery at 2.1 km (> 2.0 km) incurs standard 15,000 VND fee."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "Hai Chau, Da Nang",
            "distance_km": 2.1,
            "due_time": _get_future_due(17),
            "payment_method": "VIETQR",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["shipping_fee"] == 15000.0
    taxable = float(data["cake_revenue"]) - float(data["discount_amount"])
    assert float(data["grand_total"]) == taxable + 15000.0  # VAT-inclusive: subtotal + shipping_fee


def test_checkout_shipping_fee_over_2km_standard():
    """Verify delivery > 2.0 km with subtotal < 500k incurs standard 15,000 VND fee."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "290 Hung Vuong, Hai Chau, Da Nang",
            "distance_km": 3.5,
            "due_time": _get_future_due(18),
            "payment_method": "VIETQR",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["shipping_fee"] == 15000.0
    taxable = float(data["cake_revenue"]) - float(data["discount_amount"])
    assert float(data["grand_total"]) == taxable + 15000.0  # VAT-inclusive: subtotal + shipping_fee


def test_checkout_shipping_fee_pickup_is_free():
    """Verify store pickup always incurs 0 VND shipping fee regardless of distance."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "PICKUP",
            "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
            "distance_km": 5.0,
            "due_time": _get_future_due(19),
            "payment_method": "VIETQR",
            "recipient_name": "Test Patron",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["data"]["shipping_fee"] == 0.0


def test_checkout_shipping_fee_over_10km_blocked():
    """Verify delivery > 10.0 km is rejected with HTTP 400 cold-chain limit detail."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "Hoa Vang, Da Nang",
            "distance_km": 12.5,
            "due_time": _get_future_due(20),
            "payment_method": "VIETQR",
            "recipient_name": "Far Away Guest",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 1,
                    "selected_size_cm": 16.0,
                }
            ],
        },
    )
    assert resp.status_code == 400, resp.text
    assert "10.0 km cold-chain limit" in resp.json()["detail"]


def test_checkout_shipping_fee_over_500k_subtotal():
    """Verify orders with subtotal >= 500,000 VND get 0 VND shipping fee even at 6.0 km."""
    resp = client.post(
        "/api/v1/client/orders",
        json={
            "fulfillment_type": "DELIVERY",
            "delivery_address": "Son Tra, Da Nang",
            "distance_km": 6.0,
            "due_time": _get_future_due(21),
            "payment_method": "VIETQR",
            "recipient_name": "VIP Guest",
            "recipient_phone": TEST_PHONE,
            "send_email_updates": False,
            "items": [
                {
                    "cake_name": "Artisanal Celebration Cake",
                    "quantity": 3,
                    "selected_size_cm": 24.0,
                }
            ],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert float(data["cake_revenue"]) >= 500000.0
    assert data["shipping_fee"] == 0.0


def test_pricing_service_calculate_shipping_fee_matrix():
    """Verify PricingCalculationService.calculate_shipping_fee deterministic behavior across all states."""
    # 1. Store pickup
    res = PricingCalculationService.calculate_shipping_fee("PICKUP", 8.0, Decimal("100000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("0")

    # 2. Within 2.0 km
    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 0.1, Decimal("150000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("0")

    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 2.0, Decimal("150000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("0")

    # 3. Delivery > 2.0 km and subtotal < 500k -> 15,000 VND standard fee
    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 2.1, Decimal("250000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("15000")

    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 8.5, Decimal("350000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("15000")

    # 4. Delivery > 2.0 km but subtotal >= 500k -> 0 VND
    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 8.5, Decimal("500000"))
    assert res["allowed"] is True
    assert res["shipping_fee"] == Decimal("0")

    # 5. Delivery > 10.0 km -> blocked
    res = PricingCalculationService.calculate_shipping_fee("DELIVERY", 10.1, Decimal("700000"))
    assert res["allowed"] is False
    assert "exceeds" in res["shipping_note"].lower()
