import json
import sys
from pathlib import Path

import httpx
import pytest

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.api.v1 import endpoints
from app.services.gemini_service import GeminiSynthesisService
from app.services.spec_extractor import (
    VALID_DIAMETERS,
    VALID_FROSTINGS,
    VALID_OCCASIONS,
    VALID_SPONGES,
    extract_specs,
)


def test_doraemon_green_vietnamese_greeting_trang_conflict_safe():
    res = extract_specs(
        "tạo bánh sinh nhật màu xanh lá cây chủ đề doreamon chúc mừng sinh nhật trang"
    )
    specs = res["specs"]
    sources = res["sources"]
    hints = res["prompt_hints"]

    assert specs["occasion"] == "Birthday"
    assert sources["occasion"] == "prompt"

    assert specs["frosting_color"] == "Fresh Mint"
    assert sources["frosting_color"] == "prompt"
    assert "closest bakery shade" not in specs["frosting_explanation"].lower()

    assert specs["lettering_text"] == "Chúc mừng sinh nhật Trang"
    assert sources["lettering_text"] == "prompt"

    assert hints["theme_slug"] == "doraemon"
    assert "doraemon" in hints["theme_en"].lower()
    assert specs["frosting_color"] in VALID_FROSTINGS
    assert hints["explicit_extracted"] == {
        "occasion": "Birthday",
        "frosting_color": "Fresh Mint",
        "lettering_text": "Chúc mừng sinh nhật Trang",
    }


def test_nobita_prompt_maps_to_doraemon_family_without_inventing_lettering():
    res = extract_specs("Tạo bánh sinh nhật Nobita.")
    assert res["specs"]["occasion"] == "Birthday"
    assert res["specs"]["frosting_color"] == "Sky Blue"
    assert res["sources"]["frosting_color"] == "theme"
    assert res["specs"]["lettering_text"] == ""
    assert res["sources"]["lettering_text"] == "default"
    assert res["prompt_hints"]["theme_slug"] == "doraemon"
    assert "nobita" in res["prompt_hints"]["theme_en"].lower()
    assert "doraemon" in res["prompt_hints"]["theme_en"].lower()


def test_whole_word_and_person_name_boundaries():
    # "Trang" and "đô-rê-mon" must not match Pure White or Ruby Red
    res1 = extract_specs("bánh kem cho Trang chủ đề đô-rê-mon")
    assert res1["prompt_hints"]["theme_slug"] == "doraemon"
    assert res1["specs"]["frosting_color"] == "Sky Blue"
    assert res1["sources"]["frosting_color"] == "theme"
    assert res1["specs"]["lettering_text"] == ""

    # "socola" must not match "cô" (Teachers' Day); "trái tim" must not match "tím" (Baby Lavender)
    res2 = extract_specs("bánh socola hình trái tim màu xanh rêu 16cm")
    assert res2["specs"]["occasion"] == "Celebration & Party"
    assert res2["specs"]["sponge_flavor"] == "Valrhona Chocolate 70%"
    assert res2["sources"]["sponge_flavor"] == "prompt"
    assert res2["specs"]["frosting_color"] == "Sage Green"
    assert res2["sources"]["frosting_color"] == "prompt"
    assert res2["specs"]["diameter_cm"] == 16
    assert res2["sources"]["diameter_cm"] == "prompt"

    # "cảm ơn" must not match "cam" (Peach Apricot); "hoa hồng" is theme, not prompt pink
    res3 = extract_specs("bánh cảm ơn ngày của mẹ hoa hồng")
    assert res3["specs"]["occasion"] == "Gratitude & Appreciation"
    assert res3["prompt_hints"]["theme_slug"] == "rose"
    assert res3["specs"]["frosting_color"] == "Pastel Rose"
    assert res3["sources"]["frosting_color"] == "theme"


def test_greeting_span_removed_before_color_and_stops_at_spec_keywords():
    res1 = extract_specs("ghi chữ Hồng, bánh sinh nhật màu đỏ 2 tầng 24cm vị trà xanh")
    assert res1["specs"]["lettering_text"] == "Hồng"
    assert res1["sources"]["lettering_text"] == "prompt"
    assert res1["specs"]["frosting_color"] == "Ruby Red"
    assert res1["sources"]["frosting_color"] == "prompt"
    assert res1["specs"]["tiers"] == 2
    assert res1["sources"]["tiers"] == "prompt"
    assert res1["specs"]["diameter_cm"] == 24
    assert res1["sources"]["diameter_cm"] == "prompt"
    assert res1["specs"]["sponge_flavor"] == "Kyoto Uji Matcha Organic"
    assert res1["sources"]["sponge_flavor"] == "prompt"

    res2 = extract_specs(
        "tạo bánh sinh nhật màu xanh lá cây chúc mừng sinh nhật minh anh vị matcha 2 tầng"
    )
    assert res2["specs"]["lettering_text"] == "Chúc mừng sinh nhật Minh Anh"
    assert res2["specs"]["frosting_color"] == "Fresh Mint"
    assert res2["specs"]["sponge_flavor"] == "Kyoto Uji Matcha Organic"
    assert res2["specs"]["tiers"] == 2


