"""RQ2 Offline Evaluation, Baselines, Bootstrap CI & Inter-Annotator Agreement.

Evaluates 5 cake recommendation methods on Precision@K, Recall@K, Top-1, and MRR:
- B1: ``category_match`` (same category heuristic)
- B2: ``color_plus_category`` (bilingual color/visual attribute overlap + category)
- B3: ``phi_long_keyword_scorer`` (faithful reproduction of original FE keyword hook)
- M1: ``clip_exact_cosine`` (pure CLIP cosine similarity without rerank/MMR)
- M2: ``clip_rerank_mmr`` (production hybrid CLIP + pgvector + RRF + Stage 2/3 + MMR)

Scientific integrity rules:
1. Queries with ``|Rel| == 0`` are explicitly excluded from metric averages and
   reported in ``excluded_zero_rel_count``.
2. ``--proxy-dry-run`` uses PostgreSQL ``category_id`` ONLY as a labeled
   ``DERIVED_CATEGORY_PROXY_DRY_RUN`` to verify end-to-end execution — NEVER as
   human ground truth and NEVER to claim ``Precision@5 >= 80%``.
3. ``--generate-template`` leaves ``relevance_label`` strictly blank for >= 2
   human annotators; never fabricates labels.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import random
import re
import sys
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import (
    AbstractSet,
    Any,
    Dict,
    List,
    Mapping,
    Optional,
    Sequence,
    Set,
    Tuple,
)

import httpx

BE_ROOT = Path(__file__).resolve().parent.parent
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.config import settings
from app.core.database import get_db
from app.services.recommendation_service import (
    DEFAULT_IMAGE_MODEL_ID,
    STOP_WORDS,
    SYNONYM_MAP,
    _call_ai_embed_text,
    _fetch_all_catalog_with_embeddings,
    cosine_similarity,
    filter_eligible_candidates,
    lexical_score,
    mmr_select,
    normalize_query_vi_to_en,
    remove_accents,
    rerank_score,
    rrf_fuse,
)

MENTOR_MIN_IMAGES = 50
MENTOR_TARGET_MIN = 100
MENTOR_TARGET_MAX = 200

# Bilingual color / visual / form attributes for Baseline B2 (color_plus_category)
COLOR_ATTRIBUTE_MAP: Dict[str, str] = {
    "white": "white",
    "ivory": "white",
    "pearl": "white",
    "milk": "white",
    "vanilla": "white",
    "vani": "white",
    "cream": "white",
    "trang": "white",
    "trắng": "white",
    "pink": "pink",
    "pastel": "pink",
    "rose": "pink",
    "princess": "pink",
    "hong": "pink",
    "hồng": "pink",
    "red": "red",
    "ruby": "red",
    "strawberry": "red",
    "raspberry": "red",
    "berry": "red",
    "velvet": "red",
    "do": "red",
    "đỏ": "red",
    "dau": "red",
    "dâu": "red",
    "dark": "brown",
    "chocolate": "brown",
    "socola": "brown",
    "cocoa": "brown",
    "cacao": "brown",
    "truffle": "brown",
    "espresso": "brown",
    "coffee": "brown",
    "tiramisu": "brown",
    "nau": "brown",
    "nâu": "brown",
    "gold": "yellow",
    "golden": "yellow",
    "mango": "yellow",
    "passionfruit": "yellow",
    "salted": "yellow",
    "egg": "yellow",
    "vang": "yellow",
    "vàng": "yellow",
    "xoai": "yellow",
    "xoài": "yellow",
    "green": "green",
    "matcha": "green",
    "pistachio": "green",
    "botanical": "green",
    "xanh": "green",
    "floral": "floral",
    "garden": "floral",
    "hoa": "floral",
    "heart": "heart",
    "tim": "heart",
    "1-tier": "tier_1",
    "2-tier": "tier_2",
    "3-tier": "tier_3",
    "tier": "multitier",
    "multitier": "multitier",
    "tang": "multitier",
    "tầng": "multitier",
    "wedding": "wedding",
    "bridal": "wedding",
    "cuoi": "wedding",
    "cưới": "wedding",
}

# Pilot text queries for template generation & live AI/BE dry-run smoke verification
PILOT_TEXT_QUERIES: List[Dict[str, str]] = [
    {"query_id": "TQ-01", "split": "dev", "query_text": "bánh socola"},
    {"query_id": "TQ-02", "split": "dev", "query_text": "bánh dâu tây"},
    {"query_id": "TQ-03", "split": "dev", "query_text": "trà xanh matcha"},
    {"query_id": "TQ-04", "split": "test", "query_text": "cà phê tiramisu"},
    {"query_id": "TQ-05", "split": "test", "query_text": "bánh phô mai trứng muối"},
    {"query_id": "TQ-06", "split": "test", "query_text": "tiệc cưới nhiều tầng"},
]


# ---------------------------------------------------------------------------
# Pure IR Metrics, Bootstrap CI & Cohen's Kappa
# ---------------------------------------------------------------------------

def precision_at_k(
    ranked_ids: Sequence[str],
    rel_ids: AbstractSet[str],
    k: int = 5,
) -> float:
    """Exact Precision@K = |Rel ∩ TopK| / K."""
    if k <= 0:
        raise ValueError(f"k must be positive, got {k}.")
    top_k = list(ranked_ids[:k])
    hits = sum(1 for cid in top_k if cid in rel_ids)
    return hits / float(k)


def recall_at_k(
    ranked_ids: Sequence[str],
    rel_ids: AbstractSet[str],
    k: int = 5,
) -> float:
    """Exact Recall@K = |Rel ∩ TopK| / |Rel|. Raises if |Rel| == 0."""
    if k <= 0:
        raise ValueError(f"k must be positive, got {k}.")
    if not rel_ids:
        raise ValueError("Recall@K is undefined when |Rel| == 0; exclude query first.")
    top_k = list(ranked_ids[:k])
    hits = sum(1 for cid in top_k if cid in rel_ids)
    return hits / float(len(rel_ids))


def top_1_hit(
    ranked_ids: Sequence[str],
    rel_ids: AbstractSet[str],
) -> float:
    """Exact Top-1 = 1[rank1 in Rel]."""
    if not ranked_ids or not rel_ids:
        return 0.0
    return 1.0 if ranked_ids[0] in rel_ids else 0.0


def reciprocal_rank(
    ranked_ids: Sequence[str],
    rel_ids: AbstractSet[str],
) -> float:
    """Reciprocal Rank = 1 / rank_first_rel (0.0 if no relevant item appears)."""
    if not ranked_ids or not rel_ids:
        return 0.0
    for idx, cid in enumerate(ranked_ids, start=1):
        if cid in rel_ids:
            return 1.0 / float(idx)
    return 0.0


def _percentile(sorted_vals: Sequence[float], q: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return float(sorted_vals[0])
    pos = q * (len(sorted_vals) - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return float(sorted_vals[lo])
    frac = pos - lo
    return float(sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac)


def bootstrap_ci(
    values: Sequence[float],
    *,
    n_bootstrap: int = 1000,
    confidence: float = 0.95,
    seed: int = 42,
) -> Dict[str, float]:
    """Compute sample mean, sample std, and percentile bootstrap 95% CI."""
    n = len(values)
    if n == 0:
        return {"mean": 0.0, "std": 0.0, "ci_low": 0.0, "ci_high": 0.0}

    mean_val = sum(values) / float(n)
    if n == 1:
        return {
            "mean": round(mean_val, 6),
            "std": 0.0,
            "ci_low": round(mean_val, 6),
            "ci_high": round(mean_val, 6),
        }

    var = sum((v - mean_val) ** 2 for v in values) / float(n - 1)
    std_val = math.sqrt(var)

    rng = random.Random(seed)
    boot_means: List[float] = []
    for _ in range(max(1, n_bootstrap)):
        sample = [values[rng.randrange(n)] for _ in range(n)]
        boot_means.append(sum(sample) / float(n))
    boot_means.sort()

    alpha = (1.0 - confidence) / 2.0
    ci_low = _percentile(boot_means, alpha)
    ci_high = _percentile(boot_means, 1.0 - alpha)
    return {
        "mean": round(mean_val, 6),
        "std": round(std_val, 6),
        "ci_low": round(ci_low, 6),
        "ci_high": round(ci_high, 6),
    }


def evaluate_system(
    predictions: Mapping[str, Sequence[str]],
    ground_truth: Mapping[str, AbstractSet[str]],
    *,
    k: int = 5,
    n_bootstrap: int = 1000,
    seed: int = 42,
) -> Dict[str, Any]:
    """Evaluate ranked predictions against ground truth sets.

    Explicitly excludes and counts queries where ``|Rel| == 0``.
    """
    p_vals: List[float] = []
    r_vals: List[float] = []
    t1_vals: List[float] = []
    rr_vals: List[float] = []
    excluded_zero_rel: List[str] = []
    per_query: Dict[str, Dict[str, Any]] = {}

    for qid in sorted(ground_truth.keys()):
        rel_set = set(ground_truth[qid])
        if len(rel_set) == 0:
            excluded_zero_rel.append(qid)
            continue

        ranked = list(predictions.get(qid, []))
        p_k = precision_at_k(ranked, rel_set, k=k)
        r_k = recall_at_k(ranked, rel_set, k=k)
        t_1 = top_1_hit(ranked, rel_set)
        rr = reciprocal_rank(ranked, rel_set)

        p_vals.append(p_k)
        r_vals.append(r_k)
        t1_vals.append(t_1)
        rr_vals.append(rr)

        per_query[qid] = {
            "rel_count": len(rel_set),
            "returned_count": len(ranked[:k]),
            f"precision_at_{k}": round(p_k, 6),
            f"recall_at_{k}": round(r_k, 6),
            "top_1": round(t_1, 6),
            "reciprocal_rank": round(rr, 6),
            "top_k_ids": ranked[:k],
        }

    return {
        "k": k,
        "total_queries": len(ground_truth),
        "evaluated_queries": len(p_vals),
        "excluded_zero_rel_count": len(excluded_zero_rel),
        "excluded_zero_rel_query_ids": excluded_zero_rel,
        "metrics": {
            f"precision_at_{k}": bootstrap_ci(p_vals, n_bootstrap=n_bootstrap, seed=seed),
            f"recall_at_{k}": bootstrap_ci(r_vals, n_bootstrap=n_bootstrap, seed=seed + 1),
            "top_1": bootstrap_ci(t1_vals, n_bootstrap=n_bootstrap, seed=seed + 2),
            "mrr": bootstrap_ci(rr_vals, n_bootstrap=n_bootstrap, seed=seed + 3),
        },
        "per_query": per_query,
    }


def cohens_kappa(labels_a: Sequence[int], labels_b: Sequence[int]) -> Dict[str, Any]:
    """Compute binary/nominal Cohen's kappa between two annotator label sequences."""
    if len(labels_a) != len(labels_b):
        raise ValueError("Annotator label lists must have identical length.")
    n = len(labels_a)
    if n == 0:
        raise ValueError("Cannot compute Cohen's kappa on zero paired labels.")

    categories = sorted(set(labels_a) | set(labels_b))
    agreed = sum(1 for a, b in zip(labels_a, labels_b) if a == b)
    p_o = agreed / float(n)

    p_e = 0.0
    for cat in categories:
        freq_a = sum(1 for a in labels_a if a == cat) / float(n)
        freq_b = sum(1 for b in labels_b if b == cat) / float(n)
        p_e += freq_a * freq_b

    if math.isclose(1.0 - p_e, 0.0, abs_tol=1e-12):
        kappa = 1.0 if math.isclose(p_o, 1.0, abs_tol=1e-12) else 0.0
    else:
        kappa = (p_o - p_e) / (1.0 - p_e)

    k_rounded = round(kappa, 6)
    if k_rounded < 0.0:
        band = "poor"
    elif k_rounded <= 0.20:
        band = "slight"
    elif k_rounded <= 0.40:
        band = "fair"
    elif k_rounded <= 0.60:
        band = "moderate"
    elif k_rounded <= 0.80:
        band = "substantial"
    else:
        band = "almost_perfect"

    return {
        "n_pairs": n,
        "observed_agreement": round(p_o, 6),
        "chance_agreement": round(p_e, 6),
        "kappa": round(kappa, 6),
        "interpretation": band,
    }


