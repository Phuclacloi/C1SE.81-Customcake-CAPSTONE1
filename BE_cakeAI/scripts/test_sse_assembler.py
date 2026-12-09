import urllib.request
import json

req_data = {
    'model': 'ag/gemini-3.8-flash-high',
    'messages': [
        {'role': 'system', 'content': 'You are an artisanal cake designer. Respond strictly in JSON: {"occasion": "...", "lettering": "..."}'},
        {'role': 'user', 'content': 'Extract cake specifications for prompt: "tạo cái bánh chủ đề ngày nhà giáo việt Nam"'}
    ],
    'stream': False
}
req = urllib.request.Request(
    'http://127.0.0.1:20128/v1/chat/completions',
    data=json.dumps(req_data).encode('utf-8'),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
with urllib.request.urlopen(req, timeout=30) as resp:
    raw = resp.read().decode('utf-8')

# Handle both pure JSON or SSE streamed chunks
full_content = ""
if raw.strip().startswith("data:"):
    for line in raw.splitlines():
        line = line.strip()
        if line.startswith("data:") and not line.endswith("[DONE]"):
            chunk_json = line[len("data:"):].strip()
            if chunk_json:
                try:
                    parsed = json.loads(chunk_json)
                    delta = parsed.get("choices", [{}])[0].get("delta", {})
                    full_content += delta.get("content", "")
                except Exception:
                    pass
else:
    try:
        parsed = json.loads(raw)
        full_content = parsed["choices"][0]["message"]["content"]
    except Exception:
        full_content = raw

print("Assembled content:")
print(full_content)
