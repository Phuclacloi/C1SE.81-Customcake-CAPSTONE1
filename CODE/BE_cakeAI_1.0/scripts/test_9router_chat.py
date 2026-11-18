import urllib.request
import json

req_data = {
    'model': 'ag/gemini-3.8-flash-high',
    'messages': [
        {'role': 'system', 'content': 'You are an artisanal cake designer. Respond strictly in JSON.'},
        {'role': 'user', 'content': 'Extract cake specifications for prompt: "tạo cái bánh chủ đề ngày nhà giáo việt Nam"'}
    ]
}
req = urllib.request.Request(
    'http://127.0.0.1:20128/v1/chat/completions',
    data=json.dumps(req_data).encode('utf-8'),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode('utf-8')
        print('HTTP status:', resp.status)
        print('Raw response length:', len(raw))
        print('Raw response prefix:', raw[:300])
except urllib.error.HTTPError as e:
    print('HTTPError code:', e.code, e.read().decode('utf-8'))
except Exception as e:
    print('Error:', type(e), e)