def lock_split_queries(
    query_ids_by_split: Mapping[str, str],
    split: str = "all",
) -> Tuple[List[str], str]:
    """Filter queries by dev/test split and return SHA-256 split-lock digest."""
    allowed = {"all", "dev", "test"}
    if split not in allowed:
        raise ValueError(f"Unsupported split '{split}'. Choose from {sorted(allowed)}.")
    selected = sorted(
        qid
        for qid, qsplit in query_ids_by_split.items()
        if split == "all" or qsplit == split
    )
    digest = hashlib.sha256(",".join(selected).encode("utf-8")).hexdigest()[:16]
    return selected, digest


# ---------------------------------------------------------------------------
# Baselines (B1, B2, B3) & Models (M1, M2) over Catalog Rows
# ---------------------------------------------------------------------------

def _simple_words(text: str) -> List[str]:
    if not text:
        return []
    norm = unicodedata.normalize("NFC", text).lower()
    clean = re.sub(r"[^\w\s]|_", " ", norm, flags=re.UNICODE)
    return [w for w in clean.split() if len(w) >= 2]


def _extract_color_visual_attrs(text: str) -> Set[str]:
    attrs: Set[str] = set()
    lower = unicodedata.normalize("NFC", text or "").lower()
    for token in re.findall(r"[\w-]+", lower):
        unacc = remove_accents(token)
        if token in COLOR_ATTRIBUTE_MAP:
            attrs.add(COLOR_ATTRIBUTE_MAP[token])
        elif unacc in COLOR_ATTRIBUTE_MAP:
            attrs.add(COLOR_ATTRIBUTE_MAP[unacc])
        else:
            for sub in token.split("-"):
                sub_unacc = remove_accents(sub)
                if sub in COLOR_ATTRIBUTE_MAP:
                    attrs.add(COLOR_ATTRIBUTE_MAP[sub])
                elif sub_unacc in COLOR_ATTRIBUTE_MAP:
                    attrs.add(COLOR_ATTRIBUTE_MAP[sub_unacc])
    return attrs