def test_teachers_day_and_wedding_do_not_invent_inscriptions():
    res_teacher = extract_specs("bánh 20/11 tri ân thầy cô")
    assert res_teacher["specs"]["occasion"] == "Teachers' Day Celebration"
    assert res_teacher["specs"]["lettering_text"] == ""
    assert res_teacher["sources"]["lettering_text"] == "default"

    res_wedding = extract_specs("bánh cưới 3 tầng")
    assert res_wedding["specs"]["occasion"] == "Wedding Banquet"
    assert res_wedding["specs"]["tiers"] == 2
    assert res_wedding["sources"]["tiers"] == "prompt"
    assert res_wedding["specs"]["diameter_cm"] == 24
    assert res_wedding["specs"]["lettering_text"] == ""
    assert any("clamped" in n.lower() for n in res_wedding["prompt_hints"]["notes"])


def test_all_outputs_conform_to_canonical_catalogs():
    for prompt in [
        "",
        "birthday red velvet 28cm",
        "bánh earl grey màu tím khói",
        "elsa cake",
        "batman 2 tầng",
        "minion cake",
    ]:
        res = extract_specs(prompt)
        s = res["specs"]
        assert s["occasion"] in VALID_OCCASIONS
        assert s["frosting_color"] in VALID_FROSTINGS
        assert s["sponge_flavor"] in VALID_SPONGES
        assert s["tiers"] in (1, 2)
        assert s["diameter_cm"] in VALID_DIAMETERS


@pytest.mark.anyio
async def test_gemini_service_never_overrides_prompt_or_invents_lettering(monkeypatch):
    class _FakeResp:
        status_code = 200
        text = json.dumps(
            {
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "occasion": "Wedding Banquet",
                                    "frosting_color": "Sky Blue",
                                    "sponge_flavor": "Earl Grey Lavender Infusion",
                                    "tiers": 2,
                                    "diameter_cm": 28,
                                    "lettering_text": "Happy Birthday Phuc",
                                }
                            )
                        }
                    }
                ]
            }
        )

    class _FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, *args, **kwargs):
            return _FakeResp()

    monkeypatch.setattr(httpx, "AsyncClient", _FakeClient)

    svc = GeminiSynthesisService()
    res = await svc.extract_specs("bánh sinh nhật màu xanh lá cây")
    # Prompt-extracted fields MUST NOT be overwritten by LLM
    assert res["specs"]["occasion"] == "Birthday"
    assert res["specs"]["frosting_color"] == "Fresh Mint"
    assert res["sources"]["frosting_color"] == "prompt"
    # Empty lettering MUST NEVER be invented by LLM
    assert res["specs"]["lettering_text"] == ""
    assert res["sources"]["lettering_text"] == "default"
    # Default-source sponge may take valid LLM suggestion
    assert res["specs"]["sponge_flavor"] == "Earl Grey Lavender Infusion"


@pytest.mark.anyio
async def test_generate_form_concept_confirm_screen_wins_over_prompt(monkeypatch):
    captured_prompts = []

    class _FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            if str(url).endswith("/images/generations"):
                captured_prompts.append(json["prompt"])
                import base64
                return httpx.Response(200, json={"data": [{"b64_json": base64.b64encode(b"\xff\xd8\xff" + b"0" * 6000).decode()}]})
            return httpx.Response(503, json={"error": "offline"})

    monkeypatch.setattr(httpx, "AsyncClient", _FakeClient)
    monkeypatch.setattr(
        endpoints.minio_service,
        "upload_concept_bytes",
        lambda image_data, filename, content_type: f"http://localhost:9000/customcakeai-media/concepts/{filename}",
    )

    req = endpoints.FormConceptGenerationRequest(
        occasion="Birthday",
        tiers=1,
        diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Ruby Red",
        lettering_text="",
        prompt_text="tạo bánh 2 tầng màu xanh lá cây chủ đề nobita ghi chữ An",
    )
    resp = await endpoints.generate_form_concept(req)
    assert resp.applied_spec == {
        "occasion": "Birthday",
        "tiers": 1,
        "diameter_cm": 20.0,
        "sponge_flavor": "Vanille de Madagascar",
        "frosting_color": "Ruby Red",
        "lettering_text": "",
    }
    assert resp.concepts[0].color_palette == "Ruby Red"
    assert "1 Tier (20cm)" in resp.concepts[0].structure
    assert len(captured_prompts) == 1
    assert "single-tier, 20 cm base" in captured_prompts[0]
    assert "exterior color is Ruby Red" in captured_prompts[0]
    assert "NO text, letters, numbers or ages anywhere on the cake or plaque" in captured_prompts[0]
    assert "Happy Birthday Phuc" not in captured_prompts[0]
    assert "Tạo Bánh" not in resp.concepts[0].title


