import sys
import re

files_to_fix = [
    r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\tests\test_voice_acceptance_criteria.py",
    r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\tests\test_full_system_merge.py"
]

header_insert = "import sys\nif hasattr(sys.stdout, 'reconfigure'):\n    sys.stdout.reconfigure(encoding='utf-8')\n"

for fp in files_to_fix:
    with open(fp, "r", encoding="utf-8") as f:
        text = f.read()
    if "reconfigure(encoding='utf-8')" not in text:
        text = header_insert + text
        with open(fp, "w", encoding="utf-8") as f:
            f.write(text)
        print("Updated:", fp)
