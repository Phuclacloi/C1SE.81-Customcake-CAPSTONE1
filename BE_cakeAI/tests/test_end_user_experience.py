from datetime import datetime, timezone, timedelta
import httpx

def test_end_user_experience():
    c = httpx.Client(base_url="http://localhost:8000/api/v1", timeout=10.0)

    # 1. End user browses menu
    menu = c.get("/client/catalog/cakes").json().get("data", [])
    ready_cakes = [k for k in menu if k.get("fulfillment_type") == "READY_TO_EAT"]
    assert len(ready_cakes) > 0, "No Ready-to-Eat cakes found"
    sample = ready_cakes[0]
    initial_stock = sample["daily_stock"]
    print(f"[End User] Browsed menu. Found '{sample['cake_name']}' with {initial_stock} units in showcase.")

    # 2. Place order for 1 unit
    target_due = (datetime.now(timezone.utc) + timedelta(days=2)).strftime("%Y-%m-%dT15:00:00Z")
    order_payload = {
        "fulfillment_type": "PICKUP",
        "due_time": target_due,
        "recipient_name": "Nguyen Van An",
        "recipient_phone": "0905123456",
        "recipient_email": "an.nguyen@example.com",
        "items": [{
            "cake_id": sample["cake_id"],
            "cake_name": sample["cake_name"],
            "quantity": 1,
            "selected_size_cm": 16.0
        }]
    }
    res = c.post("/client/orders", json=order_payload)
    assert res.status_code == 200, f"Order failed: {res.text}"
    order_data = res.json().get("data", {})
    order_code = order_data.get("order_code")
    print(f"[End User] Order placed successfully: {order_code}")

    # 3. Check updated showcase stock
    menu_after = c.get("/client/catalog/cakes").json().get("data", [])
    sample_after = next(k for k in menu_after if k["cake_id"] == sample["cake_id"])
    new_stock = sample_after["daily_stock"]
    print(f"[End User] Verified new showcase stock: {new_stock} (Decreased by exactly 1)")
    assert new_stock == initial_stock - 1, f"Expected {initial_stock - 1}, got {new_stock}"

    # 4. Sales Staff restocks via Quick Restock [+5]
    sales_restock = c.patch(
        f"/sales/catalog/cakes/{sample['cake_id']}/stock",
        json={"daily_stock": new_stock + 5, "reason": "Morning bake batch ready"}
    )
    assert sales_restock.status_code == 200
    restocked_qty = sales_restock.json()["data"]["daily_stock"]
    print(f"[Sales Staff] Restocked '{sample['cake_name']}' to {restocked_qty} units.")
    assert restocked_qty == new_stock + 5

    print("\n>>> End User & Sales Operations Simulation: 100% SUCCESS! <<<")

if __name__ == "__main__":
    test_end_user_experience()
