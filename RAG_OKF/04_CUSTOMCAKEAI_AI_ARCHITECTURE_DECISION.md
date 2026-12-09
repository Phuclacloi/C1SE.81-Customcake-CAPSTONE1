# CUSTOMCAKEAI HYBRID AI ARCHITECTURE & TECHNOLOGY SELECTION DECISION
## Architecture Decision Record (ADR) — Version 2.0 (Sprint 3 / Week 10)

---

## 1. EXECUTIVE CONTEXT & ARCHITECTURAL PROBLEM STATEMENT

CustomCakeAI is an artisanal custom cake eCommerce platform deploying experimental Artificial Intelligence across two dual customer creation paths:
* **Studio Option 1 (Voice & Conversational Form)**: The customer speaks in Vietnamese or fills structured parameters; the system performs Speech-to-Text (STT), extracts structured culinary parameters, validates physical feasibility, and synthesizes an artisanal 2D concept render.
* **Studio Option 2 (2D Freehand Interactive Canvas Sketch)**: The customer sketches tiers, piping ribbons, and color washes directly on a 2D HTML5 Konva canvas; the system captures vector coordinates and color palettes (JSONB), normalizes line art, and tasks generative AI to render a photorealistic 2D artisan pastry concept.

### The Engineering Challenge
Directly passing ungrounded customer inputs or raw canvas sketches to a commercial foundation LLM leads to catastrophic failures:
1. **Hallucination of Impossible Physics**: Generating top-heavy multi-tier cakes that collapse in reality (violating RQ3).
2. **Catalog & Inventory Disconnect**: Recommending ingredients, accessories, or color schemes not supported by the local atelier.
3. **Severe Resource Contention**: Heavy neural networks (ASR, image synthesis, vector embeddings) running inside the main transactional web server crash order processing threads and block incoming SePay VietQR payment webhooks.

---

## 2. COMPREHENSIVE CURRENT STATE VS. TARGET STATE GAP ANALYSIS

```
┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│                                CURRENT STATE INVENTORY                                        │
├───────────────────────────────┬───────────────────────────────┬───────────────────────────────┤
│ Core MVC Backend (FastAPI)    │ PostgreSQL 16 3NF Database    │ Frontend Storefront & Studio  │
│ • Port 8000 Operational       │ • Port 5432 Operational       │ • Port 3000 Next.js 14        │
│ • 15 Models, Schemas, Routers │ • 15 Tables Migrated & Seeded │ • Storefront, Checkout, Track │
│ • SePay VietQR Webhook LIVE   │ • pgvector extension loaded   │ • Dual-Path Studio Prototype  │
│ • MinIO S3 (Port 9000/9001)   │ • 5 Canonical Actor Accounts  │ • SePay Live Polling (1.5s)   │
└───────────────────────────────┴───────────────────────────────┴───────────────────────────────┘

                                            │
                                  GAP BRIDGING VECTOR
                                            │
                                            ▼

┌───────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   TARGET STATE TO BUILD                                       │
├───────────────────────────────┬───────────────────────────────┬───────────────────────────────┤
│ Dedicated AI Microservice     │ OKF Knowledge Repository      │ Integrated Multimodal Studio  │
│ • `CODE/AI` (FastAPI / 8001)  │ • `RAG_OKF/knowledge_bundle/` │ • Option 1: PhoWhisper STT    │
│ • Decoupled from Core BE      │ • Strict Git-Audited Markdown │ • Option 2: Konva JSONB Sync  │
│ • Interfaced to 9router 20128 │ • Zero Cash-Pull Policy Lock  │ • Feasibility Engine (RQ3)    │
│ • CLIP Embeddings & Search    │ • Physical Stability Formulas │ • MinIO S3 Image Persistence  │
└───────────────────────────────┴───────────────────────────────┴───────────────────────────────┘
```

---

## 3. KEY ARCHITECTURAL DECISIONS & TECHNOLOGY SELECTION

### Decision 1: Decoupled AI Microservice (`CODE/AI` on Port 8001)
* **Decision**: Separate all AI processing (PhoWhisper STT, Gemini LLM prompt conditioning, CLIP similarity matching) into an independent Python microservice (`CODE/AI`) listening on port `8001`. The Core Business Backend (`CODE/BE_cakeAI_1.0` on port `8000`) communicates with the AI service exclusively via internal RESTful HTTP contracts.
* **Justification**:
  1. *Resource Isolation & OOM Protection*: PyTorch neural models, Sentence-Transformers, and audio tensors consume gigabytes of RAM. If an AI worker runs out of memory (OOM), it must NEVER crash the transactional API server handling customer checkouts or SePay banking webhooks.
  2. *Timeout Decoupling*: Audio transcription and generative rendering can take 4–12 seconds. Isolating them behind asynchronous task queues or decoupled microservices prevents exhausting Uvicorn thread pools on port 8000.
  3. *Independent Scaling*: The AI microservice can be relocated to a dedicated GPU server in production without modifying a single line of business logic in the Core Backend.

---

### Decision 2: Local 9router Proxy (`http://127.0.0.1:20128/v1`) with `ag/gemini-3.8-flash-high`
* **Decision**: Orchestrate LLM reasoning and prompt synthesis through the user's active local **9router** proxy at port `20128`, targeting `ag/gemini-3.8-flash-high`.
* **Justification**:
  1. Utilizes high-performance Google Gemini 3.8 Flash High architecture for exceptional spatial and visual prompt conditioning.
  2. The local 9router proxy provides unified endpoint telemetry, token caching, and automated request retry without exposing confidential internal API keys to external platforms.

