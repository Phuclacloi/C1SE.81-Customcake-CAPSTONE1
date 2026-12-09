# CustomCakeAI (C1SE.81)

**2D Cake Personalization & Artisanal Bakery Operations Platform**

[![Production](https://img.shields.io/badge/Live%20Deployment-customcakeai.store-4C0816?style=flat-square)](https://customcakeai.store)
[![Frontend](https://img.shields.io/badge/Frontend-Next.js%2014%20%7C%20TypeScript-1D1B19?style=flat-square)](./FE_cakeAI)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python%203.11-009688?style=flat-square)](./BE_cakeAI)
[![Database](https://img.shields.io/badge/Database-PostgreSQL%2016%20%2B%20pgvector-336791?style=flat-square)](./DATABASE)
[![Infrastructure](https://img.shields.io/badge/Deployment-Docker%20Compose%20%2B%20Caddy%20HTTPS-2496ED?style=flat-square)](./docker-compose.prod.yml)

---

## 1. Project Overview

**CustomCakeAI (`C1SE.81`)** is an applied-research Web/PWA platform developed under the **Capstone 1 (`CMU-SE/IS 450`)** program at **Duy Tan University**. The platform streamlines custom celebration cake ordering and artisanal bakery operations by combining a **3-Mode 2D AI Design Studio**, a **deterministic physical feasibility and confectionery policy gate (OKF)**, **vector-based catalog recommendation (`pgvector`)**, **VAT-inclusive dynamic pricing**, and **end-to-end production tracking across five operational roles**.

- **Live Production Portal:** [https://customcakeai.store](https://customcakeai.store)
- **Academic Mentor:** MSc. Nguyen Dang Quang Huy
- **Team `C1SE.81`:**
  - **Nguyen Huu Phuc** — Team Leader, System Architect, AI & DevOps Engineer
  - **Thach Hoai Trang** — Frontend Lead & UI/UX Engineer
  - **Tu Hoang Phi Long** — Backend & Operational Portals Engineer
  - **Ta Quoc Thong** — Feasibility Engine, Pricing & QA Engineer

---

## 2. Core System Capabilities

### 2.1 Five Canonical Role Portals
| Role | Primary Portal & Responsibilities |
| :--- | :--- |
| **Customer** | Storefront (`/home`, `/menu`), 3-Mode AI Cake Studio (`/studio`), Cart & Guest/Member Checkout (`/cart`, `/checkout`), Order Tracking (`/track`), Bilingual Switch (`EN / VI`) |
| **Sales Staff (`NV-BH`)** | Custom Order Feasibility & Approval Queue (`/sales/approvals`), Counter Web Checkout (`/sales/counter-pos`), Catalog Management, Delivery Handoff & Remittance |
| **Kitchen Staff (`NV-BEP`)** | Real-Time Sponge Baking Task Board (`/kitchen/board`) and Production Preparation Tracking |
| **Decorator (`NV-DECOR`)** | Frosting & Assembly Task Board (`/decorator/board`), Mandatory Dual-Photo QA Inspection Upload (Turntable & Boxed Evidence) |
| **Admin (`ADMIN`)** | Executive Analytics Dashboard (`/admin/dashboard`), Dynamic Pricing Matrix (`/admin/pricing`), Peak Load Capacity Calendar (`/admin/capacity`), Voucher Management (`/admin/vouchers`), AI Gateway & Quota Control (`/admin/ai-gateway`), Staff RBAC |

### 2.2 AI Design Studio & Engineering Invariants
- **3-Mode Creative Studio:**
  1. **Structured Form Mode:** Deterministic specification builder (occasion, tiers, diameter, sponge flavor, frosting palette, board inscription).
  2. **Natural Voice & Text Mode:** Speech-to-text transcription and structured specification extraction.
  3. **Interactive 2D Canvas Sketch Mode:** Freehand Konva.js drawing canvas with geometry bounds validation and sketch-to-2D-concept synthesis.
- **AI Gateway & Provenance:** Model-agnostic adapter routing via `9Router` (`ag/gemini-3.8-flash-high` for reasoning/vision and `ag/gemini-3.1-flash-image` for 2D concept synthesis) with zero silent fallback data and preserved provenance.
- **Non-Blocking Async Generation:** Ephemeral in-memory asynchronous job orchestration (`POST /studio/jobs/*` + polling) preserves generation progress across page reloads (`F5`) and enables customers to browse the menu while concepts render in the background.
- **Deterministic Confectionery Policy & Structural Physics Gate (OKF):** Rule-based evaluation of sponge load-bearing classes (`Class A / B / C`), tier stepping ratios, aspect ratios, and out-of-scope confectionery constraints prior to synthesis.
- **Decoupled Payment & Production State Machines:** Dynamic EMVCo VietQR generation with automated SePay Webhook verification (`Apikey` + atomic idempotency). Successful payment never auto-approves custom production; explicit Sales Staff (`NV-BH`) approval is mandatory.
- **VAT-Inclusive Pricing Standard (Decree 123/2020/NĐ-CP):** Unified 5-part pricing formula (`grand_total = cake_revenue - discount_amount + shipping_fee`) with informative 10% included VAT breakdown and free delivery parity (`<= 2.0 km`).

---

## 3. Repository Structure

```text
C1SE.81-Customcake-CAPSTONE1/
├── AI/                        # Dedicated AI Microservice (FastAPI :8001) — OKF, Vision, Synthesis, CLIP
├── BE_cakeAI/                 # Core Backend API (FastAPI :8000) — RBAC, Pricing, Orders, SePay Webhook
├── FE_cakeAI/                 # Storefront & 5-Actor Portals (Next.js 14 App Router :3000)
├── DATABASE/                  # PostgreSQL 16 + pgvector schema initialization & SQL artifacts
├── RAG_OKF/                   # Confectionery Knowledge Base & OKF Policy Specifications
├── docker-compose.prod.yml    # 6-container Production Stack (Caddy, FE, BE, AI, PostgreSQL, MinIO)
├── docker-compose.yml         # Local containerized development stack
├── Caddyfile                  # Reverse proxy & automatic Let's Encrypt TLS configuration
└── .env.prod.example          # Production environment variable template
```

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Konva.js (`react-konva`), Zustand |
| **Core Backend** | FastAPI, Python 3.11, Pydantic v2, Psycopg / SQLAlchemy, JWT + Google Identity Services (GIS), SMTP HTML Mailer |
| **AI Microservice** | FastAPI, `9Router` OpenAI-compatible Gateway, Vision & Image Synthesis Pipelines, CLIP Vector Embeddings, OKF Rule Engine |
| **Data & Storage** | PostgreSQL 16 + `pgvector` (17 normalized tables), MinIO S3 Object Storage |
| **Infrastructure** | Docker Compose, Caddy 2 (Automatic HTTPS), CloudFly Ubuntu 24.04 VPS |

---

## 5. Deployment & Local Setup

### 5.1 Production Deployment (Docker Compose + Caddy HTTPS)
1. Clone the repository and prepare the environment configuration:
   ```bash
   git clone https://github.com/Phuclacloi/C1SE.81-Customcake-CAPSTONE1.git
   cd C1SE.81-Customcake-CAPSTONE1
   cp .env.prod.example .env.prod
   ```
2. Populate `.env.prod` with your domain, PostgreSQL credentials, MinIO keys, JWT secret, SMTP settings, SePay webhook token, and `9Router` API key.
3. Build and launch all 6 services:
   ```bash
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
   ```

### 5.2 Local Development
- **Core Backend (`:8000`):**
  ```bash
  cd BE_cakeAI
  pip install -r requirements.txt
  uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
  ```
- **AI Microservice (`:8001`):**
  ```bash
  cd AI
  pip install -r requirements.txt
  uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
  ```
- **Frontend Web/PWA (`:3000`):**
  ```bash
  cd FE_cakeAI
  npm install
  npm run dev
  ```

---

## 6. Verification & Testing

- **Backend Automated Suite:**
  ```bash
  cd BE_cakeAI
  pytest
  ```
- **AI Service Specification & Policy Tests:**
  ```bash
  cd AI
  pytest
  ```
- **Frontend Static Type Verification:**
  ```bash
  cd FE_cakeAI
  npx tsc --noEmit
  ```
- **Interactive API Documentation:** Available at `/docs` (`https://customcakeai.store/docs`).

---

## 7. License & Academic Notice

Developed exclusively for academic capstone evaluation at **Duy Tan University — Capstone 1 (`C1SE.81`)**. All environment secrets and API credentials are excluded from version control via `.gitignore`.