def _phi_long_extract_tokens(text: str) -> List[Tuple[str, str]]:
    """Faithful reproduction of original FE ``useCakeRecommendation.ts`` tokenizer.

    - Splits on whitespace without multi-word pre-scanning.
    - Drops tokens with ``len <= 2`` (missing ``đỏ``, ``2d``, ``3d``, ``mẹ``, ``bé``).
    - Maps single words via ``SYNONYM_MAP``.
    """
    if not text:
        return []
    norm = unicodedata.normalize("NFC", text).lower()
    clean = re.sub(r"[^\w\s]", " ", norm, flags=re.UNICODE)
    out: List[Tuple[str, str]] = []
    for word in clean.split():
        unacc = remove_accents(word)
        if len(word) <= 2:
            continue
        if word in STOP_WORDS or unacc in STOP_WORDS:
            continue
        canonical = SYNONYM_MAP.get(word) or SYNONYM_MAP.get(unacc) or unacc
        out.append((word, canonical))
    return out


def rank_b1_category_match(
    catalog: Sequence[Dict[str, Any]],
    *,
    source_cake: Optional[Dict[str, Any]] = None,
    query_text: Optional[str] = None,
    limit: int = 5,
) -> List[str]:
    """B1: Category-matching baseline."""
    source_id = str(source_cake["cake_id"]) if source_cake else None
    eligible = filter_eligible_candidates(catalog, source_cake_id=source_id)
    query_words = set(_simple_words(query_text or ""))

    scored: List[Tuple[float, str, str]] = []
    for cand in eligible:
        score = 0.0
        if source_cake is not None:
            if str(cand.get("category_id") or "") == str(source_cake.get("category_id") or ""):
                score = 1.0
        elif query_words:
            cat_words = set(_simple_words(str(cand.get("category_name") or "")))
            if query_words & cat_words:
                score = 1.0
        scored.append((-score, str(cand.get("cake_name") or ""), str(cand["cake_id"])))

    scored.sort()
    return [row[2] for row in scored[:limit]]


