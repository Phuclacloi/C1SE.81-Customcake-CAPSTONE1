# CustomCakeAI (`customecake_1.2`) — Database & Full-Stack Setup Guide

This branch (`customecake_1.2`) includes:
1. **Client Storefront Bilingual Support (`EN | VI`):** Instant, zero-overhead switching via typed dictionaries and persisted `localStorage`.
2. **Complete, verified PostgreSQL + `pgvector` snapshot** (`19` tables, `2,575` rows, `104` catalog cakes with `104` 512-dim CLIP embeddings, `9` cake categories, `48` users, `146` orders, `316` AI design sessions, and `system_settings`):
   - `CODE/BE_cakeAI_1.0/database_export/customcakeai_full_database.sql` (single-file SQL dump for Navicat, pgAdmin, DBeaver, or psql)
   - `CODE/BE_cakeAI_1.0/database_export/schema.sql`
   - `CODE/BE_cakeAI_1.0/database_export/data.json.gz`
   - `CODE/BE_cakeAI_1.0/database_export/manifest.json`
   - `CODE/BE_cakeAI_1.0/scripts/restore_database.py`

## Quick Restore for Teammates & Agents

### Option A: Direct SQL Dump Import (Easiest)
Create an empty database with `vector` extension enabled in PostgreSQL and run:
```bash
psql -h 127.0.0.1 -p 5432 -U postgres -d <db_name> -f CODE/BE_cakeAI_1.0/database_export/customcakeai_full_database.sql
```
Or open `CODE/BE_cakeAI_1.0/database_export/customcakeai_full_database.sql` in Navicat / pgAdmin and execute it.

### Option B: Python Restore Script
1. **Install Backend dependencies & activate `.venv`** inside `CODE/BE_cakeAI_1.0/`:
   ```bash
   cd CODE/BE_cakeAI_1.0
   python -m venv .venv
   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. **Restore the snapshot:**
   ```bash
   python scripts/restore_database.py --reset
   ```

## Start Services
1. **AI Service (`:8001`):** `cd CODE/AI && uvicorn app.main:app --port 8001`
2. **Backend (`:8000`):** `cd CODE/BE_cakeAI_1.0 && uvicorn app.main:app --port 8000`
3. **Frontend (`:3000`):** `cd CODE/FE_cakeAI_1.0 && npm install && npm run dev`
