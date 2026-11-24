---
type: policy
id: OKF-POLICY-ZERO-CASHPULL
title: "Strict Zero Cash-Pull Policy & Food Safety Gate"
description: "Authoritative mandate prohibiting all money-pull, cash-roll, or currency-dispensing cake designs."
owner: "governance-foodsafety"
authority: "Mentor Huy Review Directive & Ministry of Health Food Safety Circular 30/2012/TT-BYT"
version: "2.0.0"
tags: [policy, food-safety, scope, legal, anti-hallucination]
effective_date: 2026-10-01T00:00:00Z
status: active
---

# STRICT ZERO CASH-PULL & CURRENCY DISPENSING POLICY

### 1. Authoritative Scope Invariant
CustomCakeAI Atelier is exclusively dedicated to **Haute Pâtisserie Artisanal Craftsmanship**. 
Under NO circumstances shall the system generate, accept, quote, approve, or bake any custom cake incorporating currency notes (real or replica banknotes), plastic cash rolls, money-pull boxes, spring-loaded money traps, or financial escrow mechanics.

### 2. Legal, Food Safety & Academic Rationale
1. **Biological & Microbial Food Safety Violation**: Circulated physical currency (polymer or paper) harbors up to 26,000 bacteria per square centimeter (including *E. coli*, *Staphylococcus aureus*, and fecal coliforms). Inserting mechanical dispensers or currency rolls into an edible confection violates Vietnamese Food Hygiene Regulations (Circular 30/2012/TT-BYT) and international HACCP standards.
2. **Academic & Mentor Huy Direction**: Mentor Huy's official review explicitly removed cash-pull / money-pull features to preserve project focus on Core AI innovation (Voice STT, 2D Canvas vector capture, multi-tier physical stability RQ3, and CLIP recommendation RQ2).
3. **Financial Regulatory Compliance**: Cash-pull mechanisms blur the boundary between culinary products and cash escrow/lottery activities.

### 3. Comprehensive Banned Keywords & Token Lexicon
The Police Chief Gateway must immediately intercept and reject any customer input, voice transcript, or prompt containing ANY of the following tokens (case-insensitive, normalized for accent and diacritics):
- Vietnamese: `rút tiền`, `rut tien`, `kéo tiền`, `keo tien`, `hộp tiền`, `hop tien`, `bắn tiền`, `ban tien`, `tiền polime`, `tien polime`, `tiền mặt`, `tien mat`, `tiền thật`, `tien that`, `tiền rút ruột`, `tien rut ruot`, `tiền cuộn`, `tien cuon`, `dây tiền`, `day tien`
- English: `cash pull`, `money pull`, `money roll`, `cash roll`, `money dispenser`, `banknote cake`, `cash box cake`

### 4. Mandatory Rejection Action & Client Message
When intercepted:
1. **Zero LLM Tokens Consumed**: Do NOT forward the request to Gemini or external LLMs.
2. **Deterministic Response**: Return HTTP 400 / Status 0 with standardized notification:
   > *"Tiệm bánh nghệ nhân CustomCakeAI tuân thủ nghiêm ngặt chuẩn vệ sinh an toàn thực phẩm HACCP và định hướng nghệ thuật thủ công cao cấp, do đó tuyệt đối từ chối các dòng bánh tích hợp tiền mặt/rút tiền. Quý khách vui lòng chọn các phong cách trang trí nghệ thuật bằng bơ Pháp, hoa kem Lambeth, ruy băng lụa hoặc vương miện hoàng gia."*