def rank_b2_color_plus_category(
    catalog: Sequence[Dict[str, Any]],
    *,
    source_cake: Optional[Dict[str, Any]] = None,
    query_text: Optional[str] = None,
    limit: int = 5,
) -> List[str]:
    """B2: Color/visual keyword + category baseline."""
    source_id = str(source_cake["cake_id"]) if source_cake else None
    eligible = filter_eligible_candidates(catalog, source_cake_id=source_id)

    src_text = (
        f"{source_cake.get('cake_name', '')} {source_cake.get('category_name', '')}"
        if source_cake is not None
        else (query_text or "")
    )
    src_attrs = _extract_color_visual_attrs(src_text)
    query_words = set(_simple_words(query_text or ""))

    scored: List[Tuple[float, str, str]] = []
    for cand in eligible:
        cand_attrs = _extract_color_visual_attrs(
            f"{cand.get('cake_name', '')} {cand.get('category_name', '')}"
        )
        union = src_attrs | cand_attrs
        attr_jaccard = (len(src_attrs & cand_attrs) / float(len(union))) if union else 0.0

        same_cat = 0.0
        if source_cake is not None:
            if str(cand.get("category_id") or "") == str(source_cake.get("category_id") or ""):
                same_cat = 1.0
        elif query_words:
            cat_words = set(_simple_words(str(cand.get("category_name") or "")))
            if query_words & cat_words:
                same_cat = 1.0

        score = 0.60 * attr_jaccard + 0.40 * same_cat
        scored.append((-score, str(cand.get("cake_name") or ""), str(cand["cake_id"])))

    scored.sort()
    return [row[2] for row in scored[:limit]]


def rank_b3_phi_long_keyword_scorer(
    catalog: Sequence[Dict[str, Any]],
    *,
    source_cake: Optional[Dict[str, Any]] = None,
    query_text: Optional[str] = None,
    limit: int = 5,
) -> List[str]:
    """B3: Phi Long's original FE keyword scorer (exact +100, synonym +40, desc +15, strict >0)."""
    source_id = str(source_cake["cake_id"]) if source_cake else None
    eligible = filter_eligible_candidates(catalog, source_cake_id=source_id)

    target_str = (
        str(source_cake.get("cake_name") or "")
        if source_cake is not None
        else (query_text or "")
    )
    target_tokens = _phi_long_extract_tokens(target_str)
    if not target_tokens:
        return []

    scored: List[Tuple[float, str, str]] = []
    for cand in eligible:
        cand_tokens = _phi_long_extract_tokens(str(cand.get("cake_name") or ""))
        cat_tokens = _phi_long_extract_tokens(str(cand.get("category_name") or ""))

        raw_score = 0.0
        for t_orig, t_canon in target_tokens:
            exact = any(c_orig == t_orig for c_orig, _ in cand_tokens)
            syn = any(c_canon == t_canon for _, c_canon in cand_tokens)
            if exact:
                raw_score += 100.0
            elif syn:
                raw_score += 40.0
            elif any(c_orig == t_orig or c_canon == t_canon for c_orig, c_canon in cat_tokens):
                raw_score += 15.0

        if raw_score > 0.0:
            scored.append((-raw_score, str(cand.get("cake_name") or ""), str(cand["cake_id"])))

    scored.sort()
    return [row[2] for row in scored[:limit]]


def rank_m1_clip_exact_cosine(
    catalog: Sequence[Dict[str, Any]],
    *,
    source_cake: Optional[Dict[str, Any]] = None,
    query_vec: Optional[Sequence[float]] = None,
    limit: int = 5,
) -> List[str]:
    """M1: Pure CLIP exact cosine similarity (no category/popularity bonus, no MMR)."""
    source_id = str(source_cake["cake_id"]) if source_cake else None
    eligible = filter_eligible_candidates(catalog, source_cake_id=source_id)

    vec = source_cake.get("embedding") if source_cake is not None else query_vec
    if not vec:
        return []

    scored: List[Tuple[float, str, str]] = []
    for cand in eligible:
        c_vec = cand.get("embedding")
        if not c_vec:
            continue
        cos = cosine_similarity(vec, c_vec)
        scored.append((-cos, str(cand.get("cake_name") or ""), str(cand["cake_id"])))

    scored.sort()
    return [row[2] for row in scored[:limit]]


