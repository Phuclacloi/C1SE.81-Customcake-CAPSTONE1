# CUSTOMCAKEAI (C1SE.81) — DAILY CHANGELOG & ARCHITECTURE HANDOVER
**Release / Branch Target**: `customcakeAI_1.5`  
**Date**: November 20, 2026  
**Author**: NguyenHuuPhuc <huuking439@gmail.com>  
**Status**: Completed, Verified & Shipped  

---

## Executive Summary
On November 20, 2026, the CustomCakeAI engineering team achieved full-stack milestone release **`customcakeAI_1.5`**, consolidating all subsystems—AI Microservice (`CODE/AI`), FastAPI Backend Core (`CODE/BE_cakeAI_1.0`), Next.js 14 Frontend Client & Operational Boards (`CODE/FE_cakeAI_1.0`), and PostgreSQL 16 Relational Database (`DATABASE/`)—into a single unified release branch without fragmented sub-branching.

This release integrates end-to-end Quality Assurance (QA) inspection workflows, MIME Content-ID (CID) inline photo delivery for Gmail/email clients, dynamic Da Nang English geocoding, Google Maps iframe pinpoint accuracy, client-side vector jsPDF invoice downloads, real PostgreSQL inspection persistence, and complete removal of all remaining mock texts across the Decorator station.

---

## Key Achievements & Technical Deliverables

### 1. MIME CID Inline Attachments for Email QA Proof (`mail_service.py`)
- **MIME Multipart/Related Architecture**:
  - Implemented RFC 5322 & RFC 2046 compliant email packaging using `email.mime.multipart.MIMEMultipart('related')`.
  - Decorated QA evidence photos (cake finished decoration + sealed packaging box) with deterministic `Content-ID: <qa_cake_pic>` and `Content-ID: <qa_box_pic>`.
  - Added header `Content-Disposition: inline; filename="..."` with automatic MIME subtype detection (image/png, image/jpeg, image/webp, image/gif) via magic bytes analysis.
- **Gmail & Outlook Native Rendering**:
  - Eliminates "broken external image" placeholders and browser security blocks in major email providers.
  - Cinema ticket HTML template seamlessly references embedded images via `cid:qa_cake_pic` and `cid:qa_box_pic`.
- **Test Coverage**: 9/9 automated tests passing in `tests/test_mail_service_qa_cid.py`.

### 2. Decorator QA Real Upload & PostgreSQL Persistence (`decorator.py`)
- **Dual-Photo QA Workflow**:
  - Created real multipart file upload endpoint `POST /api/v1/decorator/upload-qa-image` handling both direct binary uploads and base64 payloads with SHA-256 collision-resistant disk persistence (`storage/uploads/qa/`).
  - Added endpoint `POST /api/v1/decorator/submit-qa` supporting lookups by both `production_task_id` (UUID) and human-readable `order_code` (e.g., `CAKE-20261023-D994`).
- **Relational Storage**:
  - Successfully writes verification records to PostgreSQL table `qa_inspections` (`inspection_id`, `production_task_id`, `cake_pic`, `box_pic`, `inspected_at`, `notes`).
  - Atomically transitions production task state to `READY_FOR_HANDOFF` and triggers real-time status propagation.

### 3. Dynamic Da Nang Geocoding & English Address Normalization (`api/places/route.ts`)
- **Strict Da Nang Boundaries**:
  - Implemented localized bounding box filtering for Da Nang metropolitan districts: Hai Chau, Thanh Khe, Son Tra, Ngu Hanh Son, Lien Chieu, Cam Le, and Hoa Vang.
  - Normalized all geocoded address components to 100% pure English (e.g., "Hai Chau District, Da Nang City, Vietnam").
  - Prevents third-party browser auto-translation corruption and maintains international typography standards.

### 4. Google Maps Iframe Pinpoint Accuracy
- **Elimination of `&iwloc=B` Surcharge**:
  - Removed Google Maps iframe URL parameter `&iwloc=B` to suppress the obtrusive default bubble popup.
  - Ensures clean visual centering and precise pin placement for both customer delivery target coordinates and Atelier boutique store pickup (`15.9753, 108.2524`).

