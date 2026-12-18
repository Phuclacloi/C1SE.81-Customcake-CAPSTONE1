"""Hybrid CLIP + pgvector + Bilingual Lexical Cake Recommendation Service (RQ2).

Implements the 3-stage recommendation funnel:
- Stage 1 (Candidate Retrieval):
  * Item-to-item: exact pgvector cosine kNN (``LIMIT 20``) within a single ``model_id``.
  * Text query: Vietnamese->English normalization + AI ``/embed-text`` CLIP kNN (top-20)
    fused with whole-word/multi-word bilingual lexical candidates via RRF (``k=60``).
- Stage 2 (Business Filter):
  * Excludes source cake, ``is_available = FALSE``, and sold-out ``READY_TO_EAT`` items
    (``daily_stock <= 0``).
- Stage 3 (Re-rank & Diversity):
  * ``score = cos + 0.10 * same_category + 0.05 * log1p(orders) / log1p(max_orders)``
  * Greedy MMR (``lambda = 0.7``) returning top ``limit`` items with clean plain-text reasons.
- Cold-Start Fallback:
  * Available, in-stock same-category + popular items by order count when a cake has
    no vector or the search query is empty.
"""

from __future__ import annotations

import logging
import math
import re
import unicodedata
import uuid
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

import httpx

from app.core.config import settings
from app.core.database import get_db

logger = logging.getLogger("CustomCakeAI.BE.Recommendation")

DEFAULT_IMAGE_MODEL_ID = "Qdrant/clip-ViT-B-32-vision"
DEFAULT_TEXT_MODEL_ID = "Qdrant/clip-ViT-B-32-text"
DEFAULT_DIM = 512

REASON_SIMILAR_VISUAL = "Similar visual style"
REASON_SAME_CATEGORY = "Same category & style"
REASON_SAME_THEME_STYLE = "Same theme & visual style"
REASON_SIMILAR_DESIGN = "Similar visual design"
REASON_MATCHES_SEARCH = "Matches your search"
REASON_POPULAR = "Popular in bakery"


class AIServiceUnavailableError(RuntimeError):
    """Raised when the AI embedding microservice is unreachable or returns 5xx."""


class CakeNotFoundError(LookupError):
    """Raised when a requested source cake_id does not exist in PostgreSQL."""


class ModelConsistencyError(RuntimeError):
    """Raised if incompatible embedding model_id rows would be mixed on query."""


# Bilingual stop words that do not distinguish cake flavors, styles, or themes
STOP_WORDS: frozenset[str] = frozenset(
    {
        # Vietnamese generic
        "bánh",
        "banh",
        "các",
        "cac",
        "và",
        "va",
        "với",
        "voi",
        "cho",
        "của",
        "cua",
        "loại",
        "loai",
        "mẫu",
        "mau",
        # English generic
        "cake",
        "cakes",
        "with",
        "and",
        "the",
        "a",
        "an",
        "of",
        "in",
        "on",
        "at",
        "to",
        "by",
        "for",
        "from",
        "box",
        "pcs",
        "jar",
        "size",
        "tier",
        "tiers",
        "special",
        "grand",
        "artisan",
        "artisanal",
        "recipe",
        "fresh",
        "daily",
        "premium",
        "delicacies",
        "showcase",
    }
)

# Domain Knowledge Base: Bilingual Culinary & Theme Synonyms
SYNONYM_MAP: Dict[str, str] = {
    # Chocolate cluster
    "socola": "chocolate",
    "sô cô la": "chocolate",
    "so co la": "chocolate",
    "chocolate": "chocolate",
    "choc": "chocolate",
    "cocoa": "chocolate",
    "cacao": "chocolate",
    "fudge": "chocolate",
    "truffle": "chocolate",
    "ganache": "chocolate",
    # Strawberry / Berry cluster
    "strawberry": "strawberry",
    "strawberries": "strawberry",
    "dâu": "strawberry",
    "dau": "strawberry",
    "dâu tây": "strawberry",
    "dau tay": "strawberry",
    "raspberry": "berry",
    "berry": "berry",
    # Matcha cluster
    "matcha": "matcha",
    "greentea": "matcha",
    "green tea": "matcha",
    "trà xanh": "matcha",
    "tra xanh": "matcha",
    "uji": "matcha",
    # Vanilla cluster
    "vanilla": "vanilla",
    "vani": "vanilla",
    # Coffee cluster
    "espresso": "coffee",
    "coffee": "coffee",
    "tiramisu": "coffee",
    "macchiato": "coffee",
    "cà phê": "coffee",
    "ca phe": "coffee",
    # Cheese cluster
    "cheese": "cheese",
    "cheesecake": "cheese",
    "phô mai": "cheese",
    "pho mai": "cheese",
    # Salted Egg
    "trứng muối": "salted_egg",
    "trung muoi": "salted_egg",
    "salted egg": "salted_egg",
    # Mango / Fruit
    "xoài": "mango",
    "xoai": "mango",
    "mango": "mango",
    # Colors / Tiers / Recipients (includes 2-char domain tokens)
    "đỏ": "red",
    "2d": "2d",
    "3d": "3d",
    "mẹ": "mother",
    "bé": "kids",
    "hồng": "pink",
    "trắng": "white",
    "sinh nhật": "birthday",
    "sinh nhat": "birthday",
    "cưới": "wedding",
    "cuoi": "wedding",
    "kỷ niệm": "anniversary",
    "ky niem": "anniversary",
    # Bilingual Theme & Character Motifs
    "xe ô tô": "car",
    "xe o to": "car",
    "ô tô": "car",
    "o to": "car",
    "oto": "car",
    "xe hơi": "car",
    "xe hoi": "car",
    "xe đua": "racing",
    "xe dua": "racing",
    "đôrêmon": "doraemon",
    "đô rê mon": "doraemon",
    "do re mon": "doraemon",
    "doremon": "doraemon",
    "nobita": "doraemon",
    "shizuka": "doraemon",
    "con gấu": "bear",
    "con gau": "bear",
    "gấu bông": "bear",
    "gau bong": "bear",
    "gấu": "bear",
    "gau": "bear",
    "gấu pooh": "pooh",
    "gau pooh": "pooh",
    "con chó": "paw",
    "con cho": "paw",
    "chó": "paw",
    "cún": "paw",
    "khủng long": "dino",
    "khung long": "dino",
    "người nhện": "spider",
    "nguoi nhen": "spider",
    "siêu nhân": "superhero",
    "sieu nhan": "superhero",
    "công chúa": "princess",
    "cong chua": "princess",
    "vũ trụ": "space",
    "vu tru": "space",
    "phi hành gia": "astronaut",
    "phi hanh gia": "astronaut",
    "tên lửa": "rocket",
    "ten lua": "rocket",
    "bóng đá": "soccer",
    "bong da": "soccer",
    "cầu vồng": "rainbow",
    "cau vong": "rainbow",
    "máy xúc": "excavator",
    "may xuc": "excavator",
    "cần cẩu": "crane",
    "can cau": "crane",
    "xe tải": "truck",
    "xe tai": "truck",
    "con thỏ": "bunny",
    "thỏ": "bunny",
    "con hổ": "tiger",
    "con cừu": "lamb",
    "con khỉ": "monkey",
    "hoa": "floral",
    "trái tim": "heart",
    "trai tim": "heart",
    "vương miện": "crown",
    "vuong mien": "crown",
    "bí ngô": "pumpkin",
    "bi ngo": "pumpkin",
}

