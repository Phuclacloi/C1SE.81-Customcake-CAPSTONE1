path = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\scripts\simulate_sepay_webhook.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read().replace("\r\n", "\n")

if "sys.stdout.reconfigure" not in text:
    text = "import sys\nif hasattr(sys.stdout, 'reconfigure'):\n    sys.stdout.reconfigure(encoding='utf-8')\n" + text

text = text.replace('"Password@123"', '"CakeAI@2026"')

with open(path, "w", encoding="utf-8") as f:
    f.write(text)

print("SUCCESS: simulate_sepay_webhook.py updated")