def rank_m2_clip_rerank_mmr(
    catalog: Sequence[Dict[str, Any]],
    *,
    source_cake: Optional[Dict[str, Any]] = None,
    query_text: Optional[str] = None,
    query_vec: Optional[Sequence[float]] = None,
    limit: int = 5,
) -> List[str]:
    """M2: Full production hybrid CLIP + RRF (for queries) + Stage 2/3 rerank + MMR."""
    source_id = str(source_cake["cake_id"]) if source_cake else None
    eligible = filter_eligible_candidates(catalog, source_cake_id=source_id)
    if not eligible:
        return []

    if source_cake is not None:
        src_vec = source_cake.get("embedding")
        if not src_vec:
            return []
        src_cat = str(source_cake.get("category_id") or "")

        with_cos: List[Dict[str, Any]] = []
        for cand in eligible:
            c_vec = cand.get("embedding")
            if not c_vec:
                continue
            row = dict(cand)
            row["cos_sim"] = cosine_similarity(src_vec, c_vec)
            with_cos.append(row)

        with_cos.sort(key=lambda r: (-r["cos_sim"], str(r["cake_id"])))
        top20 = with_cos[:20]
        if not top20:
            return []

        max_orders = max((int(r.get("order_count") or 0) for r in top20), default=0)
        for row in top20:
            same_cat = bool(src_cat and str(row.get("category_id") or "") == src_cat)
            row["score"] = rerank_score(
                row["cos_sim"],
                same_category=same_cat,
                order_count=int(row.get("order_count") or 0),
                max_orders=max_orders,
            )

        selected = mmr_select(top20, limit=limit, lambda_param=0.7)
        return [str(r["cake_id"]) for r in selected]

    # Text query path: CLIP cosine top-20 + bilingual lexical top-20 via RRF (k=60) + MMR
    raw_query = (query_text or "").strip()
    if len(raw_query) < 2 or not query_vec:
        return []

    by_id: Dict[str, Dict[str, Any]] = {}
    vec_scored: List[Tuple[str, float]] = []
    lex_scored: List[Tuple[str, float]] = []

    for cand in eligible:
        row = dict(cand)
        cid = str(row["cake_id"])
        c_vec = row.get("embedding")
        cos = cosine_similarity(query_vec, c_vec) if c_vec else 0.0
        row["cos_sim"] = cos
        by_id[cid] = row
        if c_vec:
            vec_scored.append((cid, cos))

        l_score = lexical_score(
            raw_query,
            str(row.get("cake_name") or ""),
            category=str(row.get("category_name") or ""),
        )
        if l_score > 0.0:
            lex_scored.append((cid, l_score))

    vec_scored.sort(key=lambda kv: (-kv[1], kv[0]))
    lex_scored.sort(key=lambda kv: (-kv[1], -by_id[kv[0]]["cos_sim"], kv[0]))

    fused = rrf_fuse(
        [[cid for cid, _ in vec_scored[:20]], [cid for cid, _ in lex_scored[:20]]],
        k=60,
    )
    if not fused:
        return []

    max_rrf = 2.0 / 61.0
    pool: List[Dict[str, Any]] = []
    for cid, rrf_val in fused[:20]:
        cand = dict(by_id[cid])
        cand["rrf_score"] = rrf_val
        pool.append(cand)

    max_orders = max((int(r.get("order_count") or 0) for r in pool), default=0)
    for cand in pool:
        cos_clamped = max(0.0, float(cand["cos_sim"]))
        rrf_norm = float(cand["rrf_score"]) / max_rrf
        blended = 0.40 * cos_clamped + 0.60 * rrf_norm
        cand["score"] = rerank_score(
            blended,
            same_category=False,
            order_count=int(cand.get("order_count") or 0),
            max_orders=max_orders,
        )

    selected = mmr_select(pool, limit=limit, lambda_param=0.7)
    return [str(r["cake_id"]) for r in selected]


# ---------------------------------------------------------------------------
# Manifest Export, Template Generation, Judgments Loading & Runners
# ---------------------------------------------------------------------------

def export_image_manifest(output_path: Path) -> List[Dict[str, str]]:
    """Export all catalog cakes and embedding license/approval metadata to CSV."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    c.cake_id::text AS cake_id,
                    c.cake_name,
                    COALESCE(cat.category_name, 'Uncategorized') AS category_name,
                    c.image_url,
                    COALESCE(ce.image_license, 'unspecified') AS license_note,
                    COALESCE(ce.approval_status, CASE WHEN c.is_available THEN 'APPROVED' ELSE 'PENDING' END) AS approval_status
                FROM cakes c
                LEFT JOIN cake_categories cat ON cat.category_id = c.category_id
                LEFT JOIN cake_embeddings ce ON ce.cake_id = c.cake_id AND ce.model_id = %s
                ORDER BY cat.category_name ASC, c.cake_name ASC;
                """,
                (DEFAULT_IMAGE_MODEL_ID,),
            )
            rows = [dict(r) for r in cur.fetchall()]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "cake_id",
        "cake_name",
        "category_name",
        "image_url",
        "license_note",
        "approval_status",
    ]
    with output_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for r in rows:
            writer.writerow({k: r.get(k, "") for k in fieldnames})
    return rows


