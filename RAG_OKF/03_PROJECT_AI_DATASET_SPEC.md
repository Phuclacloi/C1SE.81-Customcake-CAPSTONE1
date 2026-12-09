# CUSTOMCAKEAI DOMAIN AI DATASET SPECIFICATION & VERSIONING
## Multimodal Data Engineering, Quality Cleansing, and Ingestion Pipeline

---

## 1. THE NON-DESTRUCTIVE DATASET EVOLUTION PRINCIPLE

A fundamental flaw in naive machine learning workflows is **blind data overwriting**. When an updated dataset is released, inexperienced teams frequently drop existing tables or overwrite previous corpora. 

In enterprise and academic software engineering, this causes catastrophic failure:
1. **Loss of Historical Baseline**: Past experimental results (e.g., RQ1 PhoWhisper Word Error Rate, RQ3 Feasibility F1-score) become unrepeatable and scientifically untraceable if the underlying benchmark dataset was mutated or purged.
2. **Regression of Foundational Capabilities**: Fine distinctions, edge cases, and hard-won negative examples from earlier iterations are wiped out.

### 1.1. The "2025 vs. 2026 Law" Analogy
Consider the amendment of national statutory laws: When a parliament issues the *Commercial Code of 2026*, they do not burn the archives of the *Commercial Code of 2025*. Instead, the 2025 statute remains the permanent, cited historical foundation. The 2026 code defines explicit amendments, versioned supersessions, and refined clauses, referencing the 2025 baseline.

In **CustomCakeAI**, our AI dataset architecture strictly enforces **Immutable Versioned Deltas**:
* **Version 1.0 (Pre-Review Baseline / September 2026)**: Preserved permanently as the benchmark baseline.
* **Version 1.1 (Mentor Huy Feedback Integration / October 2026)**: Merged consultant into sales, locked 5 canonical actors, established strict zero cash-pull boundary.
* **Version 2.0 (Active Production Ingestion / Sprint 3 Backend)**: Dual-path multimodal datasets conditioned for Gemini 3.8 Flash High synthesis and CLIP image retrieval.

---

## 2. THE MULTI-STAGE DATA CURATION & CLEANSING PIPELINE
### *"The Dirty Water Filtration Engine"*

Raw incoming data—whether gathered from web harvesting, customer voice transcripts, baker handwritten recipe notebooks, or canvas sketches—is inherently noisy ("dirty water"). Feeding dirty data directly into vector embeddings or LLM contexts poisons the generative output.

Every data entity in CustomCakeAI must traverse four sequential filtration membranes:

```
[ RAW INPUT SOURCE ]
(Handwritten notes, customer voice transcripts, uncurated Pinterest cake photos)
   │
   ▼
[ MEMBRANE 1: SYNTACTIC & ENCODING CLEANSING ]
• Enforce strict UTF-8 with Unicode NFC normalization (eliminates broken Vietnamese diacritics).
• Strip control characters, HTML tags, broken OCR glyphs, and duplicate whitespace.
• Normalize phone numbers, currencies (VND), and dimensional units (cm, mm, inches -> standard cm).
   │
   ▼
[ MEMBRANE 2: STRUCTURAL DOMAIN VALIDATION (RQ3) ]
• Check dimensional plausibility: diameter between 10.0 cm and 45.0 cm; tiers between 1 and 4.
• Reject physically impossible combinations (e.g., 4 tiers on an 8cm base).
• Annotate structural attributes: sponge density class, cream load capacity, dowel requirements.
   │
   ▼
[ MEMBRANE 3: SAFETY & POLICY BOUNDARY FILTRATION ]
• Scans for and immediately quarantines prohibited scope: cash-pull, money rolls, gambling motifs.
• Strips copyrighted characters (e.g., unlicensed Disney/Marvel trademarks) or converts them 
  to artisanal inspired motifs ("Bespoke Princess Tiara").
• Validates food safety and allergen disclaimers.
   │
   ▼
[ MEMBRANE 4: MULTIMODAL ENRICHMENT & METADATA BINDING ]
• Image processing: resize to normalized 512x512 / 1024x1024, strip EXIF metadata, convert to WebP.
• Generate Dense Visual Embeddings (CLIP ViT-B/32 or BAAI 512D vector).
• Store image binary in MinIO S3 (`customcakeai-media`), register UUID record in PostgreSQL 16 3NF.
   │
   ▼
[ PRISTINE CURATED KNOWLEDGE STORE ]
(Ready for OKF Markdown indexing or Vector Database pgvector retrieval)
```

