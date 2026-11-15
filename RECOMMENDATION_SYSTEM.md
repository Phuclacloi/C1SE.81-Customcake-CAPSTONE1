# Architecture & Implementation Document: Keyword & Semantic Cake Recommendation Engine

> **Project:** CustomCakeAI (C1SE.81) — Capstone 1  
> **Feature:** Content-Based Cake Recommendation ("You May Also Like")  
> **Branch:** `recommend`  
> **Safety Boundary:** Strict separation — **Zero modifications to the AI microservice (`AI/` folder)**. Only non-invasive additive enhancements to Frontend (`FE_cakeAI_1.0`) and database column helper scripts in Backend (`BE_cakeAI_1.0`).

---

## 1. Executive Summary & Objective

In modern e-commerce (such as Shopee, Amazon, and luxury pâtisserie storefronts), product recommendation plays a crucial role in user retention and basket conversion. 

For CustomCakeAI, we implemented a lightweight, high-precision **Content-Based Recommendation Engine** operating client-side on live catalog data without altering existing order workflows, authentication states, or touching the heavy Python AI microservice.

### Key Functional Behaviors
1. **Contextual Product Recommendations (`/menu/:id`):**
   * When viewing any cake (e.g. `bánh socola nobia`), the system automatically discovers and suggests complementary or similar cakes (e.g. `bánh socola doraemon`, followed by artisan chocolate cakes).
   * Strict whole-word matching prevents false positives (e.g., vanilla or strawberry cakes never appear for chocolate queries).
2. **Dynamic Search Query Assistance (`/menu`):**
   * Typing keywords (e.g. `royal`, `socola`, `strawberry`) in the search bar dynamically surfaces the top 5 relevant cakes across all collections.
3. **Graceful Empty State Handling:**
   * When a custom or one-of-a-kind cake has no similar peers in the collection, the UI displays a clean, user-friendly English notification:
     > *"No similar cake models found in this collection — Explore our full artisan menu or custom design your cake in Custom Studio."*
4. **Anti-Clutter Artisanal UI:**
   * Removed robotic badges, arbitrary percentages (`25%`, `50%`), and sparkle icons.
   * Presented as a clean, responsive horizontal scroll strip with authentic cake photos, names, categories, and direct Quick Order actions.

---

## 2. Technical Architecture & Algorithm

### 2.1 Information Retrieval & Semantic Mapping
The recommender utilizes a multi-tier scoring pipeline implemented in React via `useCakeRecommendation`:

```mermaid
flowchart TD
    A["Target Cake / Query"] --> B["extractSemanticTokens()"]
    B --> C["Filter Stop Words<br/>('cake', 'bánh', 'with', 'and', 'fresh')"]
    C --> D["Map Domain Synonyms<br/>('socola' ↔ 'chocolate' ↔ 'cocoa' ↔ 'fudge')"]
    D --> E["Scan Catalog Candidates"]
    
    E --> F{"Tier 1: Exact Whole-Word Match in Title?"}
    F -->|"Yes (e.g. 'socola' == 'socola')"| G["Assign 100 pts per match<br/>(Absolute Priority)"]
    F -->|"No"| H{"Tier 2: Synonym Match in Title?"}
    H -->|"Yes (e.g. 'socola' ↔ 'chocolate')"| I["Assign 40 pts per match"]
    H -->|"No"| J{"Tier 3: Flavor Keyword in Description?"}
    J -->|"Yes"| K["Assign 15 pts per match"]
    J -->|"No"| L["Score = 0 (Strict Exclusion)"]

    G --> M["Rank by Score DESC"]
    I --> M
    K --> M
    M --> N["Slice Top 5 Results"]
    N --> O{"Are results > 0?"}
    O -->|"Yes"| P["Render Shopee-style Horizontal Cards"]
    O -->|"No"| Q["Render Empty State Notice"]
```

### 2.2 Domain Knowledge Base (Culinary Synonym Clusters)
To support both Vietnamese user inputs (from Sales dashboard entries) and English catalog items seamlessly:
* **Chocolate Family:** `socola`, `chocolate`, `choc`, `cocoa`, `cacao`, `fudge`, `truffle`, `ganache`
* **Strawberry / Berry:** `strawberry`, `strawberries`, `dâu`, `dau`
* **Matcha / Green Tea:** `matcha`, `greentea`, `uji`
* **Vanilla:** `vanilla`, `vani`
* **Coffee / Tiramisu:** `espresso`, `coffee`, `tiramisu`, `macchiato`, `cà phê`
* **Cheese:** `cheese`, `cheesecake`, `phô mai`
* **Salted Egg:** `trứng muối`, `salted egg`

