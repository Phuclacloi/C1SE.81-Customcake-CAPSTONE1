import sys
import urllib.request
import json
import io
import wave
import uuid

sys.stdout.reconfigure(encoding="utf-8")

def api_call(path, method='GET', data=None, token=None):
    url = f"http://127.0.0.1:8000/api/v1{path}"
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8') if data else None,
        headers=headers,
        method=method
    )
    try:
        resp = urllib.request.urlopen(req, timeout=10)
        return resp.status, json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))

code, res = api_call('/client/auth/login', method='POST', data={'email': 'customer@customcake.vn', 'password': 'CakeAI@2026'})
token = res['data']['access_token']

wav_buf = io.BytesIO()
with wave.open(wav_buf, 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(16000)
    wf.writeframes(b'\x00' * 32000)

boundary = f'----WebKitFormBoundary{uuid.uuid4().hex}'
body = (
    f'--{boundary}\r\n'
    f'Content-Disposition: form-data; name="file"; filename="voice_test.wav"\r\n'
    f'Content-Type: audio/wav\r\n\r\n'
).encode('utf-8') + wav_buf.getvalue() + f'\r\n--{boundary}--\r\n'.encode('utf-8')

req = urllib.request.Request(
    'http://127.0.0.1:8000/api/v1/voice/upload',
    data=body,
    headers={
        'Content-Type': f'multipart/form-data; boundary={boundary}',
        'Authorization': f'Bearer {token}'
    },
    method='POST'
)
resp = urllib.request.urlopen(req)
up_res = json.loads(resp.read().decode())
sid = up_res['data']['session_id']
print('Uploaded sid:', sid)

code, res = api_call('/voice/preprocess', method='POST', data={'session_id': sid})
print('Preprocess code:', code, 'Preprocess body:', res)

code, res = api_call('/voice/transcribe', method='POST', data={'session_id': sid})
print('Transcribe code:', code, 'Transcribe body:', res)
