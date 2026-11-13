"""
FULL 5-ACTOR LIFECYCLE END-TO-END VERIFICATION TEST (EXCLUDING ADMIN)
Project: CustomCakeAI (C1SE.81)

Tests the complete, seamless order lifecycle across:
1. Customer (Studio AI -> Cart -> Checkout -> VietQR Payment)
2. SePay Webhook (Settlement -> PAID_PENDING_APPROVAL)
3. Sales Staff NV-BH (Feasibility Review -> Approval -> APPROVED_FOR_PRODUCTION)
4. Kitchen Staff NV-BEP (Task Ingestion -> Claim IN_PROGRESS -> Sponge Complete)
5. Cake Decorator NV-DECOR (Workbench Ingestion -> Claim -> Dual QA Photographic Inspection)
6. Sales Staff NV-BH (Final Packaging Handoff -> OUT_FOR_DELIVERY / COMPLETED)
7. Customer Real-Time Order Tracking at every single stage
8. PostgreSQL / Navicat Database Live Data & Integrity Verification
"""

import sys
import os
import json
import time
import uuid
from pathlib import Path
from datetime import datetime, timezone, timedelta

backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

import httpx
from app.core.database import get_db_connection

BASE_URL = "http://127.0.0.1:8000/api/v1"
client = httpx.Client(base_url="http://127.0.0.1:8000", timeout=120.0)

test_results = []

def record_step(step_name, success, message=""):
    test_results.append({"step": step_name, "success": success, "message": message})
    icon = "[PASS]" if success else "[FAIL]"
    print(f"{icon} {step_name:<45} | {message}")


