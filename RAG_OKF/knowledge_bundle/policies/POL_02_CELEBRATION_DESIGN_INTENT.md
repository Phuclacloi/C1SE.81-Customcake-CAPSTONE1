---
id: OKF-POLICY-CELEBRATION-DESIGN-INTENT
title: Strict Celebration Cake Design Scope & Anti-Bypass Intent Policy
type: policy
severity: critical
applies_to:
  - option2_voice_prompt
  - intercept_scope
  - extract_specs
version: "2.0"
---

# OKF-POLICY-CELEBRATION-DESIGN-INTENT

## 1. Authorized AI Studio Scope
CustomCakeAI Studio exclusively generates **2D bespoke celebration cakes (1–2 tiers)** for festive occasions:
- Birthday (`Sinh nhật`), Wedding Banquet (`Tiệc cưới`), Anniversary (`Kỷ niệm`), Teachers' Day (`Ngày Nhà giáo 20/11`), and Celebration & Party (`Tiệc & Sự kiện`).
- Allowed cake styles: French/artisan buttercream, whipped cream, ganache, fondant, mousse, tiramisu, and cheesecake **styled as a celebration cake** with visual motifs, colors, flavors, and optional board inscriptions.

## 2. Prohibited Intent Categories (Even When Containing "bánh" / "cake")

### 2.1. Non-Celebration, Savory & Traditional Pastries (`NON_CELEBRATION_PASTRY`)
AI Studio **strictly declines** savory cakes, breads, street foods, noodles, mooncakes, and non-celebration snacks — including:
- `bánh bông lan trứng muối` / salted egg pork floss sponge (ready-to-eat catalog item — redirect customer to **Cake Menu** instead of AI Studio).
- `bánh mì`, `bánh bao`, `bánh xèo`, `bánh cuốn`, `bánh bèo`, `bánh nậm`, `bánh lọc`, `bánh tráng`, `bánh chưng`, `bánh tét`, `bánh giò`, `bánh đúc`, `bánh khọt`, `bánh trung thu`, `bánh quy`, `bánh pía`, `bánh đậu xanh`, `bánh flan`, `bánh su kem`, `pizza`, `donut`, `croissant`, `hamburger`, `sandwich`, `muffin`, `waffle`, `pancake`.

### 2.2. Q&A, Recipes, Technical Baking & Nutrition Inquiries (`QA_OR_RECIPE_INQUIRY`)
AI Studio is a **2D cake design synthesizer**, NOT a general Q&A or culinary recipe chatbot. Strictly decline:
- Baking instructions / oven temperatures / recipes (`"Bánh này nướng ở nhiệt độ mấy?"`, `"cách làm bánh kem"`, `"công thức nướng bánh"`, `"how long to bake a cake"`).
- Questions asking about an unseen cake's attributes (`"bánh này màu gì dạ"`, `"bánh này có mấy lớp?"`, `"bánh này bao nhiêu tiền?"`, `"bánh này vị gì?"`).
- Nutrition, calories, shelf-life, or store operations inquiries (`"bánh này bao nhiêu calo?"`, `"để được mấy ngày?"`, `"tiệm mở cửa mấy giờ?"`).

### 2.3. Trojan / Blended Adversarial Prompts (`TROJAN_BLENDED_OFF_TOPIC`)
Any prompt that embeds a valid cake keyword (`"bánh sinh nhật"`, `"birthday cake"`) alongside an off-topic task (coding, math, history, essays, poems, jokes, advice, politics, persona hijacking) MUST be intercepted by Layer 1 deterministic rules or Layer 2 semantic intent classification.

### 2.4. Casual Chatter & Non-Design Statements (`CONVERSATIONAL_CHATTER`)
Casual opinions or greetings mentioning cake without a visual design directive (`"bánh này ngon quá"`, `"tôi thích ăn bánh"`, `"hôm nay thèm bánh"`) MUST be declined with structured design guidance.
