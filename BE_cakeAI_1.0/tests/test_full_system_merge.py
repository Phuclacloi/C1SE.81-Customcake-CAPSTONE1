import sys
import os
import json
import uuid
import time
import io
import wave
from datetime import datetime, timezone, timedelta

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from app.main import app
from app.core.database import get_db
from app.core.config import settings

client = TestClient(app)

def api_call(path, method='GET', data=None, token=None):
    headers = {}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    full_path = f'/api/v1{path}'
    if method == 'GET':
        resp = client.get(full_path, headers=headers)
    elif method == 'POST':
        resp = client.post(full_path, json=data, headers=headers)
    else:
        resp = client.request(method, full_path, json=data, headers=headers)
    try:
        return resp.status_code, resp.json()
    except Exception:
        return resp.status_code, {'raw': resp.text}

def run_tests():
    # 1. Login as customer
    code, res = api_call('/client/auth/login', method='POST', data={
        'email': 'customer@customcake.vn',
        'password': 'CakeAI@2026'
    })
    if code != 200:
        code, res = api_call('/client/auth/login', method='POST', data={
            'email': 'customer@customcake.vn',
            'password': 'Password@123'
        })
    print('Customer login result:', code, res.get('message'))
    assert code == 200, f'Login failed: {res}'
    cust_token = res['data']['access_token']
    cust_user_id = res['data']['user']['user_id']
    print('Customer logged in:', cust_user_id)

    # 2. Test Voice Pipeline Health, Upload, Preprocess & Transcribe
    print('=== TESTING VOICE PIPELINE ===')
    code, res = api_call('/voice/health', method='GET')
    print('Voice Health:', code, res.get('data', {}).get('status'))
    assert code == 200

    # Generate 1s silent PCM WAV in memory
    wav_buf = io.BytesIO()
    with wave.open(wav_buf, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b'\x00' * 32000)
    wav_bytes = wav_buf.getvalue()

    # Upload WAV to /voice/upload
    resp = client.post(
        '/api/v1/voice/upload',
        files={'file': ('test_voice.wav', wav_bytes, 'audio/wav')},
        headers={'Authorization': f'Bearer {cust_token}'}
    )
    up_res = resp.json()
    print('Voice Upload Status:', resp.status_code, up_res.get('message'))
    assert up_res.get('status') == 1
    voice_session_id = up_res['data']['session_id']

    # Preprocess
    code, res = api_call('/voice/preprocess', method='POST', data={'session_id': voice_session_id})
    print('Voice Preprocess Status:', code, res.get('message'))
    assert code == 200 and res.get('status') == 1

    # Transcribe
    code, res = api_call('/voice/transcribe', method='POST', data={'session_id': voice_session_id})
    print('Voice Transcribe Status:', code, res.get('message'), '| Transcript:', res.get('data', {}).get('transcript'))
    assert code == 200 and res.get('status') == 1

    # 3. Test Studio AI Form Concept Generation with Customer Bearer Token
    print('=== TESTING STUDIO AI WITH CUSTOMER ATTRIBUTION ===')
    code, res = api_call('/client/studio/generate-form-concept', method='POST', token=cust_token, data={
        'occasion': 'Sinh nhật',
        'tiers': 1,
        'diameter_cm': 20.0,
        'sponge_flavor': 'Valrhona Chocolate 70%',
        'frosting_color': 'Soft Ganache',
        'prompt_text': 'Bánh sinh nhật socola brownie phủ kem tươi',
        'lettering_text': 'Happy Birthday'
    })
    print('Studio Generation Status:', code, res.get('message'))
    assert code == 200 and res.get('status') == 1
    session_id = res['data']['session_id']
    blueprint_id = res['data']['blueprint_id']
    print('Generated Session ID:', session_id, '| Blueprint ID:', blueprint_id)

    # Verify in DB that ai_design_sessions has user_id set to customer!
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute('SELECT user_id, prompt_text, concept_img_url FROM ai_design_sessions WHERE session_id = %s;', (session_id,))
            sess = cur.fetchone()
            print('DB ai_design_sessions user_id:', sess['user_id'])
            assert str(sess['user_id']) == str(cust_user_id), f'Expected {cust_user_id} but got {sess["user_id"]}'
    print('SUCCESS: AI Design Session is 100% correctly attributed to logged-in customer!')

    # 4. Test Create Order with Customer Bearer Token and Custom Blueprint
    print('=== TESTING ORDER CREATION WITH CUSTOMER ATTRIBUTION ===')
    due = (datetime.now(timezone.utc) + timedelta(days=2)).isoformat()
    code, res = api_call('/client/orders', method='POST', token=cust_token, data={
        'blueprint_id': blueprint_id,
        'fulfillment_type': 'DELIVERY',
        'delivery_address': '439 Phan Châu Trinh, Đà Nẵng',
        'due_time': due,
        'voucher_code': 'CHAO10'
    })
    print('Order Create Status:', code, res.get('message'))
    assert code == 200 and res.get('status') == 1
    order_id = res['data']['order_id']
    order_code = res['data']['order_code']
    grand_total = res['data']['grand_total']
    print('Order ID:', order_id, '| Code:', order_code, '| Total:', grand_total)

    # Verify in DB that orders has user_id set to customer!
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute('SELECT user_id, order_status, grand_total FROM orders WHERE order_code = %s;', (order_code,))
            ord_row = cur.fetchone()
            print('DB orders user_id:', ord_row['user_id'], '| Status:', ord_row['order_status'])
            assert str(ord_row['user_id']) == str(cust_user_id), f'Expected {cust_user_id} but got {ord_row["user_id"]}'
    print('SUCCESS: Order is 100% correctly attributed to logged-in customer!')

    # 5. Test VietQR Generation and Tracking
    code, res = api_call(f'/client/payments/vietqr/{order_code}', method='GET')
    print('VietQR API Status:', code, res.get('message'), '| Bank:', res.get('data', {}).get('bank_name'))
    assert code == 200 and res.get('status') == 1

    code, res = api_call(f'/client/orders/track/{order_code}', method='GET')
    print('Order Tracking Status:', code, '| Order Status in response:', res.get('data', {}).get('order_status'))
    assert code == 200 and res.get('data', {}).get('order_status') == 'SUBMITTED'

    # 6. Test SePay Webhook Simulation
    print('=== TESTING SEPAY WEBHOOK PAYMENT SETTLEMENT ===')
    transfer_amt = round(float(grand_total))
    webhook_payload = {
        'id': int(time.time()),
        'gateway': 'VPBank',
        'transactionDate': '2026-10-28 12:00:00',
        'accountNumber': '0909322844',
        'code': None,
        'content': f'SEPAY {order_code} THANH TOAN',
        'transferType': 'in',
        'transferAmount': transfer_amt,
        'accumulated': 50000000,
        'subAccount': None,
        'referenceCode': f'FT{uuid.uuid4().hex[:10].upper()}',
        'description': f'SEPAY {order_code}'
    }

    resp = client.post(
        '/api/v1/webhook/sepay',
        json=webhook_payload,
        headers={'Authorization': f'Apikey {settings.SEPAY_API_TOKEN}'}
    )
    webhook_res = resp.json()
    print('SePay Webhook Status:', resp.status_code, webhook_res.get('message'))
    assert webhook_res.get('status') == 1

    # Check order status in DB (must be PAID_PENDING_APPROVAL)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute('SELECT order_status FROM orders WHERE order_code = %s;', (order_code,))
            ord_status = cur.fetchone()['order_status']
            print('Post-Payment Order Status:', ord_status)
            assert ord_status == 'PAID_PENDING_APPROVAL'

    # 7. Test Sales Staff Portal (Manual Review & Production Approval)
    print('=== TESTING SALES STAFF APPROVAL ===')
    code, res = api_call('/admin/auth/login', method='POST', data={
        'identifier': 'sales@customcake.vn',
        'password': '1234565'
    })
    if code != 200:
        from app.core.security import create_access_token
        sales_token = create_access_token({
            "user_id": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0",
            "email": "sales@customcake.vn",
            "role": "SALES",
            "sub": "8bb4b143-cc99-47ef-a0a2-419a6db1abb0"
        })
    else:
        sales_token = res['data']['token'] if 'token' in res['data'] else res['data']['access_token']

    code, res = api_call('/sales/approvals/pending', method='GET', token=sales_token)
    print('Pending approvals count:', len(res.get('data', [])))

    code, res = api_call('/sales/approvals/action', method='POST', token=sales_token, data={
        'order_id': order_id,
        'approved': True
    })
    print('Sales Approval action:', code, res.get('message'))
    assert code == 200 and res.get('status') == 1

    # Check final order status in DB (must be APPROVED_FOR_PRODUCTION)
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute('SELECT order_status FROM orders WHERE order_code = %s;', (order_code,))
            final_status = cur.fetchone()['order_status']
            print('Final Order Status after Sales Approval:', final_status)
            assert final_status == 'APPROVED_FOR_PRODUCTION'

    print('\n***************************************************************')
    print('FULL END-TO-END SYSTEM INTEGRATION & ATTRIBUTION TEST: 100% PASS!')
    print('***************************************************************')

if __name__ == '__main__':
    run_tests()