def test_open_ended_cars_theme_raw_and_en():
    res = extract_specs("tạo bánh sinh nhật chủ đề xe ô tô")
    hints = res["prompt_hints"]
    assert res["specs"]["occasion"] == "Birthday"
    assert res["specs"]["lettering_text"] == ""
    assert hints["theme_raw"] == "xe ô tô"
    assert "car" in hints["theme_en"].lower()
    assert "race track" in hints["theme_en"].lower()
    assert "teddy" not in hints["theme_en"].lower()


def test_open_ended_unexpected_multi_theme_guitar_kitten_astronaut():
    res = extract_specs(
        "tạo bánh sinh nhật chủ đề đàn guitar và mèo con kết hợp phi hành gia"
    )
    hints = res["prompt_hints"]
    assert res["specs"]["occasion"] == "Birthday"
    assert hints["theme_raw"] == "đàn guitar và mèo con kết hợp phi hành gia"
    theme_en_l = hints["theme_en"].lower()
    assert "guitar" in theme_en_l
    assert "kitten" in theme_en_l
    assert "astronaut" in theme_en_l


def test_open_ended_dinosaur_rocket_sunflower_with_fresh_mint():
    res = extract_specs(
        "tạo bánh sinh nhật chủ đề khủng long kết hợp tên lửa và hoa hướng dương màu xanh lá"
    )
    hints = res["prompt_hints"]
    assert res["specs"]["occasion"] == "Birthday"
    assert res["specs"]["frosting_color"] == "Fresh Mint"
    assert res["sources"]["frosting_color"] == "prompt"
    assert hints["theme_raw"] == "khủng long kết hợp tên lửa và hoa hướng dương"
    theme_en_l = hints["theme_en"].lower()
    assert "dinosaur" in theme_en_l
    assert "rocket" in theme_en_l
    assert "sunflower" in theme_en_l


def test_open_ended_nobita_and_empty_theme_and_unseen_words():
    res_nobita = extract_specs("tạo bánh sinh nhật nobita màu xanh lá cây 2 tầng vị matcha")
    assert res_nobita["prompt_hints"]["theme_raw"] == "nobita"
    assert res_nobita["prompt_hints"]["theme_slug"] == "doraemon"
    assert res_nobita["specs"]["frosting_color"] == "Fresh Mint"
    assert res_nobita["specs"]["tiers"] == 2
    assert res_nobita["specs"]["sponge_flavor"] == "Kyoto Uji Matcha Organic"

    res_empty = extract_specs("tạo bánh sinh nhật")
    assert res_empty["prompt_hints"]["theme_raw"] == ""
    assert "birthday" in res_empty["prompt_hints"]["theme_en"].lower()

    res_novel = extract_specs("tạo bánh sinh nhật chủ đề conan và lego")
    assert "conan" in res_novel["prompt_hints"]["theme_raw"].lower()
    assert "lego" in res_novel["prompt_hints"]["theme_raw"].lower()
    assert "conan" in res_novel["prompt_hints"]["theme_en"].lower()
    assert "lego" in res_novel["prompt_hints"]["theme_en"].lower()