### 2.3 Elimination of Loose Substring Matching
Earlier implementations used partial string inclusion (`includes`), which caused bugs where common letters (e.g., `"on"` inside `"almond"`) accidentally matched `"resting on marshmallow"` in a teddy bear cake. The algorithm now enforces **strict whole-word semantic token equality**, eliminating all cross-category false positives.

---

## 3. Detailed File Modification Log

### 3.1 Frontend (`CODE/FE_cakeAI_1.0/`)

| File Path | Type | Description |
|---|---|---|
| `src/hooks/useCakeRecommendation.ts` | **NEW** | Core recommendation hook. Implements bilingual tokenization, stop-word elimination, whole-word matching, domain ontology, and hierarchical scoring. Returns at most Top 5 items. |
| `src/components/Client/Menu/CakeRecommendation.tsx` | **NEW** | Presentational component rendering the horizontal scroll strip. Features clean cake cards, responsive scrollbar, price formatting, and empty state notice. Stripped of technical badges or artificial % metrics. |
| `src/app/menu/[id]/page.tsx` | **MODIFIED** | Switched route from static pre-rendering to dynamic server-side data fetching (`export const dynamic = "force-dynamic"`). Fetches live database cakes server-side to guarantee newly added cakes (e.g. from Sales portal) render their own details immediately without falling back to defaults. |
| `src/components/Client/Menu/CakeDetailView.tsx` | **MODIFIED** | Integrated `CakeRecommendation` below the primary checkout CTA buttons. Added hydration support for live database cakes created via Sales portal. |
| `src/components/Client/Menu/index.tsx` | **MODIFIED** | Connected `useCakeRecommendation` to the menu search input and cake card selection for dynamic catalog exploration. |

### 3.2 Backend (`CODE/BE_cakeAI_1.0/`)

| File Path | Type | Description |
|---|---|---|
| `scripts/patch_cake_columns.py` | **NEW** | Non-invasive migration script that executes idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` for `daily_stock`, `fulfillment_type`, and `prep_time_minutes` to ensure full compatibility with the live catalog endpoint. |
| `advance_order.py` | **MODIFIED** | Replaced machine-specific hardcoded absolute paths with dynamic `Path(__file__).resolve().parent` to avoid path conflicts across developer environments. |
| `seed_cakes.py` | **MODIFIED** | Replaced hardcoded machine paths with relative path resolution. |
| `scripts/create_cake_designs_view.py` | **MODIFIED** | Added `sys.path.insert(0, ...)` to guarantee Python module resolution when invoked directly from command line. |

### 3.3 Untouched Modules (Zero Conflict Guarantee)
* **`CODE/AI/`:** Completely untouched. All Python AI models, Gemini adapters, and microservice files remain 100% original.
* **Core Business Modules:** No modifications made to Cart (`cartStore`), Checkout, Order Management, Kitchen Board, Decorator Board, Studio Canvas, or Authentication logic.

---

## 4. Verification & Testing Evidence

1. **Test Case 1: Live Cake Linking (`bánh socola nobia` → `bánh socola doraemon`)**
   * URL: `http://localhost:3000/menu/12d1cb23-d2a6-4ab6-9091-23d81420d6ed`
   * Result: Renders `bánh socola doraemon` as **Rank #1**, followed exclusively by chocolate cakes (*Belgian Dark Truffle Drip*, *Chocolate Lava*, *Chocolate Mint Forest*). 0% false positives.
2. **Test Case 2: English Theme Linking (`Royal Princess Crown Pastel Cake`)**
   * URL: `http://localhost:3000/menu/BC-014`
   * Result: Renders *Pastel Princess Ribbon Castle*, *Royal Berry 2-Tier Crown*, and *Royal Princess 2-Tier Banquet Cake*.
3. **Test Case 3: Empty State Handling**
   * For items without keyword peers in the catalog, renders clean English fallback banner without breaking page layout.
4. **Endpoint Health Checks:**
   * `GET http://localhost:3000/menu` → HTTP 200 OK
   * `GET http://localhost:3000/menu/:id` → HTTP 200 OK
   * `GET http://localhost:8000/api/v1/client/catalog/cakes` → HTTP 200 OK