### 5. Client-Side Vector jsPDF Invoice Download (`Checkout/index.tsx`)
- **Vector PDF Generation**:
  - Integrated `jspdf` library for instant, client-side, high-resolution invoice downloading.
  - Formats all transaction details including Order Code, 4-Part Pricing Matrix items, 10% VAT compliance breakdown, shipping fee tier, and VietQR validation metadata.
  - Direct download triggers on checkout completion without requiring server-side rendering overhead.

### 6. Decorator QA Station Mock Text Elimination (`QaStation.tsx`, `QaModal.tsx`)
- **Zero Mock Text In Production**:
  - Purged 5 legacy placeholder strings and hard-coded demonstration values from `src/components/Decorator/QaStation.tsx` and `QaModal.tsx`.
  - Wired live reactive data hooks directly from `decoratorService.ts` to backend endpoints.

### 7. PostgreSQL 16 Verified Database Export
- **Clean Relational Snapshot**:
  - Exported verified PostgreSQL 16 database dump to `DATABASE/customcakeai_db_20261120_customcake_1.5.sql` and `CODE/BE_cakeAI_1.0/database/customcakeai_db_20261120_customcake_1.5.sql`.
  - Retains 17 base tables + 1 view, with active seed data for 105 catalog cakes, 4-part pricing matrix tiers, and live inspection logs.

### 8. Standardized 10% VAT-Inclusive Retail Pricing (Phương Án 1 — B2C Chuẩn Việt Nam)
- **Financial Architecture**:
  - Listed cake prices and subtotals already include 10% VAT. No additive +10% tax surcharge is added on top (`grand_total = taxable_gross + shipping_fee`).
  - Informative included VAT breakdown: `included_vat = round(taxable_gross - (taxable_gross / 1.1))` (i.e. `taxable_gross * 10 / 110`).
  - Synchronized across Cart, Checkout, Studio preview & payment modal, Track badge (`Included ({vat} VND)`), Sales Counter Cashier POS (`<= 2.0 km` free delivery rule + included VAT breakdown), Admin Revenue settled order breakdown (`Subtotal + Delivery - Discount = Net Settled`), and Email transaction notifications.
  - Reconciled all 136/136 orders (100%) and 114/114 payments (100%) in PostgreSQL database to ensure absolute historical consistency.

---

## Verification & Test Results
- **Backend Test Suite**:
  - `tests/test_admin_ai_studio.py`: 4/4 PASSED
  - `tests/test_checkout_shipping_fee.py`: 9/9 PASSED
  - `tests/test_counter_pos_flows.py`: 1/1 PASSED
  - `tests/test_decorator_qa_upload.py`: 3/3 PASSED
  - `tests/test_dual_track_fulfillment_e2e.py`: 1/1 PASSED
  - `tests/test_end_user_experience.py`: 1/1 PASSED
  - `tests/test_eval_metrics.py`: 7/7 PASSED
  - `tests/test_live_sales_indexing.py`: 1/1 PASSED
  - `tests/test_mail_service_qa_cid.py`: 9/9 PASSED
  - `tests/test_menu_order_e2e_flows.py`: 5/5 PASSED
  - `tests/test_pricing_and_accessories_addresses.py`: 12/12 PASSED
  - `tests/test_qa_photo_resilience.py`: 5/5 PASSED
  - `tests/test_recommendation_api.py`: 6/6 PASSED
  - `tests/test_recommendation_service.py`: 10/10 PASSED
  - `tests/test_sales_pricing.py`: 4/4 PASSED
  - `tests/test_scenario1_consolidated_fulfillment.py`: 1/1 PASSED
  - `tests/test_sketch_gateway.py`: 3/3 PASSED
  - `tests/test_spec_extractor_parity.py`: 17/17 PASSED
  - `tests/test_voice_acceptance_criteria.py`: 5/5 PASSED
  - **Total automated test pass**: 104/104 (100%) automated backend tests PASSED.
- **Frontend Compiler**:
  - `npx tsc --noEmit`: 0 errors, completely clean build.
- **Git Commits & Branch**:
  - Unified branch: `customcakeAI_1.5`
  - Author: NguyenHuuPhuc <huuking439@gmail.com>