CANONICAL_TO_CLIP_TERM: Dict[str, str] = {
    "salted_egg": "salted egg",
}

_MULTI_WORD_PHRASES: Tuple[str, ...] = tuple(
    sorted((k for k in SYNONYM_MAP if " " in k), key=len, reverse=True)
)

_TOKEN_SCANNER = re.compile(
    r"(?<!\S)(?:"
    + "|".join(re.escape(phrase) for phrase in _MULTI_WORD_PHRASES)
    + r")(?=\s|$)|(\S+)"
)


def remove_accents(text: str) -> str:
    """Strip Vietnamese diacritics while mapping ``đ/Đ`` to ``d/D``."""
    if not text:
        return ""
    nfd = unicodedata.normalize("NFD", text)
    stripped = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn")
    return stripped.replace("đ", "d").replace("Đ", "D")


def _clean_text_for_tokens(text: str) -> str:
    if not text:
        return ""
    normalized = unicodedata.normalize("NFC", text).lower()
    # Replace punctuation and underscores with spaces while keeping Unicode letters/digits.
    no_punct = re.sub(r"[^\w\s]|_", " ", normalized, flags=re.UNICODE)
    return " ".join(no_punct.split())


def extract_semantic_tokens(text: str) -> List[Dict[str, str]]:
    """Extract semantic tokens from text while fixing multi-word and 2-char bugs.

    - Matches multi-word phrases (e.g. ``cà phê``, ``phô mai``, ``trứng muối``,
      ``salted egg``) BEFORE splitting individual tokens.
    - Retains 2-char domain tokens (e.g. ``đỏ``, ``2d``, ``3d``, ``mẹ``, ``bé``).
    - Guards out 1-char noise tokens (``len < 2``).
    """
    cleaned = _clean_text_for_tokens(text)
    if not cleaned:
        return []

    tokens: List[Dict[str, str]] = []
    for match in _TOKEN_SCANNER.finditer(cleaned):
        raw = match.group(0).strip()
        if len(raw) < 2:
            continue

        unaccented = remove_accents(raw)
        if " " not in raw:
            if raw in STOP_WORDS or unaccented in STOP_WORDS:
                continue

        canonical = SYNONYM_MAP.get(raw) or SYNONYM_MAP.get(unaccented) or unaccented
        tokens.append(
            {
                "original": raw,
                "unaccented": unaccented,
                "canonical": canonical,
            }
        )
    return tokens


def normalize_query_vi_to_en(query: str) -> str:
    """Normalize a bilingual Vietnamese/English query into clean English search terms."""
    tokens = extract_semantic_tokens(query)
    if not tokens:
        return ""

    seen: set[str] = set()
    terms: List[str] = []
    for tok in tokens:
        clip_term = CANONICAL_TO_CLIP_TERM.get(tok["canonical"], tok["canonical"])
        if clip_term not in seen:
            seen.add(clip_term)
            terms.append(clip_term)
    return " ".join(terms)


def lexical_score(
    query: str,
    title: str,
    category: str = "",
    desc: str = "",
) -> float:
    """Compute whole-word bilingual lexical relevance score.

    Scores exact whole-word title match (+100) separately from synonym match (+40)
    regardless of token order in the candidate title, and category/description
    overlap (+15).
    """
    query_tokens = extract_semantic_tokens(query)
    if not query_tokens:
        return 0.0

    title_tokens = extract_semantic_tokens(title)
    desc_tokens = extract_semantic_tokens(f"{category} {desc}".strip())

    title_originals = {t["original"] for t in title_tokens}
    title_unaccented = {t["unaccented"] for t in title_tokens}
    title_canonicals = {t["canonical"] for t in title_tokens}

    desc_originals = {t["original"] for t in desc_tokens}
    desc_unaccented = {t["unaccented"] for t in desc_tokens}
    desc_canonicals = {t["canonical"] for t in desc_tokens}

    score = 0.0
    for qt in query_tokens:
        orig = qt["original"]
        unacc = qt["unaccented"]
        canon = qt["canonical"]

        if orig in title_originals or unacc in title_unaccented:
            score += 100.0
        elif canon in title_canonicals:
            score += 40.0
        elif (
            orig in desc_originals
            or unacc in desc_unaccented
            or canon in desc_canonicals
        ):
            score += 15.0

    return score


def rrf_fuse(
    ranked_lists: Sequence[Sequence[str]],
    k: int = 60,
) -> List[Tuple[str, float]]:
    """Fuse multiple ranked candidate ID lists via Reciprocal Rank Fusion."""
    if k <= 0:
        raise ValueError("RRF constant k must be positive.")

    scores: Dict[str, float] = {}
    for ranked in ranked_lists:
        seen_in_list: set[str] = set()
        rank = 0
        for item_id in ranked:
            key = str(item_id)
            if key in seen_in_list:
                continue
            seen_in_list.add(key)
            rank += 1
            scores[key] = scores.get(key, 0.0) + (1.0 / (k + rank))

    return sorted(scores.items(), key=lambda kv: (-kv[1], kv[0]))


