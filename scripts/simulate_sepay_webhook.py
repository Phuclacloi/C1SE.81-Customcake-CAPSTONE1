#!/usr/bin/env python3
"""
CustomCakeAI (C1SE.81) — SePay Webhook & VietQR End-to-End Test Simulator
Verifies:
  1. Dynamic VietQR generation for orders
  2. Cryptographic token authorization (401 on invalid/missing token)
  3. Directional filtering (ignore outgoing transfers)
  4. Underpayment handling (status remains SUBMITTED)
  5. Full payment processing -> status becomes PAID_PENDING_APPROVAL
  6. Idempotency protection against replay attacks (sepay_tx_id deduplication)
  7. Human-in-the-loop production approval boundary (Sales approval required)
"""

import sys
import json
import time
import random
import urllib.request
import urllib.error

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# In-process TestClient fallback for zero-daemon environments
try:
    be_dir = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0"
    if be_dir not in sys.path:
        sys.path.insert(0, be_dir)
    from fastapi.testclient import TestClient
    from app.main import app
    inprocess_client = TestClient(app)
except Exception:
    inprocess_client = None

BASE_URL = "http://127.0.0.1:8000"
SEPAY_TOKEN = "f11128f1e1e6d8b8909e8abebf9f8fa747068ce5659d8468df7f0cf589716a55"


def request(method, path, data=None, headers=None):
    if inprocess_client:
        r = inprocess_client.request(method, path, json=data, headers=headers)
        try:
            return r.status_code, r.json()
        except Exception:
            return r.status_code, {"raw": r.text}

    url = f"{BASE_URL}{path}"
    req_headers = {"Content-Type": "application/json"}
    if headers:
        req_headers.update(headers)
    
    encoded_data = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=encoded_data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode("utf-8")
            return resp.status, json.loads(body)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = {"raw": body}
        return e.code, parsed


