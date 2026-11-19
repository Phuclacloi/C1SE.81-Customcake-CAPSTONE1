import re
from typing import Dict, List, Optional

OCCASION_DECOR: Dict[str, str] = {
    "Birthday": "festive celebration styling with subtle birthday candles and delicate piped borders",
    "Wedding Banquet": "elegant ceremonial bridal styling with delicate Lambeth ruffles and pearl piping",
    "Anniversary": "romantic commemorative styling with fine piped rosettes and pearl accents",
    "Teachers' Day Celebration": "dignified educator tribute styling with edible sugar open book, golden quill, and gratitude floral accents",
    "Celebration & Party": "polished artisanal celebration styling with clean piped shell borders",
    "Corporate & School Event": "refined formal event styling with crisp architectural piping",
    "Gratitude & Appreciation": "warm appreciation styling with delicate handcrafted sugar blossoms",
}

_NON_ENGLISH_HINT = re.compile(
    r"[^\x00-\x7F]|\b(?:banh|tao|mau|tang|sinh|nhat|chu|de|xanh|do|hong|trang|vang|tim|thay|co|ngay|cuoi)\b",
    re.IGNORECASE,
)

_MULTI_MOTIF_CONNECTOR = re.compile(
    r"(?:,|;|\+|\bcombined\s+with\b|\band\b|\bwith\b)",
    re.IGNORECASE,
)


def _has_multiple_motifs(theme_en: str) -> bool:
    """Detect whether an open-ended theme combines 2+ distinct visual motifs."""
    # Ignore connectors inside single-theme descriptor tails after "with edible" / "and fluffy clouds"
    head = re.split(r"\bwith\s+edible\b", theme_en, maxsplit=1, flags=re.IGNORECASE)[0]
    parts = [p.strip() for p in _MULTI_MOTIF_CONNECTOR.split(head) if len(p.strip()) >= 3]
    # Note: a single theme like "Nobita and Doraemon character celebration" is a single family unless combined_with / comma / +
    if "combined with" in theme_en.lower() or "+" in theme_en or "," in head or ";" in head:
        return len(parts) >= 2
    if re.search(r"\b(?:and|with)\b", head, re.IGNORECASE) and not re.search(
        r"\b(?:nobita|shizuka|doraemon)\s+and\s+doraemon\b", head, re.IGNORECASE
    ):
        return len(parts) >= 2
    return False


def build_image_prompt(
    *,
    theme_en: str,
    occasion: str,
    tiers: int,
    diameter_cm: float,
    frosting_color: str,
    lettering_text: str,
    matched_themes: Optional[List[str]] = None,
) -> str:
    """
    Build a deterministic, conflict-safe bakery photography prompt from confirmed cake specs.
    Supports open-ended single, combined (2-3 fused motifs), and novel themes with spatial harmony
    and clean bakery presentation guards.
    """
    clean_theme = re.sub(r"\s+", " ", (theme_en or "").strip()) or f"{occasion or 'Celebration'} cake"
    clean_occasion = (occasion or "Celebration & Party").strip()
    clean_color = (frosting_color or "Butter Cream").strip()
    clean_lettering = re.sub(r"\s+", " ", (lettering_text or "").strip())

    tier_label = "two-tier" if int(tiers) >= 2 else "single-tier"
    tier_step_note = (
        "with a visibly smaller upper tier centered atop the lower tier"
        if int(tiers) >= 2
        else "with clean cylindrical proportions"
    )
    base_cm = int(round(float(diameter_cm or 20)))

    decor_phrase = OCCASION_DECOR.get(
        clean_occasion,
        OCCASION_DECOR["Celebration & Party"],
    )

    is_multi_theme = bool(matched_themes and len(matched_themes) >= 2) or _has_multiple_motifs(clean_theme)
    spatial_harmony_clause = (
        "Place the hero topper centerpiece cleanly at the top center, and space supporting theme toppers neatly along the upper rim and front/side wrap so every motif is clearly visible without overcrowding,"
        if is_multi_theme
        else ""
    )

    non_english_guard = ""
    if _NON_ENGLISH_HINT.search(clean_theme):
        non_english_guard = " Treat theme description purely as visual decoration; do not write description words as text on the cake."

    if clean_lettering:
        plaque_clause = f'a small edible plaque with EXACTLY this text and no other: "{clean_lettering}".'
    else:
        plaque_clause = "NO text, letters, numbers or ages anywhere on the cake or plaque."

    parts = [
        "A photorealistic professional bakery photograph of ONE real edible cake,",
        f"{tier_label}, {base_cm} cm base {tier_step_note}, whole uncut cake on a clean ceramic stand (no cut slice, interior sponge invisible),",
        f"cake body and piping completely covered in {clean_color} buttercream (exterior color is {clean_color}),",
        f"theme: {clean_theme} (toppers and figurines keep their own characteristic colors),{non_english_guard}",
        spatial_harmony_clause,
        f"{decor_phrase},",
        "clean bakery presentation without any shop name tags, stickers, or watermarks,",
        plaque_clause,
        "Soft studio lighting, centered composition.",
        "Do not add any other writing. Do not add an age or a greeting.",
    ]
    return " ".join(part.strip() for part in parts if part and part.strip())
