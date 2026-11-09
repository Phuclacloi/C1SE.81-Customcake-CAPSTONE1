path = r'D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\app\api\v1\endpoints\sales.py'
with open(path, 'r', encoding='utf-8') as f:
    text = f.read()

target = "WHERE payment_status = 'PENDING' AND fulfillment_type = 'DELIVERY';"
replacement = "WHERE order_status = 'PENDING' AND fulfillment_type = 'DELIVERY';"

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('[OK] Replaced payment_status with order_status in sales.py')
else:
    print('[FAIL] Target not found')
