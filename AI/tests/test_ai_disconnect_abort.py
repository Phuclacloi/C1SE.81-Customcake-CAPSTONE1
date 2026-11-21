import asyncio
import base64
import io
import json
import httpx
import pytest
from PIL import Image, ImageDraw
from fastapi import HTTPException
from app.api.v1 import endpoints


class FakeDisconnectingRequest:
    def __init__(self, disconnect_after_checks: int = 1):
        self.checks = 0
        self.disconnect_after_checks = disconnect_after_checks

    async def is_disconnected(self) -> bool:
        self.checks += 1
        return self.checks > self.disconnect_after_checks


def _make_valid_sketch_b64() -> str:
    im = Image.new("RGB", (320, 240), (253, 252, 249))
    d = ImageDraw.Draw(im)
    d.ellipse((90, 70, 230, 170), fill=(248, 190, 210), outline=(150, 80, 100))
    d.line([(130, 100), (160, 140), (190, 100)], fill=(60, 25, 20), width=5)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return base64.b64encode(buf.getvalue()).decode()


@pytest.mark.anyio
async def test_sketch_pipeline_aborts_before_image_gen_when_client_disconnects():
    vision_calls = 0
    image_gen_calls = 0

    async def fake_vision_handler(request: httpx.Request) -> httpx.Response:
        nonlocal vision_calls
        vision_calls += 1
        await asyncio.sleep(0.05)
        body = {
            "choices": [
                {
                    "message": {
                        "content": json.dumps({
                            "is_recognizable": True,
                            "is_scribble": False,
                            "confidence": 0.92,
                            "motifs": [{"label": "heart", "placement": "cake top", "colors": ["red"]}],
                            "reasons": "Clear heart motif on cake top.",
                        })
                    }
                }
            ]
        }
        return httpx.Response(200, json=body)

    async def fake_image_handler(request: httpx.Request) -> httpx.Response:
        nonlocal image_gen_calls
        image_gen_calls += 1
        return httpx.Response(200, json={"data": [{"b64_json": "A" * 6000}]})

    req = endpoints.SketchConceptRequest(
        tiers=1,
        shape="round",
        bottom_diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Blush Pink",
        lettering_text="Happy Birthday",
        sketch_image_b64=_make_valid_sketch_b64(),
    )

    # Disconnect triggers right after vision completes (before image generation starts!)
    fake_request = FakeDisconnectingRequest(disconnect_after_checks=1)

    with pytest.raises(HTTPException) as exc_info:
        await endpoints.run_sketch_pipeline(
            req,
            vision_transport=httpx.MockTransport(fake_vision_handler),
            image_transport=httpx.MockTransport(fake_image_handler),
            request=fake_request,
        )

    assert exc_info.value.status_code == 499
    assert exc_info.value.detail["code"] == "CLIENT_ABORTED"
    assert vision_calls == 1
    assert image_gen_calls == 0, "Image generation must NOT be called after client disconnects!"


@pytest.mark.anyio
async def test_form_and_voice_pipeline_aborts_when_client_disconnects(monkeypatch):
    image_gen_calls = 0

    async def fake_generate_concepts(**kwargs):
        await asyncio.sleep(0.02)
        return [{"title": "Artisan Cake", "theme_en": "birthday cake"}]

    monkeypatch.setattr(endpoints.gemini_service, "generate_concepts", fake_generate_concepts)

    req = endpoints.FormConceptGenerationRequest(
        occasion="Birthday Celebration",
        tiers=1,
        diameter_cm=20.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Blush Pink",
        lettering_text="Happy Birthday",
        prompt_text="Bánh sinh nhật màu hồng pastel 1 tầng 20cm vị vani",
    )

    # Disconnect triggers right after Stage 1 (generate_concepts) before Stage 2 (images/generations)
    fake_request = FakeDisconnectingRequest(disconnect_after_checks=1)

    with pytest.raises(HTTPException) as exc_info:
        await endpoints.generate_form_concept(req, request=fake_request)

    assert exc_info.value.status_code == 499
    assert exc_info.value.detail["code"] == "CLIENT_ABORTED"
    assert image_gen_calls == 0

