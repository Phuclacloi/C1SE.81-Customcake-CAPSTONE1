# -*- coding: utf-8 -*-
import os
import sys
import time
import zipfile
from pathlib import Path

source_dir = Path("C:/xampp/htdocs/CAPSTONE1")
output_zip = Path("C:/xampp/htdocs/CAPSTONE1_C1SE81_FULL_SYNC.zip")
temp_zip = Path("C:/xampp/htdocs/CAPSTONE1_C1SE81_FULL_SYNC_temp.zip")

# Absolute exclusions:
# 1. Thay_DUC: HARD BOUNDARY (Never touch, never read, never pack)
# 2. Heavy temporary build caches / dependencies that team members can install via npm/uv
EXCLUDED_DIR_NAMES = {
    'Thay_DUC',
    'node_modules',
    '.next',
    '.venv',
    'venv',
    '.git',
    '__pycache__',
    '.pytest_cache',
    '.turbo',
    '.minio.sys'
}

print(f"======================================================================")
print(f"  CUSTOMCAKEAI (C1SE.81) — FULL REPOSITORY COMPRESSION FOR SYNC")
print(f"======================================================================")
print(f"Source: {source_dir}")
print(f"Target: {output_zip}")
print(f"Strict Exclusions: Thay_DUC (Hard Boundary), node_modules, .next, .venv, .git\n")

start_time = time.time()
if temp_zip.exists():
    temp_zip.unlink()

file_count = 0
uncompressed_bytes = 0

with zipfile.ZipFile(temp_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for root, dirs, files in os.walk(source_dir):
        # Exclude directories in-place so os.walk does not traverse them
        dirs[:] = [d for d in dirs if d not in EXCLUDED_DIR_NAMES]

        # Double check path parts to strictly prevent any Thay_DUC traversal
        rel_root = os.path.relpath(root, source_dir)
        path_parts = Path(rel_root).parts
        if any(p.lower() == 'thay_duc' for p in path_parts):
            continue

        for f in files:
            # Exclude office temp lock files, python cache, existing zip archives, and anything Thay_DUC
            if f.startswith('~$') or f.endswith(('.pyc', '.pyo', '.zip', '.log')):
                continue
            if 'thay_duc' in f.lower():
                continue

            file_path = Path(root) / f
            arcname = Path("CAPSTONE1") / file_path.relative_to(source_dir)

            try:
                size = file_path.stat().st_size
                uncompressed_bytes += size
                zf.write(file_path, arcname.as_posix())
                file_count += 1
                if file_count % 100 == 0:
                    print(f"  ... archived {file_count} files ({uncompressed_bytes / (1024*1024):.1f} MB)", end='\r')
            except Exception as e:
                print(f"\nWarning: could not add {file_path}: {e}")

elapsed = time.time() - start_time
print(f"\nCompleted scanning & writing: {file_count} files ({uncompressed_bytes / (1024*1024):.2f} MB uncompressed) in {elapsed:.2f}s.")

# Verify archive integrity
print("\nVerifying archive integrity (testzip)...")
with zipfile.ZipFile(temp_zip, 'r') as zf:
    bad_file = zf.testzip()
    if bad_file:
        raise RuntimeError(f"Archive corrupted at: {bad_file}")

    names = zf.namelist()
    # Check Thay_DUC
    thay_duc_entries = [n for n in names if 'thay_duc' in n.lower()]
    if thay_duc_entries:
        raise RuntimeError(f"FATAL VIOLATION: Thay_DUC found in zip: {thay_duc_entries}")

    # Check that CODE is present
    code_entries = [n for n in names if n.lower().startswith('capstone1/code/')]
    if not code_entries:
        raise RuntimeError("ERROR: CODE directory was not archived!")

    # Check that Master Manual is present
    manual_entries = [n for n in names if 'master_agent_training' in n.lower()]
    if not manual_entries:
        raise RuntimeError("ERROR: Master Agent Training Manual was not archived!")

    print(f"Verification PASSED! Total entries in zip: {len(names)}")
    print(f"  * Thay_DUC entries: 0 (Strictly Excluded)")
    print(f"  * CODE source files: {len(code_entries)} files")
    print(f"  * Master Agent Training Manual: Present ({manual_entries[0]})")

# Atomic rename temp to target
if output_zip.exists():
    output_zip.unlink()
temp_zip.rename(output_zip)

compressed_size = output_zip.stat().st_size
print(f"\n======================================================================")
print(f"  ARCHIVE CREATED SUCCESSFULLY!")
print(f"  Output Path:     {output_zip}")
print(f"  Compressed Size: {compressed_size / (1024*1024):.2f} MB")
print(f"  Ratio:           {compressed_size / uncompressed_bytes * 100:.1f}%")
print(f"======================================================================")
