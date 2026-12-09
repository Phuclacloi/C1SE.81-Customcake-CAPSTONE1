import base64
import io
import math
import sys
from pathlib import Path
from typing import Iterable, List

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.api.v1 import endpoints
from app.main import app
from app.services.clip_embedding_service import (
    CLIP_DIM,
    CLIP_IMAGE_MODEL_ID,
    CLIP_TEXT_MODEL_ID,
    ClipEmbeddingService,
    ClipValidationError,
    l2_normalize_vector,
    validate_image_url,
)


class _FakeEncoder:
    """Offline deterministic encoder compatible with fastembed's .embed() interface."""

    def __init__(self, raw_vector: List[float]) -> None:
        self.raw_vector = raw_vector
        self.calls: List[object] = []

    def embed(self, items: Iterable[object]):
        for item in items:
            self.calls.append(item)
            yield list(self.raw_vector)


def _make_png_bytes(width: int = 32, height: int = 32, color=(210, 120, 140)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (width, height), color=color).save(buf, format="PNG")
    return buf.getvalue()


def _non_unit_vector(dim: int = CLIP_DIM, seed: float = 3.0) -> List[float]:
    return [seed + (i % 7) * 0.5 for i in range(dim)]


def test_l2_normalize_vector_and_dimension_validation():
    raw = _non_unit_vector(CLIP_DIM, seed=2.0)
    normed = l2_normalize_vector(raw, expected_dim=CLIP_DIM)
    assert len(normed) == CLIP_DIM
    l2 = math.sqrt(sum(x * x for x in normed))
    assert math.isclose(l2, 1.0, abs_tol=1e-6)

    with pytest.raises(ValueError, match="dimension mismatch"):
        l2_normalize_vector([1.0, 2.0, 3.0], expected_dim=CLIP_DIM)

    with pytest.raises(ValueError, match="Zero-norm"):
        l2_normalize_vector([0.0] * CLIP_DIM, expected_dim=CLIP_DIM)


def test_service_text_and_image_contracts_with_fake_encoders():
    fake_img_enc = _FakeEncoder(_non_unit_vector(CLIP_DIM, seed=4.0))
    fake_txt_enc = _FakeEncoder(_non_unit_vector(CLIP_DIM, seed=9.0))
    svc = ClipEmbeddingService(
        image_encoder=fake_img_enc,
        text_encoder=fake_txt_enc,
        model_version="fastembed-0.9.1",
    )

    txt_res = svc.embed_text("chocolate strawberry cake")
    assert txt_res["model_id"] == CLIP_TEXT_MODEL_ID
    assert txt_res["model_version"] == "fastembed-0.9.1"
    assert txt_res["dim"] == CLIP_DIM
    assert txt_res["normalized"] is True
    assert len(txt_res["embedding"]) == CLIP_DIM
    assert math.isclose(sum(x * x for x in txt_res["embedding"]), 1.0, abs_tol=1e-6)
    assert fake_txt_enc.calls == ["chocolate strawberry cake"]

    img_res = svc.embed_image_bytes(_make_png_bytes())
    assert img_res["model_id"] == CLIP_IMAGE_MODEL_ID
    assert img_res["model_version"] == "fastembed-0.9.1"
    assert img_res["dim"] == CLIP_DIM
    assert img_res["normalized"] is True
    assert len(img_res["embedding"]) == CLIP_DIM
    assert math.isclose(sum(x * x for x in img_res["embedding"]), 1.0, abs_tol=1e-6)
    assert len(fake_img_enc.calls) == 1
    assert isinstance(fake_img_enc.calls[0], Image.Image)


def test_service_text_validation_errors():
    svc = ClipEmbeddingService(
        image_encoder=_FakeEncoder(_non_unit_vector()),
        text_encoder=_FakeEncoder(_non_unit_vector()),
    )
    with pytest.raises(ClipValidationError):
        svc.embed_text("")
    with pytest.raises(ClipValidationError):
        svc.embed_text("   \t\n ")
    with pytest.raises(ClipValidationError):
        svc.embed_text("a" * 301)


@pytest.mark.parametrize(
    "allowed_url",
    [
        "https://lh3.googleusercontent.com/aida-public/sample-cake",
        "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000",
        "http://127.0.0.1:9000/customcakeai-media/concepts/sample.jpg",
        "http://localhost:9000/customcakeai-media/concepts/sample.jpg",
    ],
)
def test_ssrf_allowlist_accepts_permitted_origins(allowed_url: str):
    assert validate_image_url(allowed_url) == allowed_url


@pytest.mark.parametrize(
    "blocked_url",
    [
        "http://169.254.169.254/latest/meta-data/",
        "http://localhost:8000/api/v1/health",
        "http://127.0.0.1:5432/",
        "https://evil.com/cake.jpg",
        "https://images.unsplash.com.evil.com/cake.jpg",
        "http://images.unsplash.com/cake.jpg",
        "http://lh3.googleusercontent.com/cake.jpg",
        "file:///etc/passwd",
        "https://user:pass@images.unsplash.com/cake.jpg",
        "",
    ],
)
def test_ssrf_allowlist_rejects_disallowed_urls(blocked_url: str):
    with pytest.raises(ClipValidationError):
        validate_image_url(blocked_url)


