# CustomCakeAI — Full-Stack Monorepo (`customecakeAI_userfull`)

Đề tài tốt nghiệp Kỹ nghệ phần mềm: **Hệ thống cá nhân hóa bánh kem nghệ nhân ứng dụng Trí tuệ Nhân tạo đa phương thức (CustomCakeAI)**.  
Mã đề tài: **C1SE.81** | ĐH Duy Tân | GVHD: **ThS. Nguyễn Đăng Quang Huy**.

---

## 📂 Cấu trúc Thư mục Hệ thống (`CODE/`)

Nhánh `customecakeAI_userfull` tích hợp đồng bộ đầy đủ **cả 3 dịch vụ trọng tâm** của toàn hệ sinh thái CustomCakeAI:

```
CODE/
├── AI/                 # AI Microservice chuyên biệt (Port 8001)
│   ├── app/
│   │   ├── api/v1/     # OKF Scope Interception, RQ3 Physics Feasibility, Gemini Concept Diffusion
│   │   ├── core/       # OKF Police Chief Engine & Grounding Invariants
│   │   └── services/   # Gemini Synthesis Service (9router Proxy :20128) & MinIO S3 Media
│   └── main.py
│
├── BE_cakeAI_1.0/      # Core Backend FastAPI MVC (Port 8000)
│   ├── app/
│   │   ├── api/v1/     # 5 Actor Portals (Customer, Sales, Kitchen, Decorator, Admin) + Webhook
│   │   ├── core/       # PostgreSQL 16 3NF Connection Pool, JWT RBAC, Security
│   │   ├── models/     # 15 Bảng 3NF Object Models
│   │   ├── schemas/    # Pydantic V2 Request & Response Envelopes
│   │   └── services/   # SePay VietQR NAPAS 247, PhoWhisper 16kHz Audio Pipeline
│   └── tests/          # Integration & Attribution Test Suites (100% Pass)
│
└── FE_cakeAI_1.0/      # Next.js 14 Frontend Web App (Port 3000)
    ├── src/
    │   ├── app/        # App Router 100% English (storefront, studio, cart, checkout, sales, kitchen, decorator, admin)
    │   ├── components/ # Actor-First Components (Client, Sales, Kitchen, Decorator, Admin)
    │   ├── layouts/    # Specialized Role Layouts & Portals
    │   ├── stores/     # Zustand State Management (authStore, cartStore, orderStore, cakeStudioStore)
    │   └── types/      # Strict TypeScript Contract Definitions
    └── public/         # High-resolution Media Assets & C4/Chen ERD Interactive Architecture Diagrams
```

---

## 🚀 Hướng dẫn Khởi chạy Cục bộ

### 1. Dịch vụ Hạ tầng
* **PostgreSQL 16:** Port `5432` (Database: `customcakeai_db`).
* **MinIO S3 Object Storage:** Port `9000` (API), `9001` (Console WebUI).
* **9router LLM Proxy:** Port `20128` (Cung cấp `ag/gemini-3.8-flash-high` & `ag/gemini-3.1-flash-image`).

### 2. Dịch vụ AI Microservice (Port 8001)
```bash
cd CODE/AI
uvicorn app.main:app --host 127.0.0.1 --port 8001
```

### 3. Dịch vụ Core Backend (Port 8000)
```bash
cd CODE/BE_cakeAI_1.0
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 4. Dịch vụ Frontend Next.js (Port 3000)
```bash
cd CODE/FE_cakeAI_1.0
npm install
npm run dev
```

---

## 🔒 Quy chuẩn Kỹ thuật
* **100% Full English UI & Code:** Tuyệt đối không để lọt tiếng Việt trong route, nhãn giao diện hoặc nút bấm.
* **Actor-First RBAC 5 Roles:** Customer (Khách hàng), Sales Staff (NV-BH), Kitchen Staff (NV-BEP), Decorator (NV-DECOR), Admin (ADMIN).
* **Payment State Machine:** Quét mã VietQR SePay Webhook ➔ Trạng thái `PAID_PENDING_APPROVAL` (Bắt buộc Sales Staff duyệt trước khi vào lò `IN_PRODUCTION`).
* **Zero Cash-Pull Policy:** Bộ lọc OKF Gate tự động phát hiện và từ chối các yêu cầu vi phạm an toàn thực phẩm.