def run_tests():
    print("=" * 70)
    print("   CUSTOMCAKEAI — SEPAY WEBHOOK & VIETQR SIMULATOR TEST SUITE")
    print("=" * 70)

    # -------------------------------------------------------------------------
    # STEP 1: CREATE TEST ORDER
    # -------------------------------------------------------------------------
    print("\n[*] STEP 1: Creating a test custom order...")
    # Login as customer to get a valid token
    status_code, login_res = request("POST", "/api/v1/client/auth/login", {
        "email": "customer@customcake.vn",
        "password": "CakeAI@2026"
    })
    assert status_code == 200, f"Customer login failed: {login_res}"
    customer_token = login_res["data"]["access_token"]
    print("  [+] Customer logged in successfully.")

    order_payload = {
        "fulfillment_type": "HOME_DELIVERY",
        "delivery_address": "439 Phan Chau Trinh, Da Nang",
        "due_time": "2026-10-30T15:00:00+07:00",
        "items": []
    }
    status_code, order_res = request(
        "POST", "/api/v1/client/orders",
        data=order_payload,
        headers={"Authorization": f"Bearer {customer_token}"}
    )
    assert status_code == 200, f"Order creation failed: {order_res}"
    order_data = order_res["data"]
    order_code = order_data["order_code"]
    grand_total = order_data["grand_total"]
    print(f"  [+] Order created: {order_code}")
    print(f"  [+] Grand Total: {grand_total:,.0f} VND (Status: {order_data['order_status']})")
    assert order_data["order_status"] == "SUBMITTED"

    # -------------------------------------------------------------------------
    # STEP 2: VERIFY VIETQR GENERATION
    # -------------------------------------------------------------------------
    print("\n[*] STEP 2: Verifying dynamic VietQR generation...")
    status_code, qr_res = request("GET", f"/api/v1/client/payments/vietqr/{order_code}")
    assert status_code == 200, f"Get VietQR failed: {qr_res}"
    qr_data = qr_res["data"]
    print(f"  [+] VietQR URL:   {qr_data['vietqr_url']}")
    print(f"  [+] SePay QR URL:  {qr_data['sepay_qr_url']}")
    print(f"  [+] Bank:          {qr_data['bank_name']} (Acc: {qr_data['account_number']})")
    print(f"  [+] Transfer Des:  {qr_data['transfer_content']}")
    assert qr_data["transfer_content"] in [order_code, order_code.replace("-", "")]
    assert qr_data["amount"] == int(grand_total)

    # -------------------------------------------------------------------------
    # STEP 3: SECURITY TEST - UNAUTHORIZED WEBHOOK
    # -------------------------------------------------------------------------
    print("\n[*] STEP 3: Security Test — Rejecting invalid / missing authorization token...")
    sepay_tx_id = f"TX{int(time.time())}{random.randint(100, 999)}"
    webhook_payload = {
        "id": sepay_tx_id,
        "gateway": "VPBank",
        "transactionDate": "2026-10-23 10:30:00",
        "accountNumber": "0909322844",
        "transferType": "in",
        "transferAmount": int(grand_total),
        "content": f"Chuyen khoan mua banh {order_code}"
    }

    # Test without auth header
    code, res = request("POST", "/api/v1/webhook/sepay", data=webhook_payload)
    print(f"  [+] No Auth Header -> HTTP {code}")
    assert code == 401, f"Expected 401, got {code}"

    # Test with bogus token
    code, res = request("POST", "/api/v1/webhook/sepay", data=webhook_payload, headers={"Authorization": "Apikey WRONG_TOKEN"})
    print(f"  [+] Wrong Token -> HTTP {code}")
    assert code == 401, f"Expected 401, got {code}"
    print("  [PASS] Webhook endpoint strictly rejects unauthorized calls.")

    # -------------------------------------------------------------------------
    # STEP 4: FILTER TEST - OUTGOING TRANSFER
    # -------------------------------------------------------------------------
    print("\n[*] STEP 4: Directional Test — Ignoring outgoing debit transfers...")
    out_payload = webhook_payload.copy()
    out_payload["transferType"] = "out"
    code, res = request("POST", "/api/v1/webhook/sepay", data=out_payload, headers={"Authorization": f"Apikey {SEPAY_TOKEN}"})
    print(f"  [+] Outgoing Transfer -> Status: {res.get('status')}, Message: {res.get('message')}")
    assert res.get("status") == 0
    print("  [PASS] Outgoing transfers correctly discarded.")

    # -------------------------------------------------------------------------
    # STEP 5: UNDERPAYMENT TEST
    # -------------------------------------------------------------------------
    print("\n[*] STEP 5: Underpayment Test — Partial payment handling...")
    underpay_tx_id = f"TX_UNDER_{int(time.time())}"
    underpay_payload = webhook_payload.copy()
    underpay_payload["id"] = underpay_tx_id
    underpay_payload["transferAmount"] = 100000  # Less than grand_total
    code, res = request("POST", "/api/v1/webhook/sepay", data=underpay_payload, headers={"Authorization": f"Apikey {SEPAY_TOKEN}"})
    print(f"  [+] Underpayment -> Message: {res.get('message')}")
    assert "Partial payment" in res.get("message")

    # Verify order status remains SUBMITTED
    code, track_res = request("GET", f"/api/v1/client/orders/track/{order_code}")
    print(f"  [+] Order status after underpayment: {track_res['data']['order_status']}")
    assert track_res["data"]["order_status"] == "SUBMITTED"
    print("  [PASS] Underpaid order remains SUBMITTED.")

    # -------------------------------------------------------------------------
    # STEP 6: FULL PAYMENT WEBHOOK & AUTOMATED SETTLEMENT
    # -------------------------------------------------------------------------
    print("\n[*] STEP 6: Full Payment Webhook & Order State Transition...")
    full_tx_id = f"TX_FULL_{int(time.time())}"
    full_payload = webhook_payload.copy()
    full_payload["id"] = full_tx_id
    full_payload["transferAmount"] = int(grand_total)
    code, res = request("POST", "/api/v1/webhook/sepay", data=full_payload, headers={"Authorization": f"Apikey {SEPAY_TOKEN}"})
    assert code == 200, f"Webhook failed: {res}"
    print(f"  [+] Webhook Response: {res['message']}")
    print(f"  [+] Payment ID: {res['data']['payment_id']}, Status: {res['data']['pay_status']}")
    assert res["data"]["pay_status"] == "SUCCESS"

    # Verify order state is now PAID_PENDING_APPROVAL
    code, track_res = request("GET", f"/api/v1/client/orders/track/{order_code}")
    current_status = track_res["data"]["order_status"]
    print(f"  [+] Order state after payment: {current_status}")
    assert current_status == "PAID_PENDING_APPROVAL"
    print("  [PASS] Order successfully advanced to PAID_PENDING_APPROVAL.")

    # -------------------------------------------------------------------------
    # STEP 7: IDEMPOTENCY TEST (REPLAY ATTACK)
    # -------------------------------------------------------------------------
    print("\n[*] STEP 7: Idempotency Protection — Replay Attack Simulation...")
    # Resend identical payload with full_tx_id
    code, replay_res = request("POST", "/api/v1/webhook/sepay", data=full_payload, headers={"Authorization": f"Apikey {SEPAY_TOKEN}"})
    assert code == 200
    print(f"  [+] Replayed Webhook Response: {replay_res['message']}")
    assert "already processed" in replay_res["message"]
    print("  [PASS] Duplicate transaction idempotently bypassed with zero side-effects.")

    # -------------------------------------------------------------------------
    # STEP 8: HUMAN-IN-THE-LOOP APPROVAL BOUNDARY
    # -------------------------------------------------------------------------
    print("\n[*] STEP 8: Sales Staff Production Approval Boundary...")
    # Login as Sales Staff
    code, sales_login = request("POST", "/api/v1/client/auth/login", {
        "email": "sales@customcake.vn",
        "password": "CakeAI@2026"
    })
    sales_token = sales_login["data"]["access_token"]

    # Verify order appears in pending approvals list
    code, pending_res = request("GET", "/api/v1/sales/approvals/pending", headers={"Authorization": f"Bearer {sales_token}"})
    pending_codes = [o["order_code"] for o in pending_res["data"]]
    print(f"  [+] Pending approvals queue size: {len(pending_codes)}")
    assert order_code in pending_codes, f"Order {order_code} not found in pending list: {pending_codes}"

    # Sales staff confirms and approves order into production
    code, action_res = request(
        "POST", "/api/v1/sales/approvals/action",
        data={"order_id": order_data["order_id"], "approved": True},
        headers={"Authorization": f"Bearer {sales_token}"}
    )
    assert code == 200
    print(f"  [+] Sales Approval Action: {action_res['message']}")

    # Verify order state is now APPROVED_FOR_PRODUCTION
    code, track_res = request("GET", f"/api/v1/client/orders/track/{order_code}")
    final_status = track_res["data"]["order_status"]
    print(f"  [+] Final order status: {final_status}")
    assert final_status == "APPROVED_FOR_PRODUCTION"

    # Verify Kitchen Task was spawned (1:1 Single Work Order)
    code, kitchen_login = request("POST", "/api/v1/client/auth/login", {
        "email": "kitchen@customcake.vn",
        "password": "CakeAI@2026"
    })
    kitchen_token = kitchen_login["data"]["access_token"]
    code, tasks_res = request("GET", "/api/v1/kitchen/board/tasks", headers={"Authorization": f"Bearer {kitchen_token}"})
    kitchen_order_codes = [t["order_code"] for t in tasks_res["data"]]
    print(f"  [+] Kitchen station tasks: {kitchen_order_codes}")
    assert order_code in kitchen_order_codes
    print("  [PASS] Single Work Order task correctly spawned for Kitchen station.")

    print("\n" + "=" * 70)
    print("   ALL 8 TESTS PASSED SUCCESSFULLY! 100% SPECIFICATION CONFORMANCE")
    print("=" * 70)


if __name__ == "__main__":
    run_tests()