def generate_judgments_template(
    output_path: Path,
    *,
    seed: int = 42,
    annotators: Sequence[str] = ("annotator_1", "annotator_2"),
) -> int:
    """Generate a blinded, strictly EMPTY relevance judgment template CSV for >=2 annotators."""
    with get_db() as conn:
        catalog = _fetch_all_catalog_with_embeddings(conn, model_id=DEFAULT_IMAGE_MODEL_ID)

    active_cakes = [
        c for c in catalog if bool(c.get("is_available")) and c.get("embedding") is not None
    ]

    # Select up to 6 diverse pilot seed cakes across categories/flavors for item-to-item queries
    selected_seeds: List[Dict[str, Any]] = []
    seen_cats: Set[str] = set()
    for cake in active_cakes:
        cat = str(cake.get("category_name") or "")
        if cat not in seen_cats:
            selected_seeds.append(cake)
            seen_cats.add(cat)
    for cake in active_cakes:
        if len(selected_seeds) >= 6:
            break
        if cake not in selected_seeds:
            selected_seeds.append(cake)

    rng = random.Random(seed)
    queries: List[Dict[str, str]] = []
    for idx, seed_cake in enumerate(selected_seeds, start=1):
        queries.append(
            {
                "query_id": f"IQ-{idx:02d}",
                "split": "dev" if idx <= 3 else "test",
                "query_type": "item_to_item",
                "query_text": str(seed_cake["cake_name"]),
                "source_cake_id": str(seed_cake["cake_id"]),
            }
        )
    queries.extend(
        {
            "query_id": q["query_id"],
            "split": q["split"],
            "query_type": "text_query",
            "query_text": q["query_text"],
            "source_cake_id": "",
        }
        for q in PILOT_TEXT_QUERIES
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "query_id",
        "split",
        "query_type",
        "query_text",
        "source_cake_id",
        "candidate_cake_id",
        "candidate_cake_name",
        "candidate_category",
        "annotator_id",
        "relevance_label",
        "notes",
    ]

    row_count = 0
    with output_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for q in queries:
            cands = [
                c for c in active_cakes if str(c["cake_id"]) != q["source_cake_id"]
            ]
            shuffled = list(cands)
            rng.shuffle(shuffled)
            for cand in shuffled:
                for ann in annotators:
                    writer.writerow(
                        {
                            "query_id": q["query_id"],
                            "split": q["split"],
                            "query_type": q["query_type"],
                            "query_text": q["query_text"],
                            "source_cake_id": q["source_cake_id"],
                            "candidate_cake_id": str(cand["cake_id"]),
                            "candidate_cake_name": str(cand["cake_name"]),
                            "candidate_category": str(cand.get("category_name") or ""),
                            "annotator_id": ann,
                            "relevance_label": "",
                            "notes": "",
                        }
                    )
                    row_count += 1
    return row_count


def load_judgments_csv(csv_path: Path) -> List[Dict[str, str]]:
    with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def compute_kappa_from_rows(rows: Sequence[Dict[str, str]]) -> Dict[str, Any]:
    """Compute pairwise Cohen's kappa across annotators from judgment rows."""
    by_annotator: Dict[str, Dict[Tuple[str, str], int]] = {}
    for row in rows:
        raw_label = (row.get("relevance_label") or "").strip()
        if raw_label == "":
            continue
        label = int(raw_label)
        if label not in (0, 1):
            raise ValueError(f"Expected binary relevance_label 0/1, got '{raw_label}'.")
        ann = (row.get("annotator_id") or "").strip()
        key = ((row.get("query_id") or "").strip(), (row.get("candidate_cake_id") or "").strip())
        by_annotator.setdefault(ann, {})[key] = label

    annotators = sorted(by_annotator.keys())
    if len(annotators) < 2:
        raise ValueError(
            f"Need >= 2 annotators with non-empty labels to compute Cohen's kappa; found {annotators}."
        )

    ann_a, ann_b = annotators[0], annotators[1]
    shared_keys = sorted(set(by_annotator[ann_a].keys()) & set(by_annotator[ann_b].keys()))
    if not shared_keys:
        raise ValueError(f"No overlapping rated pairs between {ann_a} and {ann_b}.")

    labels_a = [by_annotator[ann_a][k] for k in shared_keys]
    labels_b = [by_annotator[ann_b][k] for k in shared_keys]
    res = cohens_kappa(labels_a, labels_b)
    res["annotator_pair"] = [ann_a, ann_b]
    return res