---

## 3. MULTIMODAL DATASET TAXONOMY & SCHEMAS

The CustomCakeAI AI system operates over three unified, interlinked dataset tiers:

```
┌────────────────────────────────────────────────────────────────────────┐
│               CUSTOMCAKEAI MULTIMODAL DATASET TIERS                    │
├────────────────────────────────────────────────────────────────────────┤
│ TIER A: 2D Artisanal Cake Visual Catalog (RQ2 Recommendation Engine)   │
│ • High-resolution normalized artisanal cake renders and real bakes.   │
│ • Dense 512D CLIP vectors stored in PostgreSQL 16 `pgvector`.          │
├────────────────────────────────────────────────────────────────────────┤
│ TIER B: Physical Invariant & Feasibility Benchmark (RQ3 Engine)        │
│ • 100 meticulously annotated ground-truth test cases for stability.   │
│ • Labeled binary class (1 = Feasible, 0 = High Collapse Risk).         │
├────────────────────────────────────────────────────────────────────────┤
│ TIER C: Vietnamese Haute Pâtisserie Culinary & Aesthetic Lexicon       │
│ • Standardized French-Vietnamese bakery vocabulary, flavor profiles.   │
│ • Color harmony hex codes and typographic piping rules.                │
└────────────────────────────────────────────────────────────────────────┘
```

### 3.1. Tier A: Visual Catalog JSON Schema
This record schema represents catalog items indexed in MinIO and `pgvector`:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "ArtisanalCakeVisualRecord",
  "type": "object",
  "properties": {
    "cake_id": { "type": "string", "format": "uuid" },
    "catalog_code": { "type": "string", "pattern": "^CK-[A-Z0-9]{4,8}$" },
    "cake_name": { "type": "string" },
    "category": { "enum": ["SIGNATURE_VELVET", "BESPOKE_WEDDING", "PETITE_BENTO", "SEASONAL_ARTISANAL"] },
    "dimensions": {
      "type": "object",
      "properties": {
        "tiers": { "type": "integer", "minimum": 1, "maximum": 4 },
        "diameter_cm": { "type": "array", "items": { "type": "number", "minimum": 10.0, "maximum": 45.0 } },
        "height_cm": { "type": "number", "minimum": 8.0, "maximum": 80.0 }
      },
      "required": ["tiers", "diameter_cm", "height_cm"]
    },
    "flavor_profile": {
      "sponge": { "enum": ["Madagascar Vanilla", "Valrhona Chocolate 70%", "Matcha Uji & White Peach", "Earl Grey & Bergamot", "Red Velvet"] },
      "frosting": { "enum": ["French Buttercream", "Cream Cheese Chantilly", "Swiss Meringue Buttercream", "White Chocolate Ganache"] }
    },
    "color_palette": {
      "primary_hex": { "type": "string", "pattern": "^#[0-9A-Fa-f]{6}$" },
      "secondary_hex": { "type": "string", "pattern": "^#[0-9A-Fa-f]{6}$" },
      "accent_hex": { "type": "string", "pattern": "^#[0-9A-Fa-f]{6}$" }
    },
    "media": {
      "s3_bucket": { "type": "string", "default": "customcakeai-media" },
      "s3_key": { "type": "string" },
      "public_url": { "type": "string", "format": "uri" },
      "embedding_vector_512d": { "type": "array", "items": { "type": "number" }, "minItems": 512, "maxItems": 512 }
    },
    "version": { "type": "string", "default": "2.0.0" }
  },
  "required": ["cake_id", "catalog_code", "cake_name", "category", "dimensions", "flavor_profile", "media"]
}
```

### 3.2. Tier B: RQ3 Feasibility Ground-Truth Benchmark (100 Cases)
To rigorously evaluate the Feasibility Rules Engine for Research Question 3 ($\text{Target } F_1 \ge 90\%$), the dataset contains 100 balanced, domain-expert annotated test instances:

```
Distribution of Benchmark Instances:
- 50 Positive Instances (Label = 1: Structurally Feasible & Baker-Approved)
  * 25 Single-tier standard & tall cakes meeting height-to-base ratios.
  * 15 Two-tier cakes with >= 4cm diameter differential and supportive sponge.
  * 8 Three-tier cakes with central dowels and tapering diameters (e.g., 28cm - 22cm - 16cm).
  * 2 Four-tier bespoke wedding cakes with internal acrylic tier plates.
