import re, os, urllib.request

src_dir = r'C:\xampp\htdocs\CAPSTONE1\CODE\FE_cakeAI_1.0\src'
all_urls = set()

url_regex = re.compile(r'https?://[^\s\"\'\`\<\>]+')

for root, dirs, files in os.walk(src_dir):
    for f in files:
        if f.endswith(('.ts', '.tsx', '.json')):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8', errors='ignore') as fp:
                for line in fp:
                    for u in url_regex.findall(line):
                        if any(term in u.lower() for term in ['.jpg', '.jpeg', '.png', '.webp', 'unsplash', 'googleusercontent']):
                            # clean trailing punctuation
                            u_clean = u.rstrip('",\';)')
                            if not ('${' in u_clean or '}' in u_clean):
                                all_urls.add((u_clean, os.path.relpath(path, src_dir)))

print(f"Total unique media URLs found: {len(all_urls)}")

broken = []
for u, relpath in sorted(all_urls):
    try:
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        res = urllib.request.urlopen(req, timeout=5)
        if res.status != 200:
            broken.append((u, relpath, res.status))
            print(f"[FAIL {res.status}] in {relpath}: {u}")
    except Exception as e:
        broken.append((u, relpath, str(e)))
        print(f"[ERROR] in {relpath} ({e}): {u}")

print(f"\nTotal broken URLs: {len(broken)}")
for b in broken:
    print(b)