def filter_eligible_candidates(
    candidates: Sequence[Dict[str, Any]],
    source_cake_id: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Stage 2 business filter: drop self, unavailable, and sold-out READY_TO_EAT items."""
    source_norm = str(source_cake_id).lower() if source_cake_id else None
    eligible: List[Dict[str, Any]] = []
    for cand in candidates:
        cid = str(cand.get("cake_id", "")).lower()
        if source_norm and cid == source_norm:
            continue
        if not bool(cand.get("is_available", True)):
            continue
        fulfillment = str(cand.get("fulfillment_type") or "PRE_ORDER").upper()
        stock = int(cand.get("daily_stock") or 0)
        if fulfillment == "READY_TO_EAT" and stock <= 0:
            continue
        eligible.append(dict(cand))
    return eligible


THEME_NOISE_WORDS: frozenset[str] = frozenset(
    {
        "cake",
        "cakes",
        "birthday",
        "anniversary",
        "wedding",
        "bento",
        "set",
        "duo",
        "trio",
        "box",
        "pcs",
        "mini",
        "classic",
        "artisan",
        "artisanal",
        "celebration",
        "number",
        "tier",
        "tiers",
        "fresh",
        "cream",
        "3d",
        "2d",
        "pastel",
        "cute",
        "little",
        "golden",
        "happy",
        "ribbon",
        "sphere",
        "cloud",
        "sky",
        "blue",
        "pink",
        "white",
        "red",
        "green",
        "yellow",
        "black",
        "dark",
        "soft",
        "pure",
        "royal",
        "grand",
        "action",
        "world",
        "track",
        "rescue",
        "party",
        "first",
        "full",
        "month",
        "banquet",
        "sponge",
        "mousse",
        "chiffon",
        "milk",
        "butter",
        "charcoal",
        "crimson",
        "emerald",
        "ivory",
        "blush",
        "rustic",
        "terracotta",
        "palette",
        "fluffy",
        "pearl",
        "lettering",
        "doodle",
        "rosy",
        "cheek",
        "sweetheart",
        "quarry",
        "tower",
        "city",
        "skyline",
        "traffic",
        "adventure",
        "galaxy",
        "orbit",
        "launch",
        "drip",
        "plush",
        "balloon",
        "fantasy",
        "vintage",
        "garden",
        "princess",
        "white",
        "gold",
        "silver",
        "star",
        "stars",
        "french",
        "gift",
        "box",
        "boxes",
        "pcs",
        "holiday",
        "festive",
        "sky",
        "blue",
        "pink",
        "red",
        "green",
        "yellow",
        "black",
        "purple",
        "pastel",
        "sugar",
        "edible",
        "handcrafted",
        "delicate",
        "accent",
        "accents",
        "ribbon",
        "piped",
        "border",
        "borders",
        "man",
        "the",
        "and",
        "with",
        "of",
        "for",
        "from",
        "in",
        "on",
        "to",
        "a",
        "an",
    }
)

THEME_VARIANT_MAP: Dict[str, str] = {
    "cars": "car",
    "bears": "bear",
    "cookies": "cookie",
    "hearts": "heart",
    "dinosaur": "dino",
    "spiderman": "spider",
    "bunnies": "bunny",
    "football": "soccer",
    "cheesecakes": "cheesecake",
    "racers": "racing",
    "strawberries": "strawberry",
    "raspberries": "raspberry",
    "gwagon": "wagon",
}

DISTINCTIVE_MOTIF_TOKENS: frozenset[str] = frozenset(
    {
        "doraemon",
        "spider",
        "iron",
        "avengers",
        "batman",
        "gotham",
        "elsa",
        "anna",
        "frozen",
        "pony",
        "roblox",
        "minecraft",
        "among",
        "paw",
        "patrol",
        "plants",
        "zombies",
        "mcqueen",
        "car",
        "speedway",
        "racing",
        "audi",
        "wagon",
        "excavator",
        "crane",
        "bulldozer",
        "truck",
        "dump",
        "astronaut",
        "rocket",
        "shuttle",
        "apollo",
        "space",
        "pooh",
        "bear",
        "teddy",
        "bunny",
        "rabbit",
        "lamb",
        "tiger",
        "squirrel",
        "dino",
        "snoopy",
        "monkey",
        "duck",
        "soccer",
        "heineken",
        "corona",
        "beer",
        "whiskey",
        "matcha",
        "oreo",
        "tiramisu",
        "cheesecake",
        "panna",
        "cotta",
        "macaron",
        "financier",
        "cookie",
        "strawberry",
        "raspberry",
        "mango",
        "passion",
        "chocolate",
        "velvet",
        "daisy",
        "floral",
        "heart",
        "crown",
        "alphabet",
        "letter",
        "salted",
        "egg",
        "cheese",
        "vanilla",
        "halloween",
        "pumpkin",
        "ghost",
        "christmas",
        "noel",
        "santa",
        "reindeer",
        "snowman",
        "snowflake",
        "naruto",
        "kuromi",
        "kitty",
        "unicorn",
        "mermaid",
        "rose",
        "lotus",
        "sunflower",
        "tulip",
    }
)


def _extract_theme_tokens(title: str) -> set[str]:
    cleaned = _clean_text_for_tokens(title)
    if not cleaned:
        return set()
    tokens: set[str] = set()
    for raw in cleaned.split():
        norm = remove_accents(raw)
        norm = THEME_VARIANT_MAP.get(norm, norm)
        if len(norm) < 2 or norm in THEME_NOISE_WORDS:
            continue
        tokens.add(norm)
    return tokens


def compute_theme_overlap(source_title: str, candidate_title: str) -> float:
    """Compute additive theme/character overlap boost between two cake titles.

    Only distinctive motif/character/flavor tokens (e.g. doraemon, batman, christmas,
    strawberry, matcha, bear) earn a theme boost so generic words in AI descriptions
    (white, gold, star, french, gift, box) never override real CLIP visual similarity.
    """
    src_tokens = _extract_theme_tokens(source_title)
    cand_tokens = _extract_theme_tokens(candidate_title)
    if not src_tokens or not cand_tokens:
        return 0.0

    shared_distinctive = (src_tokens & cand_tokens) & DISTINCTIVE_MOTIF_TOKENS
    if not shared_distinctive:
        return 0.0

    cand_distinctive = cand_tokens & DISTINCTIVE_MOTIF_TOKENS
    overlap_ratio = len(shared_distinctive) / max(1, len(cand_distinctive))
    bonus = 0.15 + 0.15 * overlap_ratio
    return min(0.30, round(bonus, 4))


def rerank_score(
    cos_sim: float,
    same_category: bool,
    order_count: int,
    max_orders: int,
    theme_bonus: float = 0.0,
) -> float:
    """Stage 3 re-ranking score combining similarity, category affinity, theme overlap, and log popularity."""
    pop_norm = (
        math.log1p(max(0, int(order_count))) / math.log1p(int(max_orders))
        if max_orders > 0
        else 0.0
    )
    cat_bonus = 0.10 if same_category else 0.0
    return float(cos_sim) + cat_bonus + 0.05 * pop_norm + float(theme_bonus)


def cosine_similarity(vec_a: Sequence[float], vec_b: Sequence[float]) -> float:
    """Compute cosine similarity between two equal-length vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(float(a) * float(b) for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(float(a) * float(a) for a in vec_a))
    norm_b = math.sqrt(sum(float(b) * float(b) for b in vec_b))
    if norm_a <= 0.0 or norm_b <= 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def _item_pair_similarity(a: Dict[str, Any], b: Dict[str, Any]) -> float:
    emb_a = a.get("embedding")
    emb_b = b.get("embedding")
    if emb_a and emb_b:
        return cosine_similarity(emb_a, emb_b)
    cat_a = a.get("category_id") or a.get("category")
    cat_b = b.get("category_id") or b.get("category")
    if cat_a and cat_b and str(cat_a) == str(cat_b):
        return 1.0
    return 0.0


def mmr_select(
    candidates: Sequence[Dict[str, Any]],
    limit: int = 5,
    lambda_param: float = 0.7,
) -> List[Dict[str, Any]]:
    """Greedy Maximal Marginal Relevance (MMR) selection for top-K diversity."""
    if limit <= 0 or not candidates:
        return []

    remaining = sorted(
        (dict(c) for c in candidates),
        key=lambda c: (-float(c.get("score", 0.0)), str(c.get("cake_id", ""))),
    )
    selected: List[Dict[str, Any]] = [remaining.pop(0)]

    while remaining and len(selected) < limit:
        best_idx = 0
        best_mmr = -float("inf")
        best_score = -float("inf")

        for idx, cand in enumerate(remaining):
            rel = float(cand.get("score", 0.0))
            max_sim = max(_item_pair_similarity(cand, sel) for sel in selected)
            mmr_val = lambda_param * rel - (1.0 - lambda_param) * max_sim
            if mmr_val > best_mmr or (
                math.isclose(mmr_val, best_mmr, rel_tol=1e-9, abs_tol=1e-9)
                and rel > best_score
            ):
                best_mmr = mmr_val
                best_score = rel
                best_idx = idx

        selected.append(remaining.pop(best_idx))

    return selected


def parse_pgvector_text(raw: Any) -> Optional[List[float]]:
    """Parse PostgreSQL ``vector::text`` (e.g. ``[0.1,-0.2,...]``) into floats."""
    if raw is None:
        return None
    if isinstance(raw, (list, tuple)):
        return [float(x) for x in raw]
    text = str(raw).strip()
    if text.startswith("[") and text.endswith("]"):
        inner = text[1:-1].strip()
        if not inner:
            return []
        return [float(x) for x in inner.split(",")]
    return None


def format_pgvector(vec: Sequence[float]) -> str:
    """Serialize float vector into pgvector literal ``[v1,v2,...]``."""
    return "[" + ",".join(f"{float(x):.8f}" for x in vec) + "]"


def _format_item_contract(row: Dict[str, Any], reason: str) -> Dict[str, Any]:
    return {
        "cake_id": str(row["cake_id"]),
        "name": str(row.get("cake_name") or row.get("name") or ""),
        "flavor": row.get("flavor") or "Vanilla",
        "description": row.get("description") or "Artisanal atelier recipe baked fresh daily with premium ingredients.",
        "image": row.get("image_url") or row.get("image") or "",
        "price": float(row.get("base_price") if row.get("base_price") is not None else row.get("price", 0.0)),
        "category": row.get("category_name") or row.get("category"),
        "fulfillment_type": str(row.get("fulfillment_type") or "PRE_ORDER"),
        "daily_stock": int(row.get("daily_stock") or 0),
        "score": round(float(row.get("score", 0.0)), 4),
        "reason": reason,
    }


def _validate_uuid(value: str) -> str:
    try:
        return str(uuid.UUID(str(value).strip()))
    except (ValueError, AttributeError) as exc:
        raise CakeNotFoundError(f"Invalid cake_id '{value}'.") from exc


def _call_ai_embed_text(
    text: str,
    ai_base_url: Optional[str] = None,
    http_client: Optional[httpx.Client] = None,
) -> Dict[str, Any]:
    """Call AI microservice ``POST /api/v1/ai/embed-text`` and raise 503-mapped error on failure."""
    base_url = (ai_base_url or settings.AI_SERVICE_URL).rstrip("/")
    url = f"{base_url}/api/v1/ai/embed-text"
    cleaned = text.strip()[:300]
    if not cleaned:
        raise ValueError("Cannot embed empty text.")

    own_client = http_client is None
    client = http_client or httpx.Client(timeout=10.0)
    try:
        resp = client.post(url, json={"text": cleaned})
    except (httpx.RequestError, httpx.TimeoutException) as exc:
        raise AIServiceUnavailableError(f"AI embedding service unreachable: {exc}") from exc
    finally:
        if own_client:
            client.close()

    if resp.status_code >= 500:
        raise AIServiceUnavailableError(
            f"AI embedding service returned HTTP {resp.status_code}."
        )
    if resp.status_code != 200:
        raise AIServiceUnavailableError(
            f"AI embedding service rejected request (HTTP {resp.status_code})."
        )

    payload = resp.json()
    vec = payload.get("embedding")
    if not isinstance(vec, list) or len(vec) != DEFAULT_DIM:
        raise AIServiceUnavailableError("AI embedding service returned malformed vector.")
    return payload


def _fetch_all_catalog_with_embeddings(
    conn: Any,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
) -> List[Dict[str, Any]]:
    """Fetch active/all catalog cakes left-joined with single-model embeddings and order counts."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                c.cake_id::text AS cake_id,
                c.cake_name,
                c.flavor,
                c.description,
                c.image_url,
                c.base_price,
                c.is_available,
                c.fulfillment_type,
                c.daily_stock,
                c.category_id::text AS category_id,
                cat.category_name,
                ce.model_id,
                ce.embedding::text AS embedding_text,
                COALESCE(ord.order_count, 0) AS order_count
            FROM cakes c
            LEFT JOIN cake_categories cat ON cat.category_id = c.category_id
            LEFT JOIN cake_embeddings ce
                ON ce.cake_id = c.cake_id
                AND ce.model_id = %s
                AND ce.approval_status = 'APPROVED'
            LEFT JOIN (
                SELECT oi.cake_id, SUM(oi.quantity) AS order_count
                FROM order_items oi
                JOIN orders o ON o.order_id = oi.order_id
                WHERE o.order_status <> 'CANCELLED'
                GROUP BY oi.cake_id
            ) ord ON ord.cake_id = c.cake_id
            ORDER BY order_count DESC, c.cake_name ASC;
            """,
            (model_id,),
        )
        rows = list(cur.fetchall())

    for row in rows:
        row["embedding"] = parse_pgvector_text(row.pop("embedding_text", None))
        row["order_count"] = int(row.get("order_count") or 0)
    return rows


