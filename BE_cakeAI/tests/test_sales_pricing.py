import uuid
import pytest
from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token
from app.core.database import get_db

client = TestClient(app)

sales_token = create_access_token({
    "user_id": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0",
    "email": "sales@customcake.vn",
    "role": "SALES"
})
sales_headers = {"Authorization": f"Bearer {sales_token}"}

customer_token = create_access_token({
    "user_id": "d4fdb95b-7349-4432-9113-aaec6665f72e",
    "email": "customer@customcake.vn",
    "role": "CUSTOMER"
})
customer_headers = {"Authorization": f"Bearer {customer_token}"}


def test_5part_dynamic_pricing_calculation():
    """
    Test US #8: Định giá động 5 thành phần tức thời:
    Giá đơn = Cốt bánh gốc + Phụ phí số tầng + Màu kem nghệ thuật + Tiền phụ kiện + Phí ship OSRM.
    """
    payload = {
        "diameter_cm": 18.0,
        "tiers": 2,
        "sponge_flavor": "Valrhona Chocolate 70%",
        "frosting_color": "Champagne Gold",
        "fulfillment_type": "DELIVERY",
        "distance_km": 5.2
    }

    resp = client.post("/api/v1/sales/pricing/calculate", json=payload, headers=sales_headers)
    assert resp.status_code == 200
    res = resp.json()
    assert res["status"] == 1
    data = res["data"]

    # Kiểm tra đủ 5 thành phần dòng tiền
    assert data["base_cake_price"] > 0
    assert data["tier_surcharge"] > 0          # 2 tầng phải có phụ phí kết cấu
    assert data["frosting_surcharge"] > 0      # Màu Champagne Gold có phụ phí
    assert data["shipping_fee"] > 0            # 5.2km > 3km nên phải có phí ship
    assert data["grand_total"] > data["base_cake_price"]
    assert len(data["line_items"]) >= 4        # Tối thiểu 4 dòng chi tiết


def test_osrm_distance_capping_10km():
    """
    Test US #8: Chặn trần giao hàng tối đa 10km bảo toàn cấu trúc bánh kem tươi.
    """
    # Trường hợp cự ly 14km (> 10km)
    resp = client.post("/api/v1/sales/pricing/calculate", json={
        "diameter_cm": 16.0,
        "tiers": 1,
        "distance_km": 14.0,
        "fulfillment_type": "DELIVERY"
    }, headers=sales_headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["is_deliverable"] is False
    assert "exceeds our maximum 10km" in data["delivery_warning"]


def test_workshop_capacity_check():
    """
    Test US #8: Kiểm tra công suất xưởng trong ngày (tối đa 15 bánh/ngày).
    """
    tomorrow = (date.today() + timedelta(days=2)).strftime("%Y-%m-%d")
    resp = client.get(f"/api/v1/sales/capacity-check?date={tomorrow}", headers=sales_headers)
    assert resp.status_code == 200
    res = resp.json()
    assert res["status"] == 1
    data = res["data"]
    assert data["max_capacity"] in (15, 20)
    assert data["available_slots"] >= 0
    assert data["is_available"] is True


def test_sales_order_approval_gate():
    """
    Test US #8: Cổng duyệt đơn (Order Approval Gate):
    Khách thanh toán xong (PAID_PENDING_APPROVAL), Sales vào xem bản vẽ bấm Approve:
    - Trạng thái chuyển sang APPROVED_FOR_PRODUCTION
    - Tự động sinh Production Task chuyển tới trạm Bếp nướng cốt (NV-BEP).
    """
    # 1. Tạo 1 đơn hàng chờ duyệt
    test_code = f"APPV-{uuid.uuid4().hex[:6].upper()}"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' LIMIT 1;")
            user_row = cur.fetchone()
            customer_user_id = user_row['user_id'] if isinstance(user_row, dict) else user_row[0]
            cur.execute("""
                INSERT INTO orders (
                    user_id, order_code, fulfillment_type, delivery_address_snapshot, due_time,
                    cake_revenue, shipping_fee, discount_amount, grand_total, order_status
                ) VALUES (
                    %s, %s, 'DELIVERY', '439 Phan Chau Trinh, Da Nang',
                    CURRENT_TIMESTAMP + INTERVAL '3 days', 520000, 25000, 0, 545000, 'PAID_PENDING_APPROVAL'
                ) RETURNING order_id;
            """, (customer_user_id, test_code))
            order_id = cur.fetchone()["order_id"]

    # 2. Khách hàng không được tự ý duyệt đơn của mình (403 Forbidden)
    cust_resp = client.post(f"/api/v1/sales/orders/{order_id}/approve", headers=customer_headers)
    assert cust_resp.status_code == 403

    # 3. Nhân viên Sales duyệt đơn hợp lệ (200 OK)
    sales_resp = client.post(f"/api/v1/sales/orders/{order_id}/approve", headers=sales_headers)
    assert sales_resp.status_code == 200
    res = sales_resp.json()
    assert res["status"] == 1
    assert res["data"]["order_status"] == "APPROVED_FOR_PRODUCTION"
    assert res["data"]["next_station"] == "KITCHEN"

    # 4. Kiểm tra Database xác nhận tính toàn vẹn:
    with get_db() as conn:
        with conn.cursor() as cur:
            # Kiểm tra trạng thái đơn hàng
            cur.execute("SELECT order_status, approved_by_id FROM orders WHERE order_id = %s;", (str(order_id),))
            order_row = cur.fetchone()
            assert order_row["order_status"] == "APPROVED_FOR_PRODUCTION"
            assert order_row["approved_by_id"] is not None

            # Kiểm tra Production Task đã được sinh cho Bếp chưa
            cur.execute("SELECT station_type, task_status FROM production_tasks WHERE order_id = %s;", (str(order_id),))
            task_row = cur.fetchone()
            assert task_row is not None
            assert task_row["station_type"] == "KITCHEN"
            assert task_row["task_status"] == "PENDING"

            # Cleanup test artifacts
            cur.execute("DELETE FROM production_tasks WHERE order_id = %s;", (str(order_id),))
            cur.execute("DELETE FROM orders WHERE order_id = %s;", (str(order_id),))


if __name__ == "__main__":
    pytest.main(["-v", __file__])
