# CustomCakeAI — Full-Stack Monorepo (`customecakeAI_exceptAdmin`)

Đề tài tốt nghiệp Kỹ nghệ phần mềm: **Hệ thống cá nhân hóa bánh kem nghệ nhân ứng dụng Trí tuệ Nhân tạo đa phương thức (CustomCakeAI)**.  
Mã đề tài: **C1SE.81** | ĐH Duy Tân | GVHD: **ThS. Nguyễn Đăng Quang Huy**.

---

## 🎭 Completed Actors Scope (`customecakeAI_exceptAdmin`)

Nhánh **`customecakeAI_exceptAdmin`** đánh dấu mốc hoàn thành toàn diện **4 Actors tác nghiệp trọng tâm** của hệ thống CustomCakeAI (chưa bao gồm phân hệ Quản trị viên cao cấp ADMIN):

1. **Customer (Khách hàng)**:
   - **Dual-Path AI Studio**: Option 1 (Tùy biến 3NF thông số kỹ thuật cốt bánh, kem phủ, tầng lớp) & Option 2 (Phác thảo Canvas / Giọng nói Whisper 16kHz & Text Prompt).
   - **AI Concept Diffusion**: Trực quan hóa bản vẽ thiết kế 2D Haute Pâtisserie đồng bộ MinIO S3.
   - **Storefront & Catalog**: Danh mục bánh nghệ nhân, giỏ hàng, thông tin giao hàng OSRM.
   - **Web Checkout & VietQR**: Thanh toán động NAPAS 247 qua SePay (hỗ trợ chế độ test 2.000 VNĐ).
   - **Order Tracking**: Theo dõi hành trình đơn hàng thời gian thực qua mã tra cứu.

2. **Sales Staff (NV-BH - Merged Consultant & Sales)**:
   - **Custom Order Approval Queue**: Danh sách duyệt đơn hàng tùy biến theo cơ chế FIFO.
   - **Feasibility Review Station**: Trạm thẩm định khả thi vật lý (RQ3), tính toán giá 5 thành phần động, kiểm tra công suất lò, duyệt/từ chối/yêu cầu khách điều chỉnh.
   - **Counter POS**: Bán lẻ trực tiếp tại quầy và ghi nhận doanh thu tức thời.
   - **Customer CRM & Remittance**: Quản lý lịch sử khách hàng và bàn giao đơn hàng / đối soát tiền mặt.

3. **Kitchen Staff (NV-BEP)**:
   - **Kitchen Task Board**: Bảng nhiệm vụ làm bánh theo thời gian thực (Cốt bánh, Nướng bánh, Xếp tầng).
   - **Sponge Detail Protocol**: Hướng dẫn thông số nhiệt độ nướng, độ ẩm, và xác nhận hoàn thành cốt bánh chuyển giao bộ phận Decorator.

4. **Decorator (NV-DECOR)**:
   - **Decor Task Board**: Trạm trang trí bánh kem theo concept 2D khách hàng đã duyệt.
   - **QA Photo Evidence**: Giao thức bắt buộc chụp 2 góc ảnh kiểm định chất lượng (QA) trước khi cho phép đóng hộp và bàn giao vận chuyển.

---

## 📂 Cấu trúc Thư mục Hệ thống (`CODE/`)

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
│   │   ├── api/v1/     # Actor Endpoints (Client, Sales, Kitchen, Decorator) + Webhook SePay
│   │   ├── core/       # PostgreSQL 16 3NF Connection Pool, JWT RBAC, Security
│   │   ├── models/     # 15 Bảng 3NF Object Models
│   │   ├── schemas/    # Pydantic V2 Request & Response Envelopes
│   │   └── services/   # Pricing 5-Part Service, SePay VietQR, Audio Pipeline
│   └── tests/          # Integration & Attribution Test Suites (100% Pass)
│
└── FE_cakeAI_1.0/      # Next.js 14 Frontend Web App (Port 3000)
    ├── src/
    │   ├── app/        # App Router 100% English (storefront, studio, cart, checkout, sales, kitchen, decorator)
    │   ├── components/ # Actor-First Components (Client, Sales, Kitchen, Decorator)
    │   ├── layouts/    # Specialized Role Layouts & Workstations
    │   ├── stores/     # Zustand State Management (authStore, staffAuthStore, cartStore, orderStore, cakeStudioStore)
    │   └── types/      # Strict TypeScript Contract Definitions
    └── public/         # High-resolution Media Assets & Interactive Architecture Diagrams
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
* **Actor-First RBAC:** Khách hàng (Customer), Nhân viên Bán hàng (Sales Staff NV-BH), Nhân viên Bếp (Kitchen Staff NV-BEP), Thợ trang trí (Decorator NV-DECOR).
* **Payment State Machine:** Quét mã VietQR SePay Webhook ➔ Trạng thái `PAID_PENDING_APPROVAL` (Bắt buộc Sales Staff duyệt trước khi vào lò `IN_PRODUCTION`).
* **Zero Cash-Pull Policy:** Bộ lọc OKF Gate tự động phát hiện và từ chối các yêu cầu vi phạm an toàn thực phẩm.