def run_judgments_evaluation(
    judgments_csv: Path,
    *,
    split: str = "all",
    annotator: str = "consensus",
    k: int = 5,
    n_bootstrap: int = 1000,
    seed: int = 42,
    ai_base_url: Optional[str] = None,
) -> Dict[str, Any]:
    """Evaluate B1, B2, B3, M1, M2 against filled human relevance judgments."""
    rows = load_judgments_csv(judgments_csv)
    if not rows:
        raise ValueError(f"Judgments CSV '{judgments_csv}' has no rows.")

    labeled_rows = [r for r in rows if (r.get("relevance_label") or "").strip() != ""]
    if not labeled_rows:
        raise ValueError(
            f"Judgments CSV '{judgments_csv}' contains zero filled relevance_label values. "
            "Human annotation has not been completed yet; use --proxy-dry-run for pipeline verification."
        )

    query_meta: Dict[str, Dict[str, str]] = {}
    labels_by_q_cand_ann: Dict[Tuple[str, str], Dict[str, int]] = {}
    for r in labeled_rows:
        qid = (r.get("query_id") or "").strip()
        cid = (r.get("candidate_cake_id") or "").strip()
        ann = (r.get("annotator_id") or "").strip()
        val = int(str(r["relevance_label"]).strip())
        query_meta[qid] = {
            "split": (r.get("split") or "test").strip(),
            "query_type": (r.get("query_type") or "item_to_item").strip(),
            "query_text": (r.get("query_text") or "").strip(),
            "source_cake_id": (r.get("source_cake_id") or "").strip(),
        }
        labels_by_q_cand_ann.setdefault((qid, cid), {})[ann] = val

    split_map = {qid: meta["split"] for qid, meta in query_meta.items()}
    selected_qids, split_digest = lock_split_queries(split_map, split=split)

    ground_truth: Dict[str, Set[str]] = {qid: set() for qid in selected_qids}
    for (qid, cid), ann_map in labels_by_q_cand_ann.items():
        if qid not in ground_truth:
            continue
        if annotator == "consensus":
            vals = list(ann_map.values())
            if sum(vals) >= (len(vals) / 2.0):
                ground_truth[qid].add(cid)
        elif annotator in ann_map and ann_map[annotator] == 1:
            ground_truth[qid].add(cid)

    kappa_info: Optional[Dict[str, Any]] = None
    try:
        kappa_info = compute_kappa_from_rows(
            [r for r in labeled_rows if (r.get("query_id") or "").strip() in ground_truth]
        )
    except ValueError:
        kappa_info = None

    with get_db() as conn:
        catalog = _fetch_all_catalog_with_embeddings(conn, model_id=DEFAULT_IMAGE_MODEL_ID)
    catalog_by_id = {str(c["cake_id"]): c for c in catalog}

    preds: Dict[str, Dict[str, List[str]]] = {
        "B1_category_match": {},
        "B2_color_plus_category": {},
        "B3_phi_long_keyword_scorer": {},
        "M1_clip_exact_cosine": {},
        "M2_clip_rerank_mmr": {},
    }

    with httpx.Client(timeout=10.0) as http_client:
        for qid in selected_qids:
            meta = query_meta[qid]
            if meta["query_type"] == "item_to_item":
                src = catalog_by_id.get(meta["source_cake_id"])
                preds["B1_category_match"][qid] = rank_b1_category_match(catalog, source_cake=src, limit=k)
                preds["B2_color_plus_category"][qid] = rank_b2_color_plus_category(catalog, source_cake=src, limit=k)
                preds["B3_phi_long_keyword_scorer"][qid] = rank_b3_phi_long_keyword_scorer(catalog, source_cake=src, limit=k)
                preds["M1_clip_exact_cosine"][qid] = rank_m1_clip_exact_cosine(catalog, source_cake=src, limit=k)
                preds["M2_clip_rerank_mmr"][qid] = rank_m2_clip_rerank_mmr(catalog, source_cake=src, limit=k)
            else:
                q_text = meta["query_text"]
                norm_q = normalize_query_vi_to_en(q_text) or q_text
                q_vec = _call_ai_embed_text(
                    norm_q, ai_base_url=ai_base_url, http_client=http_client
                )["embedding"]
                preds["B1_category_match"][qid] = rank_b1_category_match(catalog, query_text=q_text, limit=k)
                preds["B2_color_plus_category"][qid] = rank_b2_color_plus_category(catalog, query_text=q_text, limit=k)
                preds["B3_phi_long_keyword_scorer"][qid] = rank_b3_phi_long_keyword_scorer(catalog, query_text=q_text, limit=k)
                preds["M1_clip_exact_cosine"][qid] = rank_m1_clip_exact_cosine(catalog, query_vec=q_vec, limit=k)
                preds["M2_clip_rerank_mmr"][qid] = rank_m2_clip_rerank_mmr(catalog, query_text=q_text, query_vec=q_vec, limit=k)

    systems_report = {
        name: evaluate_system(sys_preds, ground_truth, k=k, n_bootstrap=n_bootstrap, seed=seed)
        for name, sys_preds in preds.items()
    }

    return {
        "evaluation_mode": "HUMAN_RELEVANCE_JUDGMENTS",
        "is_human_ground_truth": True,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "judgments_file": str(judgments_csv),
        "split": split,
        "split_lock_sha256_prefix": split_digest,
        "annotator_aggregation": annotator,
        "cohens_kappa": kappa_info,
        "catalog_size": len(catalog),
        "pilot_sample_warning": (
            f"Catalog n={len(catalog)} is below mentor floor (min {MENTOR_MIN_IMAGES}, "
            f"target {MENTOR_TARGET_MIN}-{MENTOR_TARGET_MAX}); treat results as pilot evidence."
            if len(catalog) < MENTOR_MIN_IMAGES
            else None
        ),
        "systems": systems_report,
    }