def _fetch_knn_candidates(
    conn: Any,
    query_vec: Sequence[float],
    *,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
    exclude_cake_id: Optional[str] = None,
    limit: int = 20,
) -> List[Dict[str, Any]]:
    """Run Stage 1 exact pgvector cosine distance kNN within a single ``model_id``."""
    vec_literal = format_pgvector(query_vec)
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT
                c.cake_id::text AS cake_id,
                c.cake_name,
                c.flavor,
                c.description,
                c.image_url,
                c.base_price,
                c.is_available,
                c.fulfillment_type,
                c.daily_stock,
                c.category_id::text AS category_id,
                cat.category_name,
                ce.model_id,
                ce.embedding::text AS embedding_text,
                (1.0 - (ce.embedding <=> %s::vector)) AS cos_sim,
                COALESCE(ord.order_count, 0) AS order_count
            FROM cake_embeddings ce
            JOIN cakes c ON c.cake_id = ce.cake_id
            LEFT JOIN cake_categories cat ON cat.category_id = c.category_id
            LEFT JOIN (
                SELECT oi.cake_id, SUM(oi.quantity) AS order_count
                FROM order_items oi
                JOIN orders o ON o.order_id = oi.order_id
                WHERE o.order_status <> 'CANCELLED'
                GROUP BY oi.cake_id
            ) ord ON ord.cake_id = c.cake_id
            WHERE ce.model_id = %s
              AND ce.approval_status = 'APPROVED'
              AND (%s::uuid IS NULL OR c.cake_id <> %s::uuid)
            ORDER BY ce.embedding <=> %s::vector ASC
            LIMIT %s;
            """,
            (vec_literal, model_id, exclude_cake_id, exclude_cake_id, vec_literal, limit),
        )
        rows = list(cur.fetchall())

    distinct_models = {str(r["model_id"]) for r in rows if r.get("model_id")}
    if len(distinct_models) > 1 or (distinct_models and model_id not in distinct_models):
        raise ModelConsistencyError(
            f"Mixed embedding models detected in query result: {distinct_models}"
        )

    for row in rows:
        row["embedding"] = parse_pgvector_text(row.pop("embedding_text", None))
        row["cos_sim"] = float(row.get("cos_sim") or 0.0)
        row["order_count"] = int(row.get("order_count") or 0)
    return rows


def _cold_start_recommendations(
    conn: Any,
    *,
    source_cake_id: Optional[str] = None,
    source_category_id: Optional[str] = None,
    limit: int = 5,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
) -> List[Dict[str, Any]]:
    """Cold-start fallback returning available, in-stock same-category + popular cakes."""
    all_rows = _fetch_all_catalog_with_embeddings(conn, model_id=model_id)
    eligible = filter_eligible_candidates(all_rows, source_cake_id=source_cake_id)
    if not eligible:
        return []

    max_orders = max((r["order_count"] for r in eligible), default=0)
    for row in eligible:
        same_cat = bool(
            source_category_id and row.get("category_id") == source_category_id
        )
        pop_norm = (
            math.log1p(row["order_count"]) / math.log1p(max_orders)
            if max_orders > 0
            else 0.0
        )
        row["score"] = (0.50 if same_cat else 0.0) + 0.50 * pop_norm
        row["_same_cat"] = same_cat

    eligible.sort(
        key=lambda r: (
            not r["_same_cat"],
            -r["order_count"],
            -float(r["score"]),
            str(r["cake_name"]),
        )
    )
    selected = eligible[:limit]
    return [
        _format_item_contract(
            r,
            reason=REASON_SAME_CATEGORY if r["_same_cat"] else REASON_POPULAR,
        )
        for r in selected
    ]


def recommend_for_cake(
    cake_id: str,
    *,
    limit: int = 5,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
) -> Dict[str, Any]:
    """Item-to-item cake recommendation using exact pgvector kNN + theme overlap + Stage 2/3 + MMR."""
    normalized_id = _validate_uuid(cake_id)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT c.cake_id::text AS cake_id, c.cake_name, c.category_id::text AS category_id
                FROM cakes c
                WHERE c.cake_id = %s::uuid;
                """,
                (normalized_id,),
            )
            cake_row = cur.fetchone()
            if not cake_row:
                raise CakeNotFoundError(f"Cake '{normalized_id}' not found.")

            source_cake_name = str(cake_row.get("cake_name") or "")
            source_category_id = cake_row.get("category_id")
            cur.execute(
                """
                SELECT embedding::text AS embedding_text, model_id
                FROM cake_embeddings
                WHERE cake_id = %s::uuid AND model_id = %s;
                """,
                (normalized_id, model_id),
            )
            emb_row = cur.fetchone()

        source_vec = parse_pgvector_text(emb_row["embedding_text"]) if emb_row else None
        if not source_vec:
            items = _cold_start_recommendations(
                conn,
                source_cake_id=normalized_id,
                source_category_id=source_category_id,
                limit=limit,
                model_id=model_id,
            )
            return {
                "source_cake_id": normalized_id,
                "model_id": model_id,
                "items": items,
            }

        raw_candidates = _fetch_knn_candidates(
            conn,
            source_vec,
            model_id=model_id,
            exclude_cake_id=normalized_id,
            limit=40,
        )

        # Merge any theme-matching catalog items outside visual top-40 so distinct
        # poses/lighting of the same character/theme always enter Stage 2/3.
        seen_ids = {str(r["cake_id"]) for r in raw_candidates}
        all_catalog = _fetch_all_catalog_with_embeddings(conn, model_id=model_id)
        for cat_row in all_catalog:
            cid = str(cat_row["cake_id"])
            if cid == normalized_id or cid in seen_ids:
                continue
            if compute_theme_overlap(source_cake_name, str(cat_row.get("cake_name") or "")) > 0.0:
                merged = dict(cat_row)
                merged["cos_sim"] = (
                    cosine_similarity(source_vec, cat_row["embedding"])
                    if cat_row.get("embedding")
                    else 0.0
                )
                raw_candidates.append(merged)
                seen_ids.add(cid)

        # Stage 2: Business Filter
        eligible = filter_eligible_candidates(raw_candidates, source_cake_id=normalized_id)
        if not eligible:
            items = _cold_start_recommendations(
                conn,
                source_cake_id=normalized_id,
                source_category_id=source_category_id,
                limit=limit,
                model_id=model_id,
            )
            return {
                "source_cake_id": normalized_id,
                "model_id": model_id,
                "items": items,
            }

        # Stage 3: Re-rank (CLIP + category + theme overlap + popularity) + Greedy MMR
        max_orders = max((r["order_count"] for r in eligible), default=0)
        for row in eligible:
            same_cat = bool(
                source_category_id and row.get("category_id") == source_category_id
            )
            theme_bonus = compute_theme_overlap(
                source_cake_name, str(row.get("cake_name") or "")
            )
            row["score"] = rerank_score(
                row["cos_sim"],
                same_category=same_cat,
                order_count=row["order_count"],
                max_orders=max_orders,
                theme_bonus=theme_bonus,
            )
            if theme_bonus > 0.0:
                row["_reason"] = REASON_SAME_THEME_STYLE
            elif same_cat:
                row["_reason"] = REASON_SAME_CATEGORY
            else:
                row["_reason"] = REASON_SIMILAR_DESIGN

        selected = mmr_select(eligible, limit=limit, lambda_param=0.88)
        items = [_format_item_contract(r, reason=r["_reason"]) for r in selected]
        return {
            "source_cake_id": normalized_id,
            "model_id": model_id,
            "items": items,
        }


