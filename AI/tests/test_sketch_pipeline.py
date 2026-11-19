import base64
import json
import sys
from pathlib import Path

import httpx
import pytest
from fastapi import HTTPException

AI_ROOT = Path(__file__).resolve().parents[1]
if str(AI_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_ROOT))

from app.api.v1 import endpoints


# Minimal valid 1x1 PNG padded with harmless trailing metadata? No, just repeat base64 image chunks?
# Actually _decode_sketch_bytes uses base64.b64decode(validate=True); a valid 16x16 PNG (~280 b64 chars) works cleanly!
# Let's build a real minimal PNG via zlib in helper.
import struct
import zlib


def _make_dummy_png_b64(width: int = 128, height: int = 128) -> str:
    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            rows.extend(((x * 7 + y * 3) % 255, (x * 5 + y * 11) % 255, (x * 13 + y * 2) % 255))
    compressed = zlib.compress(bytes(rows))

    def _chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png_bytes = b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", ihdr) + _chunk(b"IDAT", compressed) + _chunk(b"IEND", b"")
    data_uri = "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")
    assert len(data_uri) > 260
    return data_uri


VALID_SKETCH_B64 = _make_dummy_png_b64()
FAKE_JPEG_B64 = base64.b64encode(b"\xff\xd8\xff" + b"JPEGDATA" * 90).decode("ascii")


@pytest.mark.anyio
async def test_valid_christmas_sketch_single_image_and_rag_hit(monkeypatch):
    vision_calls = []
    image_calls = []

    def vision_handler(request: httpx.Request) -> httpx.Response:
        vision_calls.append(json.loads(request.content))
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "is_recognizable": True,
                                    "is_scribble": False,
                                    "confidence": 0.91,
                                    "motifs": [
                                        {"label": "christmas tree", "placement": "top-left", "colors": ["green", "red"]},
                                        {"label": "snowman", "placement": "top-center", "colors": ["white", "red"]},
                                    ],
                                    "reasons": "Clear pine tree with star topper beside a smiling snowman.",
                                }
                            )
                        }
                    }
                ]
            },
        )

    def image_handler(request: httpx.Request) -> httpx.Response:
        body = json.loads(request.content)
        image_calls.append(body)
        return httpx.Response(
            200,
            json={"data": [{"b64_json": FAKE_JPEG_B64}]},
        )

    monkeypatch.setattr(
        endpoints.minio_service,
        "upload_concept_bytes",
        lambda image_data, filename, content_type: f"http://localhost:9000/customcakeai-media/concepts/{filename}",
    )

    req = endpoints.SketchConceptRequest(
        tiers=2,
        shape="heart",
        bottom_diameter_cm=24.0,
        top_diameter_cm=18.0,
        sponge_flavor="Vanille de Madagascar",
        frosting_color="Blush Pink",
        lettering_text="Merry Xmas",
        sketch_image_b64=VALID_SKETCH_B64,
        sketch_prompt="",
        view_mode="oblique",
        variation=1,
    )

    result = await endpoints.run_sketch_pipeline(
        req,
        vision_transport=httpx.MockTransport(vision_handler),
        image_transport=httpx.MockTransport(image_handler),
    )

    assert result["status"] == 1
    assert len(result["concepts"]) == 1
    assert len(vision_calls) == 1
    assert len(image_calls) == 1
    assert image_calls[0]["n"] == 1
    assert "MOT-02-SEASONAL-FIGURES" in result["sketch_analysis"]["rag_matched_docs"]
    assert "snowman" in image_calls[0]["prompt"].lower()
    assert "christmas tree" in image_calls[0]["prompt"].lower()
    assert result["concepts"][0]["concept_img_url"].startswith("http://localhost:9000/")


@pytest.mark.anyio
async def test_scribble_sketch_rejected_422_zero_image_calls():
    image_calls = []

    def vision_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "is_recognizable": False,
                                    "is_scribble": True,
                                    "confidence": 0.14,
                                    "motifs": [],
                                    "reasons": "Chaotic overlapping zigzags and random loops.",
                                }
                            )
                        }
                    }
                ]
            },
        )

    def image_handler(request: httpx.Request) -> httpx.Response:
        image_calls.append(request)
        return httpx.Response(200, json={"data": [{"b64_json": FAKE_JPEG_B64}]})

    req = endpoints.SketchConceptRequest(
        tiers=1,
        shape="round",
        bottom_diameter_cm=20.0,
        frosting_color="Butter Cream",
        sketch_image_b64=VALID_SKETCH_B64,
    )

    with pytest.raises(HTTPException) as exc_info:
        await endpoints.run_sketch_pipeline(
            req,
            vision_transport=httpx.MockTransport(vision_handler),
            image_transport=httpx.MockTransport(image_handler),
        )

    assert exc_info.value.status_code == 422
    assert exc_info.value.detail["code"] == "SKETCH_UNRECOGNIZABLE"
    assert len(image_calls) == 0


@pytest.mark.anyio
async def test_cash_pull_motif_rejected_400_zero_image_calls():
    image_calls = []

    def vision_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "is_recognizable": True,
                                    "is_scribble": False,
                                    "confidence": 0.88,
                                    "motifs": [
                                        {"label": "cash pull money roll", "placement": "top-center", "colors": ["green"]}
                                    ],
                                    "reasons": "Customer drew a cash-pull money roll.",
                                }
                            )
                        }
                    }
                ]
            },
        )

    def image_handler(request: httpx.Request) -> httpx.Response:
        image_calls.append(request)
        return httpx.Response(200, json={"data": [{"b64_json": FAKE_JPEG_B64}]})

    req = endpoints.SketchConceptRequest(
        tiers=1,
        shape="square",
        bottom_diameter_cm=22.0,
        frosting_color="Pastel Mint",
        sketch_image_b64=VALID_SKETCH_B64,
    )

    with pytest.raises(HTTPException) as exc_info:
        await endpoints.run_sketch_pipeline(
            req,
            vision_transport=httpx.MockTransport(vision_handler),
            image_transport=httpx.MockTransport(image_handler),
        )

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail["allowed"] is False
    assert len(image_calls) == 0


@pytest.mark.anyio
async def test_router_unavailable_raises_503_without_unsplash_fallback():
    def vision_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "is_recognizable": True,
                                    "is_scribble": False,
                                    "confidence": 0.9,
                                    "motifs": [{"label": "star", "placement": "top-center", "colors": ["gold"]}],
                                    "reasons": "Simple five-pointed star.",
                                }
                            )
                        }
                    }
                ]
            },
        )

    def failing_image_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(503, json={"error": "9router upstream busy"})

    req = endpoints.SketchConceptRequest(
        tiers=1,
        shape="round",
        bottom_diameter_cm=20.0,
        frosting_color="Ivory Whisper",
        sketch_image_b64=VALID_SKETCH_B64,
    )

    with pytest.raises(HTTPException) as exc_info:
        await endpoints.run_sketch_pipeline(
            req,
            vision_transport=httpx.MockTransport(vision_handler),
            image_transport=httpx.MockTransport(failing_image_handler),
        )

    assert exc_info.value.status_code == 503
    assert exc_info.value.detail["code"] == "IMAGE_SYNTHESIS_UNAVAILABLE"
    assert "unsplash" not in str(exc_info.value.detail).lower()