def run_proxy_dry_run(
    *,
    k: int = 5,
    n_bootstrap: int = 1000,
    seed: int = 42,
    ai_base_url: Optional[str] = None,
) -> Dict[str, Any]:
    """Run end-to-end DB + CLIP pipeline verification using DB category_id as proxy.

    Explicitly labeled ``DERIVED_CATEGORY_PROXY_DRY_RUN`` — NOT human ground truth.
    """
    with get_db() as conn:
        catalog = _fetch_all_catalog_with_embeddings(conn, model_id=DEFAULT_IMAGE_MODEL_ID)

    active_catalog = [
        c for c in catalog if bool(c.get("is_available")) and c.get("embedding") is not None
    ]
    inactive_count = len(catalog) - len(active_catalog)

    # Build derived category proxy ground truth over active catalog item-to-item queries
    ground_truth: Dict[str, Set[str]] = {}
    split_map: Dict[str, str] = {}
    preds: Dict[str, Dict[str, List[str]]] = {
        "B1_category_match": {},
        "B2_color_plus_category": {},
        "B3_phi_long_keyword_scorer": {},
        "M1_clip_exact_cosine": {},
        "M2_clip_rerank_mmr": {},
    }

    for idx, src in enumerate(active_catalog):
        qid = str(src["cake_id"])
        src_cat = str(src.get("category_id") or "")
        split_map[qid] = "dev" if idx % 2 == 0 else "test"
        ground_truth[qid] = {
            str(other["cake_id"])
            for other in active_catalog
            if str(other["cake_id"]) != qid and str(other.get("category_id") or "") == src_cat
        }

        preds["B1_category_match"][qid] = rank_b1_category_match(catalog, source_cake=src, limit=k)
        preds["B2_color_plus_category"][qid] = rank_b2_color_plus_category(catalog, source_cake=src, limit=k)
        preds["B3_phi_long_keyword_scorer"][qid] = rank_b3_phi_long_keyword_scorer(catalog, source_cake=src, limit=k)
        preds["M1_clip_exact_cosine"][qid] = rank_m1_clip_exact_cosine(catalog, source_cake=src, limit=k)
        preds["M2_clip_rerank_mmr"][qid] = rank_m2_clip_rerank_mmr(catalog, source_cake=src, limit=k)

    _, split_digest = lock_split_queries(split_map, split="all")
    systems_report = {
        name: evaluate_system(sys_preds, ground_truth, k=k, n_bootstrap=n_bootstrap, seed=seed)
        for name, sys_preds in preds.items()
    }

    # Live AI :8001 + M2 text query smoke probe (verifies bilingual text pipeline without fake labels)
    text_query_smoke: List[Dict[str, Any]] = []
    id_to_name = {str(c["cake_id"]): str(c["cake_name"]) for c in catalog}
    with httpx.Client(timeout=10.0) as http_client:
        for tq in PILOT_TEXT_QUERIES:
            t0 = time.perf_counter()
            norm_q = normalize_query_vi_to_en(tq["query_text"]) or tq["query_text"]
            emb_res = _call_ai_embed_text(norm_q, ai_base_url=ai_base_url, http_client=http_client)
            top_ids = rank_m2_clip_rerank_mmr(
                catalog,
                query_text=tq["query_text"],
                query_vec=emb_res["embedding"],
                limit=k,
            )
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            text_query_smoke.append(
                {
                    "query_id": tq["query_id"],
                    "query_text": tq["query_text"],
                    "normalized_query": norm_q,
                    "latency_ms": round(elapsed_ms, 2),
                    "top_k": [
                        {"cake_id": cid, "cake_name": id_to_name.get(cid, "")}
                        for cid in top_ids
                    ],
                }
            )

    return {
        "evaluation_mode": "DERIVED_CATEGORY_PROXY_DRY_RUN",
        "is_human_ground_truth": False,
        "scientific_integrity_notice": (
            "THIS FILE IS A DERIVED_CATEGORY_PROXY_DRY_RUN ONLY — NOT HUMAN GROUND TRUTH. "
            "Because relevance here is derived from DB category_id (where 17 of 24 active cakes "
            "share 'Signature Velvet & Fondant'), B1_category_match trivially aligns with the proxy "
            "and Precision@5 values here DO NOT measure true visual/semantic relevance and MUST NOT "
            "be cited to claim Precision@5 >= 80%."
        ),
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "model_id": DEFAULT_IMAGE_MODEL_ID,
        "catalog_total_rows": len(catalog),
        "catalog_active_approved_rows": len(active_catalog),
        "catalog_inactive_pending_rows": inactive_count,
        "pilot_sample_warning": (
            f"n={len(catalog)} total ({len(active_catalog)} active APPROVED) is a pilot catalog "
            f"below the mentor minimum floor (min {MENTOR_MIN_IMAGES}, target {MENTOR_TARGET_MIN}-{MENTOR_TARGET_MAX})."
        ),
        "split": "all",
        "split_lock_sha256_prefix": split_digest,
        "k": k,
        "bootstrap_samples": n_bootstrap,
        "systems": systems_report,
        "live_text_query_smoke": text_query_smoke,
    }


def _build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="CustomCakeAI RQ2 Offline Recommendation Evaluation Harness"
    )
    parser.add_argument("--judgments", type=Path, help="Path to filled human relevance judgments CSV.")
    parser.add_argument(
        "--proxy-dry-run",
        action="store_true",
        help="Run end-to-end DB + CLIP dry-run using DB category_id as DERIVED_CATEGORY_PROXY_DRY_RUN.",
    )
    parser.add_argument(
        "--kappa",
        type=Path,
        help="Compute inter-annotator Cohen's kappa on a filled judgments CSV.",
    )
    parser.add_argument(
        "--export-manifest",
        type=Path,
        help="Export real PostgreSQL cakes catalog to image_manifest.csv.",
    )
    parser.add_argument(
        "--generate-template",
        type=Path,
        help="Generate blank relevance_judgments_template.csv for >=2 human annotators.",
    )
    parser.add_argument("--split", default="all", choices=["all", "dev", "test"])
    parser.add_argument("--annotator", default="consensus")
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--bootstrap-samples", type=int, default=1000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=Path, help="Optional JSON output file path.")
    parser.add_argument("--ai-url", default=None, help="Override AI_SERVICE_URL.")
    return parser


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = _build_arg_parser()
    args = parser.parse_args(argv)

    result: Any = None
    if args.export_manifest:
        rows = export_image_manifest(args.export_manifest)
        result = {"exported_rows": len(rows), "path": str(args.export_manifest)}
    elif args.generate_template:
        count = generate_judgments_template(args.generate_template, seed=args.seed)
        result = {"generated_rows": count, "path": str(args.generate_template)}
    elif args.kappa:
        rows = load_judgments_csv(args.kappa)
        result = compute_kappa_from_rows(rows)
    elif args.judgments:
        result = run_judgments_evaluation(
            args.judgments,
            split=args.split,
            annotator=args.annotator,
            k=args.k,
            n_bootstrap=args.bootstrap_samples,
            seed=args.seed,
            ai_base_url=args.ai_url,
        )
    elif args.proxy_dry_run:
        result = run_proxy_dry_run(
            k=args.k,
            n_bootstrap=args.bootstrap_samples,
            seed=args.seed,
            ai_base_url=args.ai_url,
        )
    else:
        parser.print_help()
        return 1

    serialized = json.dumps(result, indent=2, ensure_ascii=False)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(serialized + "\n", encoding="utf-8")
    print(serialized)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
