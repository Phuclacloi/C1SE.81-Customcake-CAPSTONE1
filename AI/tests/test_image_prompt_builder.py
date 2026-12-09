import sys
from pathlib import Path

import pytest

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.services.image_prompt_builder import OCCASION_DECOR, build_image_prompt


def test_build_image_prompt_single_tier_with_exact_lettering():
    prompt = build_image_prompt(
        theme_en="Doraemon character celebration theme",
        occasion="Birthday",
        tiers=1,
        diameter_cm=20,
        frosting_color="Fresh Mint",
        lettering_text="Chúc mừng sinh nhật Trang",
    )
    assert prompt.startswith(
        "A photorealistic professional bakery photograph of ONE real edible cake"
    )
    assert "single-tier, 20 cm base" in prompt
    assert "interior sponge invisible" in prompt
    assert (
        "cake body and piping completely covered in Fresh Mint buttercream (exterior color is Fresh Mint)"
        in prompt
    )
    assert (
        "theme: Doraemon character celebration theme (toppers and figurines keep their own characteristic colors)"
        in prompt
    )
    assert (
        'a small edible plaque with EXACTLY this text and no other: "Chúc mừng sinh nhật Trang".'
        in prompt
    )
    assert prompt.endswith(
        "Do not add any other writing. Do not add an age or a greeting."
    )


def test_build_image_prompt_two_tier_empty_lettering_forbids_all_text():
    prompt = build_image_prompt(
        theme_en="Nobita and Doraemon character celebration theme",
        occasion="Birthday",
        tiers=2,
        diameter_cm=24,
        frosting_color="Sky Blue",
        lettering_text="",
    )
    assert "two-tier, 24 cm base" in prompt
    assert "NO text, letters, numbers or ages anywhere on the cake or plaque." in prompt
    assert "Happy Birthday" not in prompt
    assert "Do not add any other writing. Do not add an age or a greeting." in prompt


@pytest.mark.parametrize(
    "occasion",
    [
        "Wedding Banquet",
        "Anniversary",
        "Teachers' Day Celebration",
        "Celebration & Party",
        "Corporate & School Event",
        "Gratitude & Appreciation",
    ],
)
def test_non_birthday_occasions_never_mention_birthday_or_candles(occasion: str):
    prompt = build_image_prompt(
        theme_en="Artisanal pastel sugar rose garden floral theme",
        occasion=occasion,
        tiers=1,
        diameter_cm=20,
        frosting_color="Pastel Rose",
        lettering_text="",
    )
    assert occasion in OCCASION_DECOR
    assert "birthday" not in prompt.lower()
    assert "candle" not in prompt.lower()


def test_non_english_theme_adds_visual_only_guard():
    prompt = build_image_prompt(
        theme_en="Bánh kem hoa cúc",
        occasion="Gratitude & Appreciation",
        tiers=1,
        diameter_cm=20,
        frosting_color="Pastel Lemon",
        lettering_text="",
    )
    assert "do not write description words as text on the cake" in prompt.lower()


def test_multi_theme_prompt_includes_spatial_harmony_and_clean_bakery_guards():
    prompt = build_image_prompt(
        theme_en=(
            "cute 3D fondant baby dinosaurs, combined with sleek retro space rocket topper "
            "and handcrafted edible golden sunflowers"
        ),
        occasion="Birthday",
        tiers=1,
        diameter_cm=20,
        frosting_color="Fresh Mint",
        lettering_text="",
    )
    assert "Place the hero topper centerpiece cleanly at the top center" in prompt
    assert "clean bakery presentation without any shop name tags, stickers, or watermarks" in prompt
    assert "exterior color is Fresh Mint" in prompt
    assert "dinosaurs" in prompt.lower()
    assert "rocket" in prompt.lower()
    assert "sunflowers" in prompt.lower()

