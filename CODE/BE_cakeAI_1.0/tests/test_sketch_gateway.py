import contextlib
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.responses import JSONResponse

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.api.v1.endpoints import client as client_ep
from app.schemas import SketchConceptRequest


class _FakeAsyncClient:
    def __init__(self, responder, *args, **kwargs):
        self._responder = responder

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, url, json=None, **kwargs):
        return self._responder(url, json)


class _FakeCursor:
    def __init__(self):
        self.executed = []

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

    def execute(self, sql, params=None):
        self.executed.append((sql, params))

    def fetchone(self):
        if self.executed and "FROM users" in self.executed[-1][0]:
            return {"user_id": "11111111-1111-1111-1111-111111111111"}
        if self.executed and "RETURNING blueprint_id" in self.executed[-1][0]:
            return {"blueprint_id": "22222222-2222-2222-2222-222222222222"}
        return None


class _FakeConn:
    def __init__(self, cur):
        self._cur = cur

    def cursor(self):
        return self._cur


@pytest.mark.anyio
async def test_gateway_maps_422_scribble_cleanly(monkeypatch):
    def responder(url, payload):
        assert url.endswith("/api/v1/ai/generate-sketch-concept")
        assert payload["shape"] == "round"
        return SimpleNamespace(
            status_code=422,
            json=lambda: {
                "detail": {
                    "code": "SKETCH_UNRECOGNIZABLE",
                    "message": "Random scribbles detected.",
                    "tips": ["Draw clear shapes like stars or snowmen."],
                    "reasons": "Tangled zigzags.",
                }
            },
        )

    monkeypatch.setattr(client_ep.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(responder))
    req = SketchConceptRequest(shape="round", tiers=1, bottom_diameter_cm=20.0, sketch_image_b64="data:image/png;base64,AAAA")
    res = await client_ep.generate_sketch_concept(req, user=None)
    assert isinstance(res, JSONResponse)
    assert res.status_code == 422
    body = json.loads(res.body)
    assert body["code"] == "SKETCH_UNRECOGNIZABLE"
    assert body["tips"] == ["Draw clear shapes like stars or snowmen."]


@pytest.mark.anyio
async def test_gateway_maps_400_and_503_cleanly(monkeypatch):
    monkeypatch.setattr(
        client_ep.httpx,
        "AsyncClient",
        lambda *a, **kw: _FakeAsyncClient(
            lambda url, payload: SimpleNamespace(
                status_code=400,
                json=lambda: {"detail": {"policy_id": "OKF-POLICY-ZERO-CASHPULL", "message_en": "No cash-pull allowed."}},
            )
        ),
    )
    res_400 = await client_ep.generate_sketch_concept(SketchConceptRequest(sketch_image_b64="abc"), user=None)
    assert res_400.status_code == 400
    assert json.loads(res_400.body)["code"] == "OKF-POLICY-ZERO-CASHPULL"

    monkeypatch.setattr(
        client_ep.httpx,
        "AsyncClient",
        lambda *a, **kw: _FakeAsyncClient(
            lambda url, payload: SimpleNamespace(
                status_code=503,
                json=lambda: {"detail": {"code": "IMAGE_SYNTHESIS_UNAVAILABLE", "message": "9router unavailable."}},
            )
        ),
    )
    res_503 = await client_ep.generate_sketch_concept(SketchConceptRequest(sketch_image_b64="abc"), user=None)
    assert res_503.status_code == 503
    assert json.loads(res_503.body)["code"] == "IMAGE_SYNTHESIS_UNAVAILABLE"


@pytest.mark.anyio
async def test_gateway_success_calculates_price_and_persists_blueprint(monkeypatch):
    fake_cur = _FakeCursor()

    @contextlib.contextmanager
    def fake_get_db():
        yield _FakeConn(fake_cur)

    def responder(url, payload):
        assert payload["tiers"] == 2
        assert payload["top_diameter_cm"] == 18.0
        return SimpleNamespace(
            status_code=200,
            json=lambda: {
                "status": 1,
                "session_id": "33333333-3333-3333-3333-333333333333",
                "sketch_img_url": "http://localhost:9000/customcakeai-media/concepts/sketch_in.png",
                "feasibility": {"tiers": 2, "base_diameter_cm": 24.0, "is_feasible": True},
                "sketch_analysis": {
                    "motifs": [{"label": "snowman"}, {"label": "christmas tree"}],
                    "rag_matched_docs": ["MOT-02-SEASONAL-FIGURES"],
                },
                "concepts": [
                    {
                        "id": 1,
                        "title": "Artisan Heart Snowman Cake",
                        "structure": "2 Tiers • 16–20 servings",
                        "frosting_style": "Smooth Blush Pink Buttercream",
                        "topper": "Snowman, Christmas Tree",
                        "concept_img_url": "http://localhost:9000/customcakeai-media/concepts/out.jpg",
                        "cake_price_estimate": 1.0,
                        "tag": "2D Canvas Sketch",
                    }
                ],
            },
        )

    monkeypatch.setattr(client_ep.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient(responder))
    monkeypatch.setattr(client_ep, "get_db", fake_get_db)
    monkeypatch.setattr(client_ep.PricingCalculationService, "_get_live_lookups", lambda: {
        "base_prices": client_ep.PricingCalculationService.BASE_SPONGE_PRICES,
        "tier_surcharges": client_ep.PricingCalculationService.TIER_SURCHARGES,
        "flavor_surcharges": client_ep.PricingCalculationService.FLAVOR_SURCHARGE,
        "frosting_surcharges": client_ep.PricingCalculationService.FROSTING_SURCHARGE,
    })

    req = SketchConceptRequest(
        tiers=2,
        shape="heart",
        bottom_diameter_cm=24.0,
        top_diameter_cm=18.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Blush Pink",
        lettering_text="Happy Holidays",
        sketch_image_b64="data:image/png;base64,XYZ",
    )
    res = await client_ep.generate_sketch_concept(req, user={"sub": "11111111-1111-1111-1111-111111111111"})
    assert res.status == 1
    assert res.data["blueprint_id"] == "22222222-2222-2222-2222-222222222222"
    assert res.data["concepts"][0]["cake_price_estimate"] > 100000.0
    bp_insert = [p for sql, p in fake_cur.executed if "INSERT INTO design_blueprints" in sql][0]
    saved_canvas = json.loads(bp_insert[5])
    assert saved_canvas["mode"] == "SKETCH_CANVAS"
    assert saved_canvas["shape"] == "heart"
    assert saved_canvas["motifs"] == ["snowman", "christmas tree"]
