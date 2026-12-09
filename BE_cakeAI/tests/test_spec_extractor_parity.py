import contextlib
import importlib.util
import sys
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
AI_ROOT = BE_ROOT.parent / "AI"
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.api.v1.endpoints import client as client_ep
from app.main import app

AI_EXTRACTOR_PATH = AI_ROOT / "app" / "services" / "spec_extractor.py"
BE_EXTRACTOR_PATH = BE_ROOT / "app" / "services" / "spec_extractor.py"


def _load_module_from_path(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, str(path))
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_spec_extractor_files_are_byte_identical():
    assert AI_EXTRACTOR_PATH.is_file(), f"Missing {AI_EXTRACTOR_PATH}"
    assert BE_EXTRACTOR_PATH.is_file(), f"Missing {BE_EXTRACTOR_PATH}"
    ai_bytes = AI_EXTRACTOR_PATH.read_bytes().replace(b"\r\n", b"\n")
    be_bytes = BE_EXTRACTOR_PATH.read_bytes().replace(b"\r\n", b"\n")
    assert ai_bytes == be_bytes


@pytest.mark.parametrize(
    "prompt",
    [
        "tạo bánh sinh nhật màu xanh lá cây chủ đề doreamon chúc mừng sinh nhật trang",
        "Bánh cưới 2 tầng hoa hồng màu trắng 24cm",
        "bánh kỷ niệm vị trà xanh 24cm ghi chữ Happy Anniversary",
        "tạo bánh sinh nhật nobita",
        "bánh sinh nhật 3 tầng vị socola màu đỏ",
        "tạo bánh sinh nhật chủ đề xe ô tô",
        "tạo bánh sinh nhật chủ đề đàn guitar và mèo con",
        "tạo bánh sinh nhật chủ đề khủng long kết hợp tên lửa và hoa hướng dương",
        "tạo bánh sinh nhật chủ đề đàn guitar và mèo con kết hợp phi hành gia",
        "bánh guitar cho bé 2 tuổi",
        "bánh phong cách hình trái cây dưa hấu",
        "tạo bánh sinh nhật",
        "",
    ],
)
def test_spec_extractor_identical_output_on_sample_prompts(prompt: str):
    ai_mod = _load_module_from_path("ai_spec_extractor", AI_EXTRACTOR_PATH)
    be_mod = _load_module_from_path("be_spec_extractor", BE_EXTRACTOR_PATH)
    assert ai_mod.extract_specs(prompt) == be_mod.extract_specs(prompt)


def test_open_ended_theme_extraction_preserves_unexpected_motifs():
    be_mod = _load_module_from_path("be_spec_extractor_open", BE_EXTRACTOR_PATH)

    r_cars = be_mod.extract_specs("tạo bánh sinh nhật chủ đề xe ô tô")
    assert r_cars["prompt_hints"]["theme_raw"] == "xe ô tô"
    assert "car" in r_cars["prompt_hints"]["theme_en"].lower()

    r_guitar = be_mod.extract_specs("tạo bánh sinh nhật chủ đề đàn guitar và mèo con")
    assert r_guitar["prompt_hints"]["theme_raw"] == "đàn guitar và mèo con"
    assert "guitar" in r_guitar["prompt_hints"]["theme_en"].lower()

    r_triple = be_mod.extract_specs("tạo bánh sinh nhật chủ đề khủng long kết hợp tên lửa và hoa hướng dương")
    assert r_triple["prompt_hints"]["theme_raw"] == "khủng long kết hợp tên lửa và hoa hướng dương"
    en_low = r_triple["prompt_hints"]["theme_en"].lower()
    assert "dinosaur" in en_low and "rocket" in en_low and "sunflower" in en_low

    r_kid_guitar = be_mod.extract_specs("bánh guitar cho bé 2 tuổi")
    assert r_kid_guitar["specs"]["occasion"] == "Birthday"
    assert r_kid_guitar["specs"]["lettering_text"] == ""
    assert r_kid_guitar["prompt_hints"]["theme_raw"] == "guitar"
    assert r_kid_guitar["prompt_hints"]["theme_en"] == "handcrafted 3D edible acoustic guitar topper"

    r_watermelon = be_mod.extract_specs("bánh phong cách hình trái cây dưa hấu")
    assert r_watermelon["prompt_hints"]["theme_raw"] == "trái cây dưa hấu"

    r_empty = be_mod.extract_specs("tạo bánh sinh nhật")
    assert r_empty["prompt_hints"]["theme_raw"] == ""
    assert r_empty["specs"]["lettering_text"] == ""


