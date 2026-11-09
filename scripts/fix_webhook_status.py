path = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\app\api\v1\endpoints\webhook.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read().replace("\r\n", "\n")

target = """    result = SepayPaymentService.process_webhook_payload(payload)

    return ApiResponse.success(
        data=result, 
        message=result.get("message", "SePay webhook processed successfully")
    )"""

replacement = """    result = SepayPaymentService.process_webhook_payload(payload)

    if result.get("status") == 0:
        return ApiResponse.error(message=result.get("message", "Ignored: transferType is not 'in'"))

    return ApiResponse.success(
        data=result, 
        message=result.get("message", "SePay webhook processed successfully")
    )"""

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("SUCCESS: webhook.py updated to return ApiResponse.error when status==0")
else:
    print("WARNING: target not found")