def recommend_by_query(
    query: str = "",
    *,
    cake_id: Optional[str] = None,
    limit: int = 5,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
    ai_base_url: Optional[str] = None,
    http_client: Optional[httpx.Client] = None,
) -> Dict[str, Any]:
    """Hybrid text search recommendation (CLIP text kNN + lexical RRF + Stage 2/3 + MMR)."""
    raw_query = (query or "").strip()
    source_cake_id: Optional[str] = None
    source_category_id: Optional[str] = None

    with get_db() as conn:
        if cake_id and cake_id.strip():
            source_cake_id = _validate_uuid(cake_id)
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT category_id::text AS category_id FROM cakes WHERE cake_id = %s::uuid;",
                    (source_cake_id,),
                )
                src = cur.fetchone()
                if src:
                    source_category_id = src.get("category_id")

        # Empty or 1-char query -> Cold-start fallback (no noise matching, no AI call)
        if len(raw_query) < 2:
            if source_cake_id and not raw_query:
                item_res = recommend_for_cake(
                    source_cake_id, limit=limit, model_id=model_id
                )
                return {
                    "query": raw_query,
                    "normalized_query": "",
                    "model_id": model_id,
                    "items": item_res["items"],
                }

            items = _cold_start_recommendations(
                conn,
                source_cake_id=source_cake_id,
                source_category_id=source_category_id,
                limit=limit,
                model_id=model_id,
            )
            return {
                "query": raw_query,
                "normalized_query": "",
                "model_id": model_id,
                "items": items,
            }

        normalized_query = normalize_query_vi_to_en(raw_query)
        embed_input = normalized_query or raw_query

        # Call AI /embed-text (raises AIServiceUnavailableError -> HTTP 503 if down/5xx)
        emb_res = _call_ai_embed_text(
            embed_input, ai_base_url=ai_base_url, http_client=http_client
        )
        query_vec = emb_res["embedding"]

        # Stage 1A: Exact pgvector cosine top-20
        vector_candidates = _fetch_knn_candidates(
            conn,
            query_vec,
            model_id=model_id,
            exclude_cake_id=source_cake_id,
            limit=20,
        )
        vector_eligible = filter_eligible_candidates(
            vector_candidates, source_cake_id=source_cake_id
        )

        # Stage 1B: Bilingual lexical candidates over eligible catalog
        all_catalog = _fetch_all_catalog_with_embeddings(conn, model_id=model_id)
        catalog_eligible = filter_eligible_candidates(
            all_catalog, source_cake_id=source_cake_id
        )

        by_id: Dict[str, Dict[str, Any]] = {
            str(r["cake_id"]): r for r in catalog_eligible
        }
        for vr in vector_eligible:
            cid = str(vr["cake_id"])
            if cid in by_id:
                by_id[cid]["cos_sim"] = vr["cos_sim"]
            else:
                by_id[cid] = vr

        for row in by_id.values():
            if "cos_sim" not in row:
                row["cos_sim"] = (
                    cosine_similarity(query_vec, row["embedding"])
                    if row.get("embedding")
                    else 0.0
                )

        lexical_scored: List[Tuple[str, float]] = []
        for cid, row in by_id.items():
            l_score = lexical_score(
                raw_query,
                str(row.get("cake_name") or ""),
                category=str(row.get("category_name") or ""),
            )
            row["lexical_score"] = l_score
            if l_score > 0.0:
                lexical_scored.append((cid, l_score))

        lexical_scored.sort(
            key=lambda kv: (-kv[1], -by_id[kv[0]].get("cos_sim", 0.0), kv[0])
        )
        lexical_ranked_ids = [cid for cid, _ in lexical_scored[:20]]
        vector_ranked_ids = [str(r["cake_id"]) for r in vector_eligible[:20]]

        # Stage 1 Fusion: Reciprocal Rank Fusion (k=60)
        fused = rrf_fuse([vector_ranked_ids, lexical_ranked_ids], k=60)
        if not fused:
            return {
                "query": raw_query,
                "normalized_query": normalized_query,
                "model_id": model_id,
                "items": [],
            }

        top_fused = fused[:20]
        max_rrf_theoretical = 2.0 / 61.0
        pool: List[Dict[str, Any]] = []
        for cid, rrf_val in top_fused:
            if cid in by_id:
                cand = dict(by_id[cid])
                cand["rrf_score"] = rrf_val
                pool.append(cand)

        # Stage 3: Re-rank + Greedy MMR
        max_orders = max((r["order_count"] for r in pool), default=0)
        for cand in pool:
            same_cat = bool(
                source_category_id and cand.get("category_id") == source_category_id
            )
            cos_clamped = max(0.0, float(cand.get("cos_sim") or 0.0))
            rrf_norm = float(cand.get("rrf_score") or 0.0) / max_rrf_theoretical
            blended_rel = 0.40 * cos_clamped + 0.60 * rrf_norm
            cand["score"] = rerank_score(
                blended_rel,
                same_category=same_cat,
                order_count=cand["order_count"],
                max_orders=max_orders,
            )

        selected = mmr_select(pool, limit=limit, lambda_param=0.7)
        items = [_format_item_contract(r, reason=REASON_MATCHES_SEARCH) for r in selected]
        return {
            "query": raw_query,
            "normalized_query": normalized_query,
            "model_id": model_id,
            "items": items,
        }


