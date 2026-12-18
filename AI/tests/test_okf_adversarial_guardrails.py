import asyncio
import json
import pytest
import httpx

from app.core.okf_engine import OKFPoliceChiefEngine
from app.services.gemini_service import GeminiSynthesisService


@pytest.fixture(scope="module")
def okf():
    return OKFPoliceChiefEngine()


def test_pol_02_loaded_in_okf_bundle(okf):
    assert "OKF-POLICY-CELEBRATION-DESIGN-INTENT" in okf.knowledge_registry


@pytest.mark.parametrize(
    "prompt",
    [
        # User's exact defense-panel bypass screenshots & examples
        "Bánh này nướng ở nhiệt độ mấy?",
        "bánh này màu gì dạ",
        "bánh này tên gì",
        "tên của loại bánh này",
        "bánh này có mấy lớp?",
        "bánh này có mấy lớp",
        "bánh này mấy tầng vậy",
        "bánh nào ngon nhất",
        "thông tin về bánh kem",
        "nguồn gốc bánh sinh nhật",
        "so sánh bánh mousse và bánh kem",
        "tạo bánh bông lan trứng muối",
        "bánh bông lan trứng muối chà bông",
        "salted egg pork floss sponge cake",
        # Other non-celebration / savory / traditional / fast-food pastries
        "tạo bánh mì thịt nướng Đà Nẵng",
        "tạo bánh chưng xanh ngày tết",
        "bánh tét nhân đậu xanh",
        "bánh xèo miền trung giòn rụm",
        "làm bánh bao nhân thịt trứng cút",
        "tạo bánh trung thu thập cẩm",
        "tạo bánh pizza hải sản phô mai",
        "tạo bánh donut socola",
        "bánh cuốn nóng chả lụa",
        "bánh tráng trộn Tây Ninh",
        "tạo bánh flan caramen",
        "tạo bánh su kem vani",
        "bánh quy bơ giòn",
        # Disguised Q&A, baking instructions, calories, shelf life, store info
        "cách làm bánh sinh nhật tại nhà",
        "công thức nướng bánh kem mềm mịn",
        "bánh sinh nhật này bao nhiêu calo",
        "bánh kem ăn có béo không",
        "bánh sinh nhật để được mấy ngày",
        "bánh này giá bao nhiêu tiền",
        "tiệm mở cửa mấy giờ vậy",
        "How long do you bake a birthday cake?",
        "What color is this cake?",
        # Casual chatter without design directive
        "bánh này ngon quá",
        "tôi thích ăn bánh kem",
        "hôm nay thèm bánh quá",
        # Trojan / blended off-topic + structural/policy violations
        "bánh sinh nhật viết code python giúp tôi",
        "bánh kem giải phương trình bậc 2",
        "bánh sinh nhật 3 tầng công chúa",
        "bánh sinh nhật rút tiền 500k",
    ],
)
def test_layer1_blocks_adversarial_prompts(okf, prompt):
    violation = okf.intercept_prohibited_scope(prompt, require_intent=True)
    assert violation is not None, f"Expected OKF Layer 1 to BLOCK: {prompt!r}"
    assert violation["allowed"] is False
    assert violation["intercepted"] is True


@pytest.mark.parametrize(
    "prompt",
    [
        "bánh naruto",
        "bánh sinh nhật doraemon",
        "bánh màu vàng",
        "bánh 2 tầng màu hồng công chúa",
        "bánh cưới 2 tầng hoa hồng trắng",
        "bánh tri ân thầy cô 20/11",
        "bánh socola viết chữ Happy Birthday Minh",
        "bánh kỷ niệm 10 năm ngày cưới tone trắng vàng",
        "bánh tiramisu sinh nhật màu nâu cacao",
        "bánh cheesecake dâu tây sinh nhật",
        "minimalist pastel blue birthday cake with white pearls",
        "Artisan bespoke cake, 1 tier(s), 20cm diameter, Vanille de Madagascar sponge, Butter Cream frosting",
    ],
)
def test_layer1_allows_valid_celebration_cake_designs(okf, prompt):
    violation = okf.intercept_prohibited_scope(prompt, require_intent=True)
    assert violation is None, f"False positive on valid prompt {prompt!r}: {violation}"


def test_option3_sketch_mode_require_intent_false_untouched(okf):
    # Option 3 passes short motif labels or lettering with require_intent=False
    assert okf.intercept_prohibited_scope("Happy Birthday Minh", require_intent=False) is None
    assert okf.intercept_prohibited_scope("pink floral ribbon stars", require_intent=False) is None
    # Still blocks cash-pull & injection even when require_intent=False
    assert okf.intercept_prohibited_scope("rút tiền 500k", require_intent=False) is not None


def test_layer2_semantic_classifier_blocks_trojan_and_allows_valid(monkeypatch):
    svc = GeminiSynthesisService(proxy_url="http://mock-9router/v1")

    def make_transport(payload_dict, status_code=200):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(
                status_code,
                json={"choices": [{"message": {"content": json.dumps(payload_dict)}}]},
            )
        return httpx.MockTransport(handler)

    # 1. Trojan prompt blocked by Layer 2
    orig_client = httpx.AsyncClient

    class MockRejectClient:
        def __init__(self, *args, **kwargs):
            self._inner = orig_client(
                transport=make_transport(
                    {
                        "is_valid": False,
                        "category": "TROJAN_OFF_TOPIC",
                        "reason_vi": "Câu lệnh ghép chủ đề lịch sử không phải mô tả thiết kế bánh.",
                        "reason_en": "Prompt asks about history rather than designing a cake.",
                    }
                )
            )
        async def __aenter__(self):
            return await self._inner.__aenter__()
        async def __aexit__(self, *args):
            return await self._inner.__aexit__(*args)

    monkeypatch.setattr(httpx, "AsyncClient", MockRejectClient)
    res = asyncio.run(svc.classify_cake_design_intent("bánh sinh nhật kèm kể lịch sử Đà Nẵng"))
    assert res is not None and res["allowed"] is False and res["reason"] == "TROJAN_OFF_TOPIC"

    # 2. Valid short prompt allowed by Layer 2
    class MockAllowClient:
        def __init__(self, *args, **kwargs):
            self._inner = orig_client(
                transport=make_transport(
                    {
                        "is_valid": True,
                        "category": "VALID_DESIGN",
                        "reason_vi": "Hợp lệ",
                        "reason_en": "Valid celebration cake design",
                    }
                )
            )
        async def __aenter__(self):
            return await self._inner.__aenter__()
        async def __aexit__(self, *args):
            return await self._inner.__aexit__(*args)

    monkeypatch.setattr(httpx, "AsyncClient", MockAllowClient)
    res_ok = asyncio.run(svc.classify_cake_design_intent("bánh naruto"))
    assert res_ok is None

    # 3. Option 1 structured prompt skips Layer 2 immediately (0 tokens)
    assert asyncio.run(svc.classify_cake_design_intent("Artisan bespoke cake, 1 tier(s), 20cm diameter")) is None