def test_client_extract_specs_offline_fallback_and_envelope(monkeypatch):
    class _DownAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            raise httpx.ConnectError("AI offline")

    monkeypatch.setattr(client_ep, "check_studio_gate", lambda mode_key: None)
    monkeypatch.setattr(client_ep.httpx, "AsyncClient", _DownAsyncClient)

    tc = TestClient(app)
    resp = tc.post(
        "/api/v1/client/studio/extract-specs",
        json={"prompt_text": "tạo bánh sinh nhật màu xanh lá cây chủ đề doreamon chúc mừng sinh nhật trang"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == 1
    data = body["data"]
    # Both nested contract (specs/sources/prompt_hints) and top-level backwards-compat fields present
    assert data["frosting_color"] == "Fresh Mint"
    assert data["specs"]["frosting_color"] == "Fresh Mint"
    assert data["specs"]["lettering_text"] == "Chúc mừng sinh nhật Trang"
    assert data["sources"]["frosting_color"] == "prompt"
    assert data["prompt_hints"]["theme_slug"] == "doraemon"


def test_client_generate_form_concept_passes_applied_spec_and_prompt_hints(monkeypatch):
    class _FakeCursor:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql, params=None):
            self._sql = sql

        def fetchone(self):
            if "FROM users" in self._sql:
                return {"user_id": "11111111-1111-1111-1111-111111111111"}
            if "RETURNING blueprint_id" in self._sql:
                return {"blueprint_id": "22222222-2222-2222-2222-222222222222"}
            return None

    @contextlib.contextmanager
    def fake_get_db():
        yield SimpleNamespace(cursor=lambda: _FakeCursor())

    class _FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            return SimpleNamespace(
                status_code=200,
                json=lambda: {
                    "status": 1,
                    "session_id": "33333333-3333-3333-3333-333333333333",
                    "feasibility": {"tiers": 1, "base_diameter_cm": 20.0, "is_feasible": True},
                    "concepts": [
                        {
                            "id": 1,
                            "title": "Doraemon Fresh Mint Birthday Cake",
                            "concept_img_url": "https://images.unsplash.com/photo-1519869325930-281384150729",
                            "cake_price_estimate": 160000.0,
                        }
                    ],
                    "applied_spec": {
                        "occasion": "Birthday",
                        "tiers": 1,
                        "diameter_cm": 20.0,
                        "sponge_flavor": "Vanille de Madagascar",
                        "frosting_color": "Fresh Mint",
                        "lettering_text": "",
                    },
                    "prompt_hints": {
                        "theme_slug": "doraemon",
                        "theme_en": "Doraemon",
                        "explicit_extracted": {"frosting_color": "Fresh Mint"},
                        "notes": [],
                    },
                },
            )

    monkeypatch.setattr(client_ep, "check_studio_gate", lambda mode_key: None)
    monkeypatch.setattr(client_ep, "get_db", fake_get_db)
    monkeypatch.setattr(client_ep.httpx, "AsyncClient", _FakeAsyncClient)

    tc = TestClient(app)
    resp = tc.post(
        "/api/v1/client/studio/generate-form-concept",
        json={
            "occasion": "Birthday",
            "tiers": 1,
            "diameter_cm": 20.0,
            "sponge_flavor": "Vanille de Madagascar",
            "frosting_color": "Fresh Mint",
            "lettering_text": "",
            "prompt_text": "bánh doraemon màu xanh lá",
            "creation_mode": "PROMPT_VOICE",
        },
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["applied_spec"]["frosting_color"] == "Fresh Mint"
    assert data["applied_spec"]["lettering_text"] == ""
    assert data["prompt_hints"]["theme_slug"] == "doraemon"