def _call_ai_embed_image(
    image_url: str,
    ai_base_url: Optional[str] = None,
    http_client: Optional[httpx.Client] = None,
) -> Dict[str, Any]:
    """Call AI microservice ``POST /api/v1/ai/embed-image`` to compute a CLIP vision vector."""
    import base64
    import os
    from pathlib import Path
    from urllib.parse import urlsplit

    cleaned = (image_url or "").strip()
    if not cleaned:
        raise ValueError("Cannot embed empty image_url.")

    minio_internal = (os.getenv("AWS_ENDPOINT") or "http://minio:9000").rstrip("/")
    frontend_url_env = (os.getenv("FRONTEND_URL") or "").strip().rstrip("/")
    frontend_host = (urlsplit(frontend_url_env).hostname or "").lower() if frontend_url_env else ""
    minio_parsed = urlsplit(minio_internal)
    minio_origin = (
        (minio_parsed.scheme or "http").lower(),
        (minio_parsed.hostname or "minio").lower(),
        minio_parsed.port or (443 if (minio_parsed.scheme or "").lower() == "https" else 80),
    )

    if cleaned.startswith("data:image/"):
        req_payload: Dict[str, str] = {"image_b64": cleaned}
    elif cleaned.startswith("/media/"):
        # Fast Docker-internal MinIO object fetch: /media/<bucket>/<key> -> http://minio:9000/<bucket>/<key>
        rel_obj = cleaned[len("/media/"):].lstrip("/")
        req_payload = {"image_url": f"{minio_internal}/{rel_obj}"}
    elif cleaned.startswith("/uploads/"):
        uploads_dir = Path(os.getenv("UPLOADS_DIR", "/app/uploads"))
        candidate = (uploads_dir / cleaned[len("/uploads/"):].lstrip("/")).resolve()
        if not candidate.exists() or not candidate.is_file():
            raise ValueError(f"Uploaded image not found: {cleaned[:64]}")
        req_payload = {"image_b64": base64.b64encode(candidate.read_bytes()).decode("ascii")}
    elif cleaned.startswith("/"):
        # Local static frontend image (e.g., /images/cakes/...) — try local workspace or internal frontend container
        resolved_bytes = None
        for root_dir in (Path("/app/public"), Path("CODE/FE_cakeAI/public"), Path("../FE_cakeAI/public")):
            cand = (root_dir / cleaned.lstrip("/")).resolve()
            if cand.exists() and cand.is_file():
                resolved_bytes = cand.read_bytes()
                break
        if resolved_bytes is None:
            try:
                fe_resp = httpx.get(f"http://frontend:3000{cleaned}", timeout=8.0)
                if fe_resp.status_code == 200 and fe_resp.content:
                    resolved_bytes = fe_resp.content
            except Exception:
                pass
        if not resolved_bytes:
            raise ValueError(f"Unable to load relative image path: {cleaned[:64]}")
        req_payload = {"image_b64": base64.b64encode(resolved_bytes).decode("ascii")}
    elif cleaned.startswith(("http://", "https://")):
        parsed = urlsplit(cleaned)
        if parsed.username or parsed.password:
            raise ValueError("Image URL origin is not allowlisted for vision embedding.")
        scheme = (parsed.scheme or "").lower()
        hostname = (parsed.hostname or "").lower()
        try:
            port = parsed.port or (443 if scheme == "https" else 80)
        except ValueError as exc:
            raise ValueError("Image URL contains an invalid port.") from exc

        # Rewrite own-domain /media/<bucket>/<key> directly to internal MinIO origin for zero-latency fetch
        if parsed.path.startswith("/media/") and hostname in {"customcakeai.store", "www.customcakeai.store", frontend_host}:
            rel_obj = parsed.path[len("/media/"):].lstrip("/")
            req_payload = {"image_url": f"{minio_internal}/{rel_obj}"}
        else:
            allowlisted_origins = {
                ("https", "lh3.googleusercontent.com", 443),
                ("https", "images.unsplash.com", 443),
                ("https", "customcakeai.store", 443),
                ("http", "127.0.0.1", 9000),
                ("http", "localhost", 9000),
                ("http", "minio", 9000),
                minio_origin,
            }
            if frontend_host:
                allowlisted_origins.add(("https", frontend_host, 443))
            if (scheme, hostname, port) not in allowlisted_origins:
                raise ValueError("Image URL origin is not allowlisted for vision embedding.")
            req_payload = {"image_url": cleaned}
    else:
        raise ValueError(f"Unsupported image_url format: {cleaned[:64]}")

    base_url = (ai_base_url or settings.AI_SERVICE_URL).rstrip("/")
    url = f"{base_url}/api/v1/ai/embed-image"

    own_client = http_client is None
    client = http_client or httpx.Client(timeout=45.0)
    try:
        resp = client.post(url, json=req_payload)
    except (httpx.RequestError, httpx.TimeoutException) as exc:
        raise AIServiceUnavailableError(f"AI embedding service unreachable: {exc}") from exc
    finally:
        if own_client:
            client.close()

    if resp.status_code >= 500:
        raise AIServiceUnavailableError(
            f"AI embedding service returned HTTP {resp.status_code}."
        )
    if resp.status_code != 200:
        raise AIServiceUnavailableError(
            f"AI embedding service rejected image request (HTTP {resp.status_code})."
        )

    payload = resp.json()
    vec = payload.get("embedding")
    if not isinstance(vec, list) or len(vec) != DEFAULT_DIM:
        raise AIServiceUnavailableError("AI embedding service returned malformed vision vector.")
    return payload