---

### Decision 3: Hybrid Knowledge Store — PostgreSQL `pgvector` + GitOps OKF
* **Decision**:
  1. Use **OKF (Open Knowledge Format)** Markdown files for all deterministic constraints: pricing formulas, physical tier limits (RQ3), kitchen safety rules, and zero cash-pull policies.
  2. Use **PostgreSQL 16 `pgvector`** as the primary vector store for catalog cake embeddings (512D) and historical design similarity (RQ2).
  3. Use **ChromaDB** exclusively as a local scratchpad inside `CODE/AI` for experimental R&D.
* **Justification**:
  1. Eliminates vector math hallucination for commercial and structural invariants.
  2. Leverages PostgreSQL's existing ACID transaction boundary: a single SQL query can filter `WHERE is_available = TRUE AND category = 'SIGNATURE_VELVET'` and order by `embedding <-> query_vector LIMIT 5`.

---

### Decision 4: Speech-to-Text with PhoWhisper (`vinai/phowhisper-small`)
* **Decision**: Adopt VinAI's `phowhisper-small` running locally on CPU/CUDA as the dedicated Vietnamese speech recognition engine for Studio Option 1.
* **Justification**:
  1. Outperforms generic OpenAI Whisper on accented Vietnamese dialects, culinary terms (*"bông lan"*, *"trứng muối"*, *"kem bơ"*), and numbers (*"mười sáu cen-ti-mét"*).
  2. Directly satisfies Research Question 1 (RQ1: Target $\text{WER} \le 15\%$).

---

## 4. END-TO-END DUAL-PATH STUDIO SYNTHESIS WORKFLOWS

### 4.1. Option 1 Workflow: Voice / Conversational Form Path
```
1. Customer speaks: "Tôi muốn đặt bánh sinh nhật 2 tầng màu hồng pastel vị socola Valrhona..."
2. Frontend records audio (WAV/WebM) ──► POST http://127.0.0.1:8001/api/v1/ai/stt
3. PhoWhisper transcribes audio ──► Raw Vietnamese Text
4. AI Service runs Intelligent Router:
   a. Check Prohibited Scope: Zero Cash-Pull? PASS.
   b. Extract Structured Entities: { tiers: 2, flavor: "Valrhona Chocolate", color: "Pastel Pink" }
   c. Consult OKF Physics: Tier 1 min 20cm, Tier 2 max 16cm. Dowel required = TRUE.
   d. Consult RAG (pgvector): Retrieve Top-3 pastel pink chocolate tiered cakes.
5. Prompt Synthesis Engine constructs ground-truth prompt for Gemini 3.8 Flash High (port 20128).
6. Gemini synthesizes 2D concept render ──► Saved to MinIO S3 (`customcakeai-media`).
7. Returns `concept_img_url`, calculated feasibility score, and 5-part price estimate.
```

### 4.2. Option 2 Workflow: 2D Freehand Canvas Sketch Path
```
1. Customer draws freehand on HTML5 Konva Canvas (2D cake tier outlines, candle toppers, ribbon piping).
2. Canvas exports vector state (JSONB) + high-res line-art snapshot (PNG).
3. Frontend sends JSONB + PNG ──► POST http://127.0.0.1:8001/api/v1/ai/sketch-to-concept
4. AI Service analyzes canvas coordinates:
   a. Tier bounding boxes: Calculates tier diameter ratios and aspect ratio.
   b. OKF Feasibility Engine: Verifies structural stability (RQ3).
   c. Palette Extraction: Identifies dominant RGB/Hex colors from user brush strokes.
5. Multimodal Conditioned Prompt sent to Gemini 3.8 Flash High via 9router proxy.
6. Gemini paints, shades, and renders realistic artisan cake ──► Pushed to MinIO S3.
7. System runs CLIP visual vector search against catalog ──► Suggests Top-5 matching real cakes (RQ2).
```

---

## 5. RESEARCH QUESTION (RQ1–RQ5) SCIENTIFIC TRACEABILITY MATRIX

| Research Question | Scientific Objective | Engineering Implementation | Acceptance Metric / Benchmark |
| :--- | :--- | :--- | :--- |
| **RQ1 (Speech / NLP)** | Accurate Vietnamese culinary parameter extraction from speech. | `CODE/AI` PhoWhisper-small pipeline + Vietnamese culinary lexicon. | $\text{Word Error Rate (WER)} \le 15\%$ across 50 regional audio samples. |
| **RQ2 (Recommendation)** | Cross-modal aesthetic similarity and catalog suggestion. | CLIP ViT-B/32 or BAAI embeddings + PostgreSQL `pgvector`. | $\text{Recall@5} \ge 80\%$, MRR $\ge 0.70$ over test catalog queries. |
| **RQ3 (Feasibility)** | Physical and structural validation of multi-tier cake stability. | OKF Physics Invariants + `FeasibilityRuleEngine` decision matrix. | $F_1\text{-score} \ge 90\%$ over 100 annotated ground-truth benchmark cases. |
| **RQ4 (UX / Dual-Path)** | Usability and task completion for Dual-Path Custom Studio. | Next.js 14 Responsive Studio (Option 1 Voice vs Option 2 Canvas). | System Usability Scale ($\text{SUS}) \ge 80/100$, completion rate $\ge 90\%$. |
| **RQ5 (Performance)** | System responsiveness under decoupled microservice architecture. | Decoupled port mapping (BE 8000, AI 8001, MinIO 9000, PG 5432). | SePay webhook $< 1.0\text{s}$, AI generation $< 15.0\text{s}$ under load. |
