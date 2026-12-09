import pytest
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
from app.api.v1.endpoints.client import _sanitize_qa_pic_url, _build_tracking_payload
from app.services.mail_service import (
    MailService,
    CinemaTicketResult,
    _resolve_image_bytes,
    _resolve_image_file_path,
)

client = TestClient(app)


def test_sanitize_qa_pic_url():
    """Verify that _sanitize_qa_pic_url strips dead ports and returns fallbacks for missing/corrupt files."""
    # Dead MinIO / 9000
    assert _sanitize_qa_pic_url(
        "http://127.0.0.1:9000/customcakeai-media/cake.jpg",
        fallback="/images/cakes/cake_001_15789855.jpg"
    ) == "/images/cakes/cake_001_15789855.jpg"

    assert _sanitize_qa_pic_url(
        "http://localhost:9000/customcakeai-media/box.jpg",
        fallback="/images/cakes/cake_luxury_gift_packaging_box.jpg"
    ) == "/images/cakes/cake_luxury_gift_packaging_box.jpg"

    # None and empty
    assert _sanitize_qa_pic_url(None, fallback="/fb.jpg") == "/fb.jpg"
    assert _sanitize_qa_pic_url("", fallback="/fb.jpg") == "/fb.jpg"
    assert _sanitize_qa_pic_url("   ", fallback="/fb.jpg") == "/fb.jpg"

    # Missing file under /uploads/qa/ -> must return fallback
    assert _sanitize_qa_pic_url("/uploads/qa/missing_non_existent_cake.jpg", fallback="/fb.jpg") == "/fb.jpg"

    # Valid external Cloud/CDN URLs
    assert _sanitize_qa_pic_url("https://images.unsplash.com/photo-123", fallback="/fb.jpg") == "https://images.unsplash.com/photo-123"

    # Valid verified relative asset paths
    assert _sanitize_qa_pic_url("/images/cakes/cake_001_15789855.jpg", fallback="/fb.jpg") == "/images/cakes/cake_001_15789855.jpg"


def test_serve_uploaded_media_fallback():
    """Verify FastAPI GET /uploads/qa/... gracefully serves fallback cake/box image instead of 404."""
    # 1. Non-existent cake image should serve authentic cake fallback
    r_cake = client.get("/uploads/qa/non_existent_qa_cake_photo_99999.jpg")
    assert r_cake.status_code == 200
    assert len(r_cake.content) > 1000  # Authentic image bytes
    assert "image" in r_cake.headers.get("content-type", "")

    # 2. Non-existent box image should serve authentic ribbon box fallback
    r_box = client.get("/uploads/qa/non_existent_qa_box_photo_99999.jpg")
    assert r_box.status_code == 200
    assert len(r_box.content) > 1000
    assert "image" in r_box.headers.get("content-type", "")


def test_mail_service_inline_fallback_on_missing_file():
    """Verify MailService embeds authentic image bytes even if the custom upload file is missing on disk."""
    # Test with a completely missing / deleted QA photo path
    missing_target = "/uploads/qa/missing_custom_qa_file_12345.jpg"
    res = _resolve_image_bytes(missing_target, fallback_cid="qa_evidence_01")
    assert res is not None
    assert res["cid"] == "qa_evidence_01"
    assert len(res["data"]) > 1000
    assert res["subtype"] == "jpeg"

    # Test with box CID
    missing_box = "/uploads/qa/missing_custom_box_file_12345.jpg"
    res_box = _resolve_image_bytes(missing_box, fallback_cid="qa_evidence_02")
    assert res_box is not None
    assert res_box["cid"] == "qa_evidence_02"
    assert len(res_box["data"]) > 1000
    assert res_box["subtype"] == "jpeg"


def test_mail_service_inline_fallback_on_corrupt_dummy_file(tmp_path):
    """Verify MailService rejects corrupt dummy files (< 500 bytes) and falls back to authentic image bytes."""
    corrupt_file = tmp_path / "corrupt_dummy_cake.jpg"
    corrupt_file.write_bytes(b"\xff\xd8\xff\xe0photo1")  # 10 bytes

    res = _resolve_image_bytes(str(corrupt_file), fallback_cid="qa_evidence_01")
    assert res is not None
    assert res["cid"] == "qa_evidence_01"
    assert len(res["data"]) > 1000  # Must be authentic fallback bytes, NOT the 10-byte dummy!
    assert res["subtype"] == "jpeg"


def test_build_cinema_ticket_html_with_missing_qa_photos():
    """Verify build_cinema_ticket_html produces valid inline CID attachments even with missing or dead QA photos."""
    ctx = {
        "order": {
            "order_code": "CAKE-QA-RESILIENT-01",
            "order_status": "READY_FOR_HANDOFF",
            "customer_name": "Patron Test",
            "customer_phone": "0987654321",
            "grand_total": 850000,
        },
        "items": [],
        "blueprint": None,
        "qa": {
            "cake_pic": "http://127.0.0.1:9000/customcakeai-media/cake.jpg",
            "box_pic": "http://127.0.0.1:9000/customcakeai-media/box.jpg",
        },
    }

    res = MailService.build_cinema_ticket_html(
        ctx=ctx,
        stage_key="READY_FOR_HANDOFF",
    )

    assert isinstance(res, CinemaTicketResult)
    subj, html_body = res
    assert "cid:qa_evidence_01" in html_body
    assert "cid:qa_evidence_02" in html_body
    assert len(res.inline_images) == 2
    assert res.inline_images[0]["cid"] == "qa_evidence_01"
    assert res.inline_images[1]["cid"] == "qa_evidence_02"
    assert len(res.inline_images[0]["data"]) > 1000
    assert len(res.inline_images[1]["data"]) > 1000