- 50 Negative Instances (Label = 0: Structurally Unfeasible / Collapse Threat)
  * 15 Multi-tier cakes with inverted or equal tier diameters (e.g., 20cm tier on 18cm base).
  * 12 Chiffon / light mousse multi-tier cakes without structural dowel reinforcement.
  * 10 Excessive height-to-base ratio cases ($H > 1.8 \times D_{base}$).
  * 8 Heavy topper overload cases (> 450g acrylic/sugar sculpture on soft cream top).
  * 5 Severe cantilever or asymmetric eccentric load designs.
```

---

## 4. THE VIETNAMESE HAUTE PÂTISSERIE CULINARY LEXICON

To enable PhoWhisper Speech-to-Text (STT) and Gemini NLP to interpret Vietnamese customer requests accurately, the dataset incorporates an authoritative domain vocabulary:

| Category | Vietnamese Term / Colloquial Variations | English / Technical Domain Mapping | Physical / Color Specification |
| :--- | :--- | :--- | :--- |
| **Sponge** | Bông lan Vani Madagascar, Cốt vani | Madagascar Vanilla Sponge | Medium density, structural base |
| **Sponge** | Bông lan Socola Valrhona 70%, Cốt socola đậm vị | Valrhona Dark Chocolate 70% Sponge | High density, excellent load bearing |
| **Sponge** | Chiffon Trà xanh Uji, Cốt bắp phô mai | Uji Matcha & Corn Cheese Chiffon | Low density, single-tier only unless doweled |
| **Sponge** | Cốt Earl Grey Bergamot, Trà bá tước | Earl Grey Bergamot Chiffon | Light aromatic crumb |
| **Sponge** | Cốt Red Velvet phô mai tươi | Red Velvet & Fresh Cream Cheese | Dense, velvet texture, rich crimson crumb |
| **Frosting** | Kem bơ Pháp, Buttercream Pháp | French Buttercream | Smooth, firm finish, stable at 22°C |
| **Frosting** | Kem cheese tươi, Phô mai kem | Cream Cheese Chantilly | Soft, requires refrigeration |
| **Decoration**| Viền ren Lambeth, Bắt hoa vintage cổ điển | Vintage Lambeth Piped Ruffles | High-precision royal icing or stiff buttercream |
| **Decoration**| Dải ruy băng lụa, Thắt nơ pastel | Silk Fondant Ribbon & Bow Accent | Edible gum paste or food-grade satin |
| **Palette**   | Kem ngà, Trắng kem hoàng gia | Warm Ivory / Champagne Cream | `#FFF8F4`, `#F7F2EB` |
| **Palette**   | Đỏ nhung Bordeaux, Đỏ đô Atelier | Atelier Burgundy / Bordeaux Velvet | `#4C0816`, `#280006` |
| **Palette**   | Vàng ánh kim, Nhũ vàng vương giả | Champagne Gold Luster | `#C9A45C`, `#E5C07B` |
| **Palette**   | Xanh xô thơm, Xanh bơ pastel | Soft Sage Green / Avocado Mist | `#8A9A86`, `#C8D6AF` |

---

## 5. RE-INDEXING & VERSIONING RUNBOOK

When new cake designs or seasonal updates are deployed:

1. **Never Purge Existing Vector Tables**:
   * Execute schema migrations using version partitions (e.g., `cake_embeddings_v2`).
   * Keep historical vector embeddings tagged with `dataset_version = '1.0'` and `is_active = FALSE` so audit trails and benchmark evaluations remain repeatable.
2. **Incremental Ingestion Batch Script**:
   * Place clean JSON specifications and WebP imagery in `dataset/inbox/`.
   * Run `python scripts/ingest_dataset.py --version 2.1 --validate-all`.
   * The script automatically computes 512D embeddings, pushes raw media to MinIO bucket `customcakeai-media`, and performs atomic database upserts into PostgreSQL 16.
3. **Automated Zero Cash-Pull CI/CD Gate**:
   * The ingestion pipeline automatically halts with exit code `1` if any file contains prohibited cash-pull tokens.
