with open(r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\tests\test_full_system_merge.py", "r", encoding="utf-8") as f:
    text = f.read()

text = text.replace("'Password@123'", "'CakeAI@2026'")

with open(r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\tests\test_full_system_merge.py", "w", encoding="utf-8") as f:
    f.write(text)

print("Updated test_full_system_merge.py")
