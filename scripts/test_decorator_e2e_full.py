import sys
import json
import urllib.request
import urllib.error

sys.stdout.reconfigure(encoding="utf-8")

BASE_API = "http://127.0.0.1:8000/api/v1"

def is_ok(resp_dict):
    return resp_dict.get("status") == 1 or resp_dict.get("success") is True

def test_decorator_e2e():
    print("======================================================================")
    print("      CUSTOMCAKEAI - DECORATOR E2E INTEGRATION & QA VERIFICATION      ")
    print("======================================================================")

    # 1. Test GET /decorator/board/tasks
    print("\n[Step 1] GET /decorator/board/tasks")
    req = urllib.request.Request(f"{BASE_API}/decorator/board/tasks")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200, f"Expected 200, got {resp.status}"
        body = json.loads(resp.read().decode())
        assert is_ok(body), f"API Error: {body}"
        tasks = body["data"]
        print(f"  -> SUCCESS! Found {len(tasks)} tasks in DB.")
        for idx, t in enumerate(tasks):
            print(f"     [{idx+1}] Task ID: {t['production_task_id']} | Status: {t['task_status']} | Order: {t['order_code']} | Lettering: '{t.get('lettering_text')}'")

    if not tasks:
        print("  -> No existing tasks found.")
        return

    test_task = tasks[0]
    task_id = test_task["production_task_id"]
    order_code = test_task["order_code"]

    # 2. Test GET /decorator/cake/{identifier} with task_id
    print(f"\n[Step 2] GET /decorator/cake/{task_id}")
    req = urllib.request.Request(f"{BASE_API}/decorator/cake/{task_id}")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        body = json.loads(resp.read().decode())
        assert is_ok(body), f"API Error: {body}"
        cake = body["data"]
        print(f"  -> SUCCESS! Detail resolved by task_id.")
        print(f"     Cake: {cake['cake_name']}")
        print(f"     Customer: {cake['customer_name']} ({cake['customer_phone']})")
        print(f"     Lettering: '{cake['lettering_text']}'")
        print(f"     Diameter: {cake['diameter_cm']}cm | Tiers: {cake['tiers']}")

    # 3. Test GET /decorator/cake/{identifier} with order_code
    print(f"\n[Step 3] GET /decorator/cake/{order_code}")
    req = urllib.request.Request(f"{BASE_API}/decorator/cake/{order_code}")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        body = json.loads(resp.read().decode())
        assert is_ok(body), f"API Error: {body}"
        print(f"  -> SUCCESS! Detail resolved flexibly by order_code.")

    # 4. Test POST /decorator/board/start
    print(f"\n[Step 4] POST /decorator/board/start (Task ID: {task_id})")
    start_payload = json.dumps({"task_id": task_id}).encode()
    req = urllib.request.Request(
        f"{BASE_API}/decorator/board/start",
        data=start_payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        body = json.loads(resp.read().decode())
        assert is_ok(body), f"API Error: {body}"
        print(f"  -> SUCCESS! Started decorating: {body['message']}")

    # 5. Test POST /decorator/board/submit-qa
    print(f"\n[Step 5] POST /decorator/board/submit-qa (Task ID: {task_id})")
    qa_payload = json.dumps({
        "task_id": task_id,
        "cake_pic_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE",
        "box_pic_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg",
        "notes": "Verified cold chain 4C. Topper secured with food-safe dowel. Ready for delivery."
    }).encode()
    req = urllib.request.Request(
        f"{BASE_API}/decorator/board/submit-qa",
        data=qa_payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        body = json.loads(resp.read().decode())
        assert is_ok(body), f"API Error: {body}"
        print(f"  -> SUCCESS! QA Inspection record created: ID {body['data']['inspection_id']}")
        print(f"     Message: {body['message']}")

    # 6. Verify in GET /decorator/board/tasks that task is now COMPLETED and has photos
    print(f"\n[Step 6] Verification in GET /decorator/board/tasks")
    req = urllib.request.Request(f"{BASE_API}/decorator/board/tasks")
    with urllib.request.urlopen(req) as resp:
        body = json.loads(resp.read().decode())
        completed_task = next((t for t in body["data"] if t["production_task_id"] == task_id), None)
        assert completed_task is not None
        assert completed_task["task_status"] == "COMPLETED"
        assert completed_task["cake_pic"] is not None
        assert completed_task["box_pic"] is not None
        print(f"  -> SUCCESS! Task status is now COMPLETED.")
        print(f"     Cake photo URL: {completed_task['cake_pic'][:60]}...")
        print(f"     Box photo URL: {completed_task['box_pic'][:60]}...")
        print(f"     Inspected at: {completed_task['inspected_at']}")

    print("\n======================================================================")
    print("      ALL DECORATOR E2E LIFECYCLE TESTS PASSED WITH 100% SUCCESS!     ")
    print("======================================================================")

if __name__ == "__main__":
    test_decorator_e2e()
