import re

path = r'D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0\manage.py'
with open(path, 'r', encoding='utf-8') as f:
    text = f.read()

target = '            cur.execute(sql_content)'
replacement = '''            cur.execute(sql_content)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS password_reset_codes (
                    id SERIAL PRIMARY KEY,
                    email VARCHAR(255) NOT NULL,
                    code VARCHAR(10) NOT NULL,
                    expires_at TIMESTAMPTZ NOT NULL,
                    is_used BOOLEAN NOT NULL DEFAULT FALSE,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_password_reset_codes_email ON password_reset_codes (LOWER(email));
            """)'''

text = text.replace('\r\n', '\n')
if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('[OK] Injected password_reset_codes into manage.py')
else:
    print('[FAIL] Target not found')