@pytest.mark.anyio
async def test_generate_form_concept_open_ended_cars_and_unexpected_themes(monkeypatch):
    captured_prompts = []
    uploaded_sizes = []

    class _FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            if str(url).endswith("/chat/completions"):
                # Simulate an LLM that returns generic balloons boilerplate omitting cars!
                return httpx.Response(
                    200,
                    json={
                        "choices": [
                            {
                                "message": {
                                    "content": json_dumps(
                                        {
                                            "concepts": [
                                                {
                                                    "title": "Joyful Birthday Cake",
                                                    "description": "Nice birthday cake.",
                                                    "topper": "Balloons",
                                                    "theme_en": "Joyful birthday celebration with balloons",
                                                }
                                            ]
                                        }
                                    )
                                }
                            }
                        ]
                    },
                )
            if str(url).endswith("/images/generations"):
                captured_prompts.append(json["prompt"])
                import base64
                return httpx.Response(200, json={"data": [{"b64_json": base64.b64encode(b"\xff\xd8\xff" + b"0" * 6000).decode()}]})
            return httpx.Response(503, json={"error": "offline"})

    json_dumps = json.dumps
    monkeypatch.setattr(httpx, "AsyncClient", _FakeClient)
    monkeypatch.setattr(
        endpoints.minio_service,
        "upload_concept_bytes",
        lambda image_data, filename, content_type: (
            uploaded_sizes.append(len(image_data))
            or f"http://localhost:9000/customcakeai-media/concepts/{filename}"
        ),
    )

    # 1. Cars theme: guard overrides generic LLM theme_en and preserves cars (never serving menu images/cakes/)
    req_cars = endpoints.FormConceptGenerationRequest(
        occasion="Birthday",
        tiers=1,
        diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Butter Cream",
        lettering_text="",
        prompt_text="tạo bánh sinh nhật chủ đề xe ô tô",
    )
    resp_cars = await endpoints.generate_form_concept(req_cars)
    assert resp_cars.prompt_hints["theme_raw"] == "xe ô tô"
    assert "car" in captured_prompts[0].lower()
    assert "race track" in captured_prompts[0].lower()
    assert "teddy" not in captured_prompts[0].lower()
    assert "images/cakes" not in resp_cars.concepts[0].concept_img_url
    assert len(uploaded_sizes) == 1

    # 2. Wild unexpected 3-theme combo (guitar + kitten + astronaut) with Fresh Mint
    req_multi = endpoints.FormConceptGenerationRequest(
        occasion="Birthday",
        tiers=1,
        diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Fresh Mint",
        lettering_text="",
        prompt_text="tạo bánh sinh nhật chủ đề đàn guitar và mèo con kết hợp phi hành gia",
    )
    resp_multi = await endpoints.generate_form_concept(req_multi)
    assert resp_multi.prompt_hints["theme_raw"] == "đàn guitar và mèo con kết hợp phi hành gia"
    multi_prompt = captured_prompts[1].lower()
    assert "guitar" in multi_prompt
    assert "kitten" in multi_prompt
    assert "astronaut" in multi_prompt
    assert "exterior color is fresh mint" in multi_prompt
    assert "place the hero topper centerpiece cleanly at the top center" in multi_prompt


def test_prompts_without_chu_de_and_recipient_age_polish():
    res_guitar = extract_specs("bánh guitar cho bé 2 tuổi")
    assert res_guitar["specs"]["occasion"] == "Birthday"
    assert res_guitar["sources"]["occasion"] == "prompt"
    assert res_guitar["specs"]["lettering_text"] == ""
    assert res_guitar["sources"]["lettering_text"] == "default"
    assert res_guitar["prompt_hints"]["theme_raw"] == "guitar"
    assert res_guitar["prompt_hints"]["theme_en"] == "handcrafted 3D edible acoustic guitar topper"

    res_watermelon = extract_specs("bánh phong cách hình trái cây dưa hấu")
    assert res_watermelon["prompt_hints"]["theme_raw"] == "trái cây dưa hấu"

    res_dragon = extract_specs("bánh hình con rồng bay")
    assert res_dragon["prompt_hints"]["theme_raw"] == "con rồng bay"

    res_xmas = extract_specs("bánh cây thông noel và ông già tuyết")
    assert res_xmas["prompt_hints"]["theme_raw"] == "cây thông noel và ông già tuyết"


@pytest.mark.anyio
async def test_generate_form_concept_fails_loudly_503_when_9router_offline(monkeypatch):
    from fastapi import HTTPException

    class _OfflineClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            return httpx.Response(503, json={"error": "provider disabled"})

    monkeypatch.setattr(httpx, "AsyncClient", _OfflineClient)
    req = endpoints.FormConceptGenerationRequest(
        occasion="Birthday",
        tiers=1,
        diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Peach Apricot",
        lettering_text="",
        prompt_text="Naruto birthday cake",
    )
    with pytest.raises(HTTPException) as exc_info:
        await endpoints.generate_form_concept(req)
    assert exc_info.value.status_code == 503
    assert "maintenance" in str(exc_info.value.detail).lower()
    assert "9router" not in str(exc_info.value.detail).lower()