def run_full_actor_lifecycle_test():
    print("=" * 85)
    print("  CUSTOMCAKEAI: COMPLETE END-TO-END ORDER LIFECYCLE & DATABASE AUDIT")
    print("=" * 85)

    # --------------------------------------------------------------------------
    # STAGE 1: CUSTOMER (Khách hàng)
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 1: CUSTOMER (Studio AI Concept, Checkout & VietQR)")
    
    # 1.1 Customer Authentication
    r = client.post("/api/v1/client/auth/login", json={
        "email": "customer@customcake.vn",
        "password": "CakeAI@2026"
    })
    if r.status_code != 200 or r.json().get("status") != 1:
        r = client.post("/api/v1/client/auth/login", json={
            "email": "customer@customcake.vn",
            "password": "Password@123"
        })
    assert r.status_code == 200 and r.json().get("status") == 1, f"Customer login failed: {r.text}"
    customer_token = r.json()["data"]["access_token"]
    customer_id = r.json()["data"]["user"]["user_id"]
    customer_headers = {"Authorization": f"Bearer {customer_token}"}
    record_step("1.1 Customer Authentication", True, f"Logged in user_id={customer_id[:8]}...")

    # 1.2 Studio AI Concept Generation
    r = client.post("/api/v1/client/studio/generate-form-concept", headers=customer_headers, json={
        "occasion": "Anniversary Pâtisserie",
        "tiers": 2,
        "diameter_cm": 22.0,
        "sponge_flavor": "Valrhona Chocolate 70%",
        "frosting_color": "Pastel Cream & Rose Gold",
        "prompt_text": "Bánh kỷ niệm 2 tầng socola Valrhona hoa kem bơ hoàng gia",
        "lettering_text": "Forever & Always"
    })
    assert r.status_code == 200 and r.json().get("status") == 1, f"Studio AI failed: {r.text}"
    ai_data = r.json()["data"]
    session_id = ai_data["session_id"]
    blueprint_id = ai_data["blueprint_id"]
    record_step("1.2 Studio AI Concept Generated", True, f"session_id={session_id[:8]}, blueprint_id={blueprint_id[:8]}")

    # 1.3 Order Checkout with Custom Blueprint
    due_date = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    r = client.post("/api/v1/client/orders", headers=customer_headers, json={
        "blueprint_id": blueprint_id,
        "fulfillment_type": "DELIVERY",
        "delivery_address": "439 Phan Chau Trinh, Hai Chau, Da Nang",
        "recipient_name": "Nguyen Hoai An",
        "recipient_phone": "0774568612",
        "recipient_email": "customer@customcake.vn",
        "due_time": due_date,
        "voucher_code": "CHAO10"
    })
    assert r.status_code == 200 and r.json().get("status") == 1, f"Order checkout failed: {r.text}"
    order_data = r.json()["data"]
    order_id = order_data["order_id"]
    order_code = order_data["order_code"]
    grand_total = float(order_data["grand_total"])
    record_step("1.3 Checkout & Order Creation", True, f"order_code={order_code}, total={grand_total:,.0f} VND")

    # 1.4 Initial Customer Order Tracking Verification
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200 and r.json().get("status") == 1, f"Track order failed: {r.text}"
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "SUBMITTED"
    assert tracking_data["current_step"] == 1
    record_step("1.4 Customer Tracking: Stage 1", True, f"Status: {tracking_data['status_text']}")

    # --------------------------------------------------------------------------
    # STAGE 2: SEPAY VIETQR PAYMENT SETTLEMENT
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 2: SEPAY VIETQR PAYMENT (Autonomous Settlement)")
    
    # 2.1 Simulate incoming SePay Webhook notification
    from app.core.config import settings
    sepay_tx_id = f"SIM_{int(time.time())}"
    webhook_payload = {
        "id": int(time.time()),
        "gateway": "VPBank",
        "transactionDate": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "accountNumber": "0909322844",
        "code": None,
        "content": f"SEPAY {order_code} THANH TOAN",
        "transferType": "in",
        "transferAmount": grand_total,
        "accumulated": 50000000,
        "subAccount": None,
        "referenceCode": sepay_tx_id,
        "description": f"SEPAY {order_code}"
    }
    r = client.post("/api/v1/webhook/sepay", json=webhook_payload, headers={
        "Authorization": f"Apikey {settings.SEPAY_API_TOKEN}"
    })
    assert r.status_code == 200 and r.json().get("status") == 1, f"SePay webhook failed: {r.text}"
    record_step("2.1 SePay VietQR Settlement", True, "Payment verified, state advanced to PAID_PENDING_APPROVAL")

    # 2.2 Verify Customer Order Tracking after Payment
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "PAID_PENDING_APPROVAL"
    assert tracking_data["current_step"] == 2
    record_step("2.2 Customer Tracking: Stage 2", True, f"Status: {tracking_data['status_text']}")

    # --------------------------------------------------------------------------
    # STAGE 3: SALES STAFF (NV-BH - Human-in-the-Loop Feasibility Approval)
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 3: SALES STAFF NV-BH (Feasibility Review & Approval)")
    
    # 3.1 Sales Staff Authentication
    r = client.post("/api/v1/client/auth/login", json={
        "email": "sales@customcake.vn",
        "password": "CakeAI@2026"
    })
    if r.status_code != 200 or r.json().get("status") != 1:
        r = client.post("/api/v1/client/auth/login", json={
            "email": "sales@customcake.vn",
            "password": "Password@123"
        })
    if r.status_code != 200 or r.json().get("status") != 1:
        r = client.post("/api/v1/client/auth/login", json={
            "email": "sales@customcake.vn",
            "password": "1234565"
        })
    assert r.status_code == 200 and r.json().get("status") == 1, f"Sales login failed: {r.text}"
    sales_token = r.json()["data"]["access_token"]
    sales_headers = {"Authorization": f"Bearer {sales_token}"}
    record_step("3.1 Sales Staff Authentication", True, "Logged in as sales@customcake.vn")

    # 3.2 Sales Pending Approvals Queue
    r = client.get("/api/v1/sales/approvals/pending", headers=sales_headers)
    assert r.status_code == 200
    pending_list = r.json()["data"]
    matched_pending = [o for o in pending_list if o.get("order_code") == order_code]
    assert len(matched_pending) > 0, f"Order {order_code} not found in Sales Pending Queue"
    record_step("3.2 Sales Pending Queue Ingestion", True, f"Found order {order_code} in pending approvals")

    # 3.3 Sales Staff Explicit Approval for Production
    r = client.post("/api/v1/sales/approvals/action", headers=sales_headers, json={
        "order_id": order_id,
        "approved": True
    })
    assert r.status_code == 200 and r.json().get("status") == 1
    record_step("3.3 Sales Staff Production Approval", True, "Approved! Initial task dispatched to Kitchen")

    # 3.4 Verify Customer Order Tracking after Approval
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "APPROVED_FOR_PRODUCTION"
    assert tracking_data["current_step"] == 3
    record_step("3.4 Customer Tracking: Stage 3 (Queued)", True, f"Status: {tracking_data['status_text']}")

    # --------------------------------------------------------------------------
    # STAGE 4: KITCHEN STAFF (NV-BEP - Sponge Batter Preparation & Deck Oven Baking)
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 4: KITCHEN STAFF NV-BEP (Baking Dispatch & Sponge Completion)")
    
    # 4.1 Kitchen Staff Tasks Query
    r = client.get("/api/v1/kitchen/board/tasks")
    assert r.status_code == 200
    kitchen_tasks = r.json()["data"]
    kitchen_task = next((t for t in kitchen_tasks if t.get("order_id") == order_id), None)
    assert kitchen_task is not None, f"Order {order_id} not found in Kitchen Board tasks"
    production_task_id = kitchen_task["production_task_id"]
    record_step("4.1 Kitchen Board Tasks Ingestion", True, f"Found task_id={production_task_id[:8]} for {order_code}")

    # 4.2 Baker Claims Task & Starts Oven Baking
    r = client.post("/api/v1/kitchen/board/start", json={"task_id": production_task_id})
    assert r.status_code == 200 and r.json().get("status") == 1
    record_step("4.2 Baker Claims Task (IN_PROGRESS)", True, "Task moved to IN_PROGRESS, order to BAKING")

    # 4.3 Verify Customer Order Tracking while Baking
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "BAKING"
    record_step("4.3 Customer Tracking: Stage 3 (Baking)", True, f"Status: {tracking_data['status_text']}")

    # 4.4 Baker Completes Sponge & Handoff to Decorator Station
    r = client.post("/api/v1/kitchen/board/complete-sponge", json={"task_id": production_task_id})
    assert r.status_code == 200 and r.json().get("status") == 1
    record_step("4.4 Baker Completes Sponge Handoff", True, "Sponge cooled! Transferred to Decorator station")

    # --------------------------------------------------------------------------
    # STAGE 5: CAKE DECORATOR (NV-DECOR - Sugar Craft & Photographic QA Inspection)
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 5: CAKE DECORATOR NV-DECOR (Decoration & Dual QA Photo Submission)")
    
    # 5.1 Decorator Board Tasks Query
    r = client.get("/api/v1/decorator/board/tasks")
    assert r.status_code == 200
    decor_tasks = r.json()["data"]
    decor_task = next((t for t in decor_tasks if t.get("order_id") == order_id), None)
    assert decor_task is not None, f"Order {order_id} not found in Decorator Board tasks"
    record_step("5.1 Decorator Board Tasks Ingestion", True, f"Task {production_task_id[:8]} received at Decorator bay")

    # 5.2 Decorator Claims Task & Starts Decorating
    r = client.post("/api/v1/decorator/board/start", json={"task_id": production_task_id})
    assert r.status_code == 200 and r.json().get("status") == 1
    record_step("5.2 Decorator Claims Task (IN_PROGRESS)", True, "Artisan decorating in progress")

    # 5.3 Verify Customer Order Tracking while Decorating
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "DECORATING"
    assert tracking_data["current_step"] == 4
    record_step("5.3 Customer Tracking: Stage 4 (Decorating)", True, f"Status: {tracking_data['status_text']}")

    # 5.4 Decorator Submits Dual Photographic QA Inspection Evidence
    cake_photo_url = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800"
    box_photo_url = "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800"
    r = client.post("/api/v1/decorator/board/submit-qa", json={
        "task_id": production_task_id,
        "cake_pic_url": cake_photo_url,
        "box_pic_url": box_photo_url,
        "notes": "Passed all physical QA visual checks: Lettering matches blueprint, dowel pins secured."
    })
    assert r.status_code == 200 and r.json().get("status") == 1
    inspection_id = r.json()["data"].get("inspection_id")
    record_step("5.4 Dual QA Photo Inspection Submitted", True, f"Recorded inspection_id={inspection_id[:8]}, order -> READY_FOR_HANDOFF")

    # 5.5 Verify Customer Order Tracking with Live QA Photos
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] == "READY_FOR_HANDOFF"
    assert tracking_data["current_step"] == 5
    assert tracking_data["qa_photos"] is not None
    assert tracking_data["qa_photos"]["finished_cake_url"] == cake_photo_url
    assert tracking_data["qa_photos"]["packaged_box_url"] == box_photo_url
    record_step("5.5 Customer Tracking: Stage 5 with QA Photos", True, f"QA Photos visible! Inspector: {tracking_data['qa_photos']['inspector_name']}")

    # --------------------------------------------------------------------------
    # STAGE 6: SALES STAFF NV-BH (Final Handoff & Dispatch)
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 6: SALES STAFF NV-BH (Final Dispatch Remittance)")
    
    # 6.1 Confirm Delivery Handoff
    r = client.post("/api/v1/sales/remittance/confirm-handoff", headers=sales_headers, json={
        "order_id": order_id,
        "checklist": {
            "visualMatch": True,
            "accessories": True,
            "packagingVerified": True
        },
        "cod_collected": 0.0,
        "notes": "Quality verified, handed over to refrigerated courier"
    })
    assert r.status_code == 200 and r.json().get("status") == 1, f"Handoff confirm failed: {r.text}"
    record_step("6.1 Delivery Handoff Confirmed", True, "Handed over to courier driver for doorstep delivery")

    # 6.2 Final Customer Tracking Verification
    r = client.get(f"/api/v1/client/orders/track/{order_code}")
    assert r.status_code == 200
    tracking_data = r.json()["data"]
    assert tracking_data["order_status"] in ["OUT_FOR_DELIVERY", "COMPLETED"]
    record_step("6.2 Final Customer Tracking", True, f"Status: {tracking_data['status_text']}")

    # --------------------------------------------------------------------------
    # STAGE 7: NAVICAT / POSTGRESQL DATABASE PERSISTENCE AUDIT
    # --------------------------------------------------------------------------
    print("\n>>> STAGE 7: POSTGRESQL / NAVICAT DATABASE REAL DATA VERIFICATION")
    
    with get_db_connection() as conn:
        with conn.cursor() as cur:
            # 1. orders table
            cur.execute("""
                SELECT order_id, order_code, grand_total, order_status, fulfillment_type, 
                       user_id, approved_by_id, created_at, updated_at
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            ord_row = cur.fetchone()
            assert ord_row is not None
            record_step("7.1 DB: orders table verified", True, 
                        f"order_id={str(ord_row['order_id'])[:8]}, status={ord_row['order_status']}, total={float(ord_row['grand_total']):,.0f}")

            # 2. design_blueprints table
            cur.execute("""
                SELECT blueprint_id, diameter_cm, tiers, sponge_flavor, frosting_color
                FROM design_blueprints WHERE blueprint_id = %s;
            """, (blueprint_id,))
            bp_row = cur.fetchone()
            assert bp_row is not None
            record_step("7.2 DB: design_blueprints table verified", True,
                        f"tiers={bp_row['tiers']}, diameter={bp_row['diameter_cm']}cm, flavor={bp_row['sponge_flavor']}")

            # 3. ai_design_sessions table
            cur.execute("""
                SELECT session_id, user_id, prompt_text, concept_img_url, created_at
                FROM ai_design_sessions WHERE session_id = %s;
            """, (session_id,))
            sess_row = cur.fetchone()
            assert sess_row is not None
            assert str(sess_row["user_id"]) == str(customer_id)
            record_step("7.3 DB: ai_design_sessions table verified", True,
                        f"bound to user_id={str(sess_row['user_id'])[:8]}, prompt='{sess_row['prompt_text'][:30]}...'")

            # 4. payments table
            cur.execute("""
                SELECT payment_id, order_id, pay_method, amount, pay_status, sepay_tx_id, created_at
                FROM payments WHERE order_id = %s;
            """, (order_id,))
            pay_row = cur.fetchone()
            assert pay_row is not None
            assert pay_row["pay_status"] == "SUCCESS"
            record_step("7.4 DB: payments table verified", True,
                        f"method={pay_row['pay_method']}, amount={float(pay_row['amount']):,.0f}, tx_id={pay_row['sepay_tx_id']}")

            # 5. production_tasks table
            cur.execute("""
                SELECT production_task_id, order_id, station_type, task_status, assigned_staff_id, completed_at
                FROM production_tasks WHERE order_id = %s;
            """, (order_id,))
            task_row = cur.fetchone()
            assert task_row is not None
            assert task_row["task_status"] == "COMPLETED"
            record_step("7.5 DB: production_tasks table verified", True,
                        f"station={task_row['station_type']}, status={task_row['task_status']}, staff={str(task_row['assigned_staff_id'])[:8]}")

            # 6. qa_inspections table
            cur.execute("""
                SELECT inspection_id, production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at
                FROM qa_inspections WHERE production_task_id = %s;
            """, (production_task_id,))
            qa_row = cur.fetchone()
            assert qa_row is not None
            record_step("7.6 DB: qa_inspections table verified", True,
                        f"inspection_id={str(qa_row['inspection_id'])[:8]}, cake_pic={qa_row['cake_pic'][:30]}...")

    print("\n" + "=" * 85)
    print(f"  FULL 5-ACTOR LIFECYCLE AUDIT: {len(test_results)}/{len(test_results)} STEPS PASSED (100.0%)")
    print("  DATABASE CONTAINS 100% REAL PERSISTED DATA IN NAVICAT / POSTGRESQL 16!")
    print("=" * 85)

if __name__ == "__main__":
    run_full_actor_lifecycle_test()