def test_endpoint_embed_text_and_validation(monkeypatch):
    fake_svc = ClipEmbeddingService(
        image_encoder=_FakeEncoder(_non_unit_vector()),
        text_encoder=_FakeEncoder(_non_unit_vector()),
        model_version="fastembed-0.9.1",
    )
    monkeypatch.setattr(endpoints, "clip_embedding_service", fake_svc)

    client = TestClient(app)
    ok_resp = client.post("/api/v1/ai/embed-text", json={"text": "matcha mousse cake"})
    assert ok_resp.status_code == 200
    body = ok_resp.json()
    assert body["model_id"] == CLIP_TEXT_MODEL_ID
    assert body["model_version"] == "fastembed-0.9.1"
    assert body["dim"] == CLIP_DIM
    assert body["normalized"] is True
    assert len(body["embedding"]) == CLIP_DIM
    assert math.isclose(sum(x * x for x in body["embedding"]), 1.0, abs_tol=1e-6)

    empty_resp = client.post("/api/v1/ai/embed-text", json={"text": ""})
    assert empty_resp.status_code in (400, 422)

    ws_resp = client.post("/api/v1/ai/embed-text", json={"text": "   "})
    assert ws_resp.status_code in (400, 422)

    long_resp = client.post("/api/v1/ai/embed-text", json={"text": "x" * 301})
    assert long_resp.status_code in (400, 422)


def test_endpoint_embed_image_b64_and_ssrf_and_size_limits(monkeypatch):
    png_bytes = _make_png_bytes()
    b64_raw = base64.b64encode(png_bytes).decode("ascii")
    b64_uri = f"data:image/png;base64,{b64_raw}"

    def _mock_client_factory(handler):
        return lambda: httpx.AsyncClient(
            transport=httpx.MockTransport(handler),
            follow_redirects=False,
        )

    def ok_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=png_bytes, headers={"content-type": "image/png"})

    fake_svc = ClipEmbeddingService(
        image_encoder=_FakeEncoder(_non_unit_vector()),
        text_encoder=_FakeEncoder(_non_unit_vector()),
        model_version="fastembed-0.9.1",
        http_client_factory=_mock_client_factory(ok_handler),
    )
    monkeypatch.setattr(endpoints, "clip_embedding_service", fake_svc)

    client = TestClient(app)

    # Raw base64
    r1 = client.post("/api/v1/ai/embed-image", json={"image_b64": b64_raw})
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["model_id"] == CLIP_IMAGE_MODEL_ID
    assert d1["dim"] == CLIP_DIM
    assert d1["normalized"] is True
    assert len(d1["embedding"]) == CLIP_DIM
    assert math.isclose(sum(x * x for x in d1["embedding"]), 1.0, abs_tol=1e-6)

    # Data URI base64
    r2 = client.post("/api/v1/ai/embed-image", json={"image_b64": b64_uri})
    assert r2.status_code == 200

    # Allowlisted URL via mocked transport
    r3 = client.post(
        "/api/v1/ai/embed-image",
        json={"image_url": "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000"},
    )
    assert r3.status_code == 200
    assert r3.json()["model_id"] == CLIP_IMAGE_MODEL_ID

    # SSRF rejection -> HTTP 400
    r_ssrf = client.post(
        "/api/v1/ai/embed-image",
        json={"image_url": "http://169.254.169.254/latest/meta-data/"},
    )
    assert r_ssrf.status_code == 400

    # Missing both -> HTTP 400
    r_missing = client.post("/api/v1/ai/embed-image", json={})
    assert r_missing.status_code == 400

    # Providing both -> HTTP 400
    r_both = client.post(
        "/api/v1/ai/embed-image",
        json={
            "image_url": "https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=1000",
            "image_b64": b64_raw,
        },
    )
    assert r_both.status_code == 400

    # Corrupt image -> HTTP 400
    r_corrupt = client.post(
        "/api/v1/ai/embed-image",
        json={"image_b64": base64.b64encode(b"not-an-image").decode("ascii")},
    )
    assert r_corrupt.status_code == 400

    # >5MB payload -> HTTP 400
    oversized_b64 = base64.b64encode(b"A" * (5 * 1024 * 1024 + 10)).decode("ascii")
    r_big = client.post("/api/v1/ai/embed-image", json={"image_b64": oversized_b64})
    assert r_big.status_code == 400


def test_endpoint_rejects_redirect_to_disallowed_host(monkeypatch):
    def redirect_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            302,
            headers={"location": "http://169.254.169.254/latest/meta-data/"},
        )

    fake_svc = ClipEmbeddingService(
        image_encoder=_FakeEncoder(_non_unit_vector()),
        text_encoder=_FakeEncoder(_non_unit_vector()),
        http_client_factory=lambda: httpx.AsyncClient(
            transport=httpx.MockTransport(redirect_handler),
            follow_redirects=False,
        ),
    )
    monkeypatch.setattr(endpoints, "clip_embedding_service", fake_svc)

    client = TestClient(app)
    resp = client.post(
        "/api/v1/ai/embed-image",
        json={"image_url": "https://images.unsplash.com/photo-redirect"},
    )
    assert resp.status_code == 400
