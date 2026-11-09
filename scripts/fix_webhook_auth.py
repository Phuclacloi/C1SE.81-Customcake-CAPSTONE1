path = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\app\api\v1\endpoints\webhook.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read().replace("\r\n", "\n")

target = """    # If an authorization token is provided, verify it
    if auth_val and settings.SEPAY_API_TOKEN:
        if auth_val != expected_token and auth_val != settings.SEPAY_API_TOKEN.strip():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized SePay Webhook Token"
            )"""

replacement = """    # Enforce strict Apikey verification if SEPAY_API_TOKEN is configured
    if settings.SEPAY_API_TOKEN:
        if not auth_val or (auth_val != expected_token and auth_val != settings.SEPAY_API_TOKEN.strip()):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized SePay Webhook Token"
            )"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("SUCCESS: webhook.py updated with strict Apikey security check")
else:
    print("WARNING: target not found")
