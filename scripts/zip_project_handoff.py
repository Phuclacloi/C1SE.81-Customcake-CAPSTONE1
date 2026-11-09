# -*- coding: utf-8 -*-
import os, sys, time, zipfile
from pathlib import Path

source_dir = Path("C:/xampp/htdocs/CAPSTONE1")
output_zip = Path("C:/xampp/htdocs/CAPSTONE1_C1SE81.zip")
excluded_dirs = {'Thay_DUC', 'CODE', '.git', 'node_modules', '.venv', 'venv', '__pycache__'}

print(f"Starting compression of {source_dir} -> {output_zip}...")
start_time = time.time()

# Ensure parent directory exists
output_zip.parent.mkdir(parents=True, exist_ok=True)

# Temporary zip file to ensure atomic write
temp_zip = Path("C:/xampp/htdocs/CAPSTONE1_C1SE81_temp.zip")
if temp_zip.exists():
    temp_zip.unlink()

file_count = 0
uncompressed_bytes = 0

with zipfile.ZipFile(temp_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(source_dir):
        # Exclude directories in-place so os.walk does not traverse them
        dirs[:] = [d for d in dirs if d not in excluded_dirs]
        
        # Double check to prevent Thay_DUC traversal
        rel_root = os.path.relpath(root, source_dir)
        if any(part == 'Thay_DUC' for part in Path(rel_root).parts):
            continue

        for f in files:
            # Exclude office temp locks, pyc, pyo, and existing zip archives
            if f.startswith('~$') or f.endswith(('.pyc', '.pyo', '.zip')):
                continue
            
            file_path = Path(root) / f
            arcname = Path("CAPSTONE1") / file_path.relative_to(source_dir)
            
            try:
                size = file_path.stat().st_size
                uncompressed_bytes += size
                zf.write(file_path, arcname.as_posix())
                file_count += 1
            except Exception as e:
                print(f"Warning: could not add {file_path}: {e}")

elapsed = time.time() - start_time
print(f"Added {file_count} files ({uncompressed_bytes / (1024*1024):.2f} MB uncompressed) in {elapsed:.2f}s.")

# Verify archive integrity
print("Verifying archive integrity (testzip)...")
with zipfile.ZipFile(temp_zip, 'r') as zf:
    bad_file = zf.testzip()
    if bad_file:
        raise RuntimeError(f"Archive corrupted at: {bad_file}")
    
    # Audit exclusions
    names = zf.namelist()
    thay_duc_entries = [n for n in names if 'thay_duc/' in n.lower() or '/thay_duc/' in n.lower() or n.lower().endswith('/thay_duc')]
    if thay_duc_entries:
        raise RuntimeError(f"Violation: Thay_DUC found in zip: {thay_duc_entries}")
    
    code_entries = [n for n in names if n.lower().startswith('capstone1/code/') or '/code/' in n.lower()]
    if code_entries:
        raise RuntimeError(f"Violation: CODE found in zip: {code_entries[:3]}")

    print(f"Verification PASSED! Total entries in zip: {len(names)}.")
    print(f"  • Thay_DUC entries: 0")
    print(f"  • CODE entries: 0")

# Rename temp to target
if output_zip.exists():
    output_zip.unlink()
temp_zip.rename(output_zip)

compressed_size = output_zip.stat().st_size
print(f"Completed successfully!")
print(f"Output path: {output_zip}")
print(f"Compressed size: {compressed_size / (1024*1024):.2f} MB")
print(f"Compression ratio: {compressed_size / uncompressed_bytes * 100:.1f}%")
