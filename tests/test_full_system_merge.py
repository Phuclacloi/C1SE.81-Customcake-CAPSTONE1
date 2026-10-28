import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import urllib.request
import urllib.error
import json
import uuid
import time
from app.core.database import get_db

BASE = 'http://127.0.0.1:8000/api/v1'

def api_call(path, method='GET', data=None, token=None):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req_data = json.dumps(data).encode('utf-8') if data else None
    req = urllib.request.Request(f'{BASE}{path}', data=req_data, headers=headers, method=method)
    try:
        resp = urllib.request.urlopen(req, timeout=90)
        return resp.status, json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))

def run_tests():
    # 1. Login as customer
    code, res = api_call('/client/auth/login', method='POST', data={
        'email': 'customer@customcake.vn',
        'password': 'Password@123'
    })
    print('Customer login result:', code, res)
    assert code == 200, f'Login failed: {res}'
    cust_token = res['data']['access_token']
    cust_user_id = res['data']['user']['user_id']
    print('Customer logged in:', cust_user_id)

    # 2. Test Voice Pipeline Health, Upload, Preprocess & Transcribe
    print('=== TESTING VOICE PIPELINE ===')
    code, res = api_call('/voice/health', method='GET')
    print('Voice Health:', code, res.get('data', {}).get('status'))
    assert code == 200

    import io
    import wave
    # Generate 1s silent PCM WAV in memory
    wav_buf = io.BytesIO()
    with wave.open(wav_buf, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b'\x00' * 32000)
    wav_bytes = wav_buf.getvalue()

    # Upload WAV to /voice/upload
    boundary = f'----WebKitFormBoundary{uuid.uuid4().hex}'
    body = (
        f'--{boundary}\r\n'
        f'Content-Disposition: form-data; name="file"; filename="test_voice.wav"\r\n'
        f'Content-Type: audio/wav\r\n\r\n'
    ).encode('utf-8') + wav_bytes + f'\r\n--{boundary}--\r\n'.encode('utf-8')

    req = urllib.request.Request(
        f'{BASE}/voice/upload',
        data=body,
        headers={
            'Content-Type': f'multipart/form-data; boundary={boundary}',
            'Authorization': f'Bearer {cust_token}'
        },
        method='POST'
    )
    resp = urllib.request.urlopen(req, timeout=10)
    up_res = json.loads(resp.read().decode('utf-8'))
    print('Voice Upload Status:', resp.status, up_res.get('message'))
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
    from datetime import datetime, timezone, timedelta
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
    req_data = json.dumps({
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
    }).encode('utf-8')

    from app.core.config import settings
    req = urllib.request.Request(
        f'{BASE}/webhook/sepay',
        data=req_data,
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Apikey {settings.SEPAY_API_TOKEN}'
        },
        method='POST'
    )
    resp = urllib.request.urlopen(req, timeout=10)
    webhook_res = json.loads(resp.read().decode('utf-8'))
    print('SePay Webhook Status:', resp.status, webhook_res.get('message'))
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
    code, res = api_call('/client/auth/login', method='POST', data={
        'email': 'sales@customcake.vn',
        'password': 'Password@123'
    })
    sales_token = res['data']['access_token']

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
