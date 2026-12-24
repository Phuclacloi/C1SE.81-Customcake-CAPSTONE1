================================================================================
CUSTOMCAKEAI (C1SE.81) - 2D BIRTHDAY CAKE PERSONALIZATION PLATFORM
CAPSTONE PROJECT 1 (CMU-SE/IS-450 AIS) - DUY TAN UNIVERSITY
================================================================================

1. PROJECT OVERVIEW
--------------------------------------------------------------------------------
- Project Name   : CustomCakeAI - 2D Birthday Cake Personalization Platform
- Group Code     : C1SE.81 (International School, Duy Tan University)
- Mentor         : MSc. Nguyen Dang Quang Huy
- Team Members   : Nguyen Huu Phuc (Leader), Ta Quoc Thong, Tu Hoang Phi Long,
                   Thach Hoai Trang
- GitHub Repo    : https://github.com/Phuclacloi/C1SE.81-Customcake-CAPSTONE1
- Live Demo URL  : https://customcakeai.store

CustomCakeAI is a Web/PWA platform combining a 3-Mode 2D AI Cake Design Studio
(Structured Form, Vietnamese/English Voice & Text, Freehand 2D Canvas Sketch),
deterministic confectionery feasibility validation (OKF), CLIP 512-D pgvector
visual catalog recommendation, VAT-inclusive dynamic pricing, VietQR/SePay
automated reconciliation, and 5-role bakery operations (Customer, Sales Staff,
Kitchen Staff, Decorator, Admin).

2. REPOSITORY STRUCTURE
--------------------------------------------------------------------------------
- FE_cakeAI/              : Next.js 14 (TypeScript + Tailwind CSS) Web/PWA UI
- BE_cakeAI/              : FastAPI (Python 3.11+) Core Backend API & Services
- AI/                     : Dedicated AI Microservice (STT, NLP, 2D Synthesis,
                            CLIP 512-D Embeddings, Feasibility Engine)
- DATABASE/               : PostgreSQL 16 + pgvector schema, migrations & seeds
- RAG_OKF/                : Confectionery Operational Knowledge & Feasibility rules
- docker-compose.yml      : Local Docker stack (PostgreSQL, MinIO, AI, BE, FE)
- docker-compose.prod.yml : Production stack with Caddy HTTPS reverse proxy
- Caddyfile               : Automatic HTTPS routing configuration
- .env.prod.example       : Production environment variable template

3. SYSTEM REQUIREMENTS
--------------------------------------------------------------------------------
Option A (Docker - Recommended):
  - Docker Desktop 4.25+ / Docker Engine 24+ with Docker Compose v2
  - RAM >= 8 GB (recommended 16 GB if running local PhoWhisper/CLIP CPU models)

Option B (Local Manual Installation):
  - Node.js 20.x LTS & npm 10+
  - Python 3.11+ (with pip / venv)
  - PostgreSQL 16 with pgvector extension enabled
  - MinIO S3-compatible object storage server (ports 9000 API / 9001 Console)
  - 9Router / OpenAI-compatible AI Gateway running on http://127.0.0.1:20128/v1

4. ENVIRONMENT CONFIGURATION (.env)
--------------------------------------------------------------------------------
Before running the application, copy each template file and fill in your own
credentials (PostgreSQL password, MinIO keys, JWT secret, Google OAuth, SePay
webhook token, Gmail SMTP App Password):

  1) Backend Core:
       copy BE_cakeAI\.env.example BE_cakeAI\.env
  2) Frontend Web/PWA:
       copy FE_cakeAI\.env.example FE_cakeAI\.env.local
  3) AI Microservice:
       copy AI\.env.example AI\.env
  4) Production Docker (optional):
       copy .env.prod.example .env.prod

SECURITY NOTE: Never commit real .env files or credentials to version control.

5. DEPLOYMENT & RUNNING GUIDE
--------------------------------------------------------------------------------
=== OPTION A: RUN WITH DOCKER COMPOSE (RECOMMENDED) ===
Step 1: Ensure Docker is running and .env files are configured.
Step 2: From the repository root directory, build and start all services:
          docker compose up -d --build
Step 3: Verify container status:
          docker compose ps
Step 4: Access the application:
          - Storefront & Portals : http://localhost:3000
          - Backend Swagger API  : http://localhost:8000/docs
          - AI Microservice API  : http://localhost:8001/docs
          - MinIO Web Console    : http://localhost:9001

=== OPTION B: RUN LOCALLY WITHOUT DOCKER ===
Step 1 - Database (PostgreSQL 16 + pgvector):
  1. Create database `customcakeai_db` and enable extension:
       CREATE EXTENSION IF NOT EXISTS vector;
  2. Import the complete schema + initial seed SQL file:
       psql -U postgres -d customcakeai_db -f DATABASE/docker_init.sql

Step 2 - MinIO Object Storage:
  1. Start MinIO on port 9000 (API) and 9001 (Console).
  2. Create bucket `customcakeai-media` with public-read policy for cake images.

Step 3 - AI Microservice (Port 8001):
  cd AI
  python -m venv .venv
  .venv\Scripts\activate          (Linux/Mac: source .venv/bin/activate)
  pip install -r requirements.txt
  uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload

Step 4 - Backend Core API (Port 8000):
  cd BE_cakeAI
  python -m venv .venv
  .venv\Scripts\activate          (Linux/Mac: source .venv/bin/activate)
  pip install -r requirements.txt
  uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

Step 5 - Frontend Web/PWA (Port 3000):
  cd FE_cakeAI
  npm install
  npm run dev

6. VERIFICATION & PORTAL ROUTES
--------------------------------------------------------------------------------
- Customer Storefront & Studio : http://localhost:3000/home , /menu , /studio
- Sales Approval & Counter POS : http://localhost:3000/sales/approvals
- Kitchen Baking Board         : http://localhost:3000/kitchen/board
- Decorator QA Board           : http://localhost:3000/decorator/board
- Admin Console                : http://localhost:3000/admin/dashboard
- Backend OpenAPI / Swagger    : http://localhost:8000/docs

7. TROUBLESHOOTING
--------------------------------------------------------------------------------
- Port conflict (3000 / 8000 / 8001 / 5432 / 9000): stop conflicting services
  or update ports in docker-compose.yml and .env files.
- AI 2D Concept Synthesis requires an active 9Router gateway (port 20128) or a
  configured OpenAI-compatible Gemini endpoint in AI/.env.
- For full architecture, database ERD, and testing evidence, refer to the
  accompanying Capstone 1 Project Document (C1SE.81-CCAI-Nguyen Huu Phuc.pdf).
================================================================================