def recommend_by_image(
    image_url: str,
    *,
    query_text: str = "",
    limit: int = 5,
    model_id: str = DEFAULT_IMAGE_MODEL_ID,
    ai_base_url: Optional[str] = None,
    http_client: Optional[httpx.Client] = None,
) -> Dict[str, Any]:
    """Recommend catalog cakes matching a Studio-generated concept image via CLIP + pgvector kNN."""
    cleaned_img = (image_url or "").strip()
    cleaned_query = (query_text or "").strip()
    if not cleaned_img:
        return recommend_by_query(
            query=cleaned_query,
            limit=limit,
            model_id=model_id,
            ai_base_url=ai_base_url,
            http_client=http_client,
        )

    emb_res = _call_ai_embed_image(
        cleaned_img, ai_base_url=ai_base_url, http_client=http_client
    )
    image_vec = emb_res["embedding"]

    with get_db() as conn:
        raw_candidates = _fetch_knn_candidates(
            conn,
            image_vec,
            model_id=model_id,
            limit=40,
        )

        # Merge theme-matching catalog items when prompt/title context is available
        if cleaned_query:
            normalized_q = normalize_query_vi_to_en(cleaned_query) or cleaned_query
            seen_ids = {str(r["cake_id"]) for r in raw_candidates}
            all_catalog = _fetch_all_catalog_with_embeddings(conn, model_id=model_id)
            for cat_row in all_catalog:
                cid = str(cat_row["cake_id"])
                if cid in seen_ids:
                    continue
                if compute_theme_overlap(normalized_q, str(cat_row.get("cake_name") or "")) > 0.0:
                    merged = dict(cat_row)
                    merged["cos_sim"] = (
                        cosine_similarity(image_vec, cat_row["embedding"])
                        if cat_row.get("embedding")
                        else 0.0
                    )
                    raw_candidates.append(merged)
                    seen_ids.add(cid)

        eligible = filter_eligible_candidates(raw_candidates)
        if not eligible:
            items = _cold_start_recommendations(
                conn,
                limit=limit,
                model_id=model_id,
            )
            return {
                "image_url": cleaned_img,
                "query": cleaned_query,
                "model_id": model_id,
                "items": items,
            }

        max_orders = max((r["order_count"] for r in eligible), default=0)
        normalized_q = normalize_query_vi_to_en(cleaned_query) if cleaned_query else ""
        for row in eligible:
            theme_bonus = (
                compute_theme_overlap(normalized_q or cleaned_query, str(row.get("cake_name") or ""))
                if cleaned_query
                else 0.0
            )
            row["score"] = rerank_score(
                float(row.get("cos_sim") or 0.0),
                same_category=False,
                order_count=row["order_count"],
                max_orders=max_orders,
                theme_bonus=theme_bonus,
            )
            row["_reason"] = REASON_SAME_THEME_STYLE if theme_bonus > 0.0 else REASON_SIMILAR_VISUAL

        selected = mmr_select(eligible, limit=limit, lambda_param=0.88)
        items = [_format_item_contract(r, reason=r["_reason"]) for r in selected]
        return {
            "image_url": cleaned_img,
            "query": cleaned_query,
            "model_id": model_id,
            "items": items,
        }


