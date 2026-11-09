import sys
import json
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

# In-process TestClient fallback
try:
    be_dir = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0"
    if be_dir not in sys.path:
        sys.path.insert(0, be_dir)
    from fastapi.testclient import TestClient
    from app.main import app
    client = TestClient(app)
except Exception as e:
    client = None

endpoints = [
    ('GET', '/api/v1/sales/dashboard/overview', None),
    ('GET', '/api/v1/sales/remittance/overview', None),
    ('GET', '/api/v1/sales/customers', None),
    ('GET', '/api/v1/sales/catalog/categories', None),
    ('GET', '/api/v1/sales/catalog/cakes', None),
    ('GET', '/api/v1/sales/revenue/overview', None),
    ('POST', '/api/v1/sales/pricing/calculate', {
        'diameter_cm': 20.0,
        'tiers': 1,
        'sponge_flavor': 'Vanille de Madagascar',
        'frosting_color': 'Butter Cream',
        'accessories': [],
        'distance_km': 3.0
    }),
    ('GET', '/api/v1/sales/approvals/pending', None)
]

# Get a sales token first
r_login = client.post("/api/v1/client/auth/login", json={
    "email": "sales@customcake.vn",
    "password": "CakeAI@2026"
})
sales_token = r_login.json().get("data", {}).get("access_token", "")
headers = {"Authorization": f"Bearer {sales_token}"}

all_passed = True
for method, path, payload in endpoints:
    try:
        if method == 'GET':
            resp = client.get(path, headers=headers)
        else:
            resp = client.post(path, json=payload, headers=headers)
        
        body = resp.json()
        msg = body.get('message', 'OK')
        passed = resp.status_code == 200 and body.get('status', 1) == 1
        if passed:
            print(f'[PASS] {method} {path} | HTTP {resp.status_code} | {msg}')
        else:
            print(f'[FAIL] {method} {path} | HTTP {resp.status_code} | {body}')
            all_passed = False
    except Exception as e:
        print(f'[FAIL] {method} {path} | Error: {e}')
        all_passed = False

if all_passed:
    print('\n>>> ALL 8 SALES ENDPOINTS PASSED (100%)! <<<')
else:
    print('\n>>> SOME ENDPOINTS FAILED <<<')