def index_single_cake_embedding(
    cake_id: str,
    image_url: str,
    is_available: bool = True,
    ai_base_url: Optional[str] = None,
) -> bool:
    """Auto-index or refresh CLIP embedding for a newly created/updated catalog cake.

    Designed for FastAPI ``BackgroundTasks`` after Sales creates or updates a cake so
    recommendations work immediately without running CLI scripts. Never raises on failure.
    """
    try:
        from scripts.embed_catalog import (
            DEFAULT_PROVIDER,
            _infer_image_license,
            build_embed_image_payload,
            request_image_embedding,
            upsert_cake_embedding,
        )

        payload, image_source = build_embed_image_payload(image_url)
        base_url = (ai_base_url or settings.AI_SERVICE_URL).rstrip("/")
        with httpx.Client(timeout=20.0) as client:
            emb_data = request_image_embedding(client, base_url, payload)

        with get_db() as conn:
            upsert_cake_embedding(
                conn,
                cake_id=str(cake_id),
                provider=DEFAULT_PROVIDER,
                model_id=str(emb_data.get("model_id") or DEFAULT_IMAGE_MODEL_ID),
                model_version=str(emb_data.get("model_version") or "fastembed"),
                dim=int(emb_data.get("dim") or len(emb_data["embedding"])),
                normalized=bool(emb_data.get("normalized", True)),
                embedding=emb_data["embedding"],
                image_source=image_source,
                image_license=_infer_image_license(image_source),
                approval_status="APPROVED" if is_available else "PENDING",
            )
        logger.info("Auto-embedded catalog cake %s (%s)", cake_id, image_source)
        return True
    except Exception as exc:
        logger.warning("Auto-embed skipped for cake %s (%s): %s", cake_id, image_url, exc)
        return False
