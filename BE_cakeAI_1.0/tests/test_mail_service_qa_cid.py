import io
import re
from email.mime.multipart import MIMEMultipart
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from app.api.v1.endpoints.decorator import _persist_image_if_base64
from app.services.mail_service import (
    CinemaTicketResult,
    MailService,
    _resolve_image_bytes,
    _resolve_image_file_path,
    _sniff_image_subtype,
)


def test_cinema_ticket_result_unpacking_compatibility():
    """Verify CinemaTicketResult can unpack as 2 items (subject, html_body) and provides .inline_images."""
    result = CinemaTicketResult("My Subject", "<html>body</html>", [{"cid": "qa_01", "data": b"123"}])
    # 2-element unpack
    subj, body = result
    assert subj == "My Subject"
    assert body == "<html>body</html>"

    # Properties
    assert result.subject == "My Subject"
    assert result.html_body == "<html>body</html>"
    assert len(result.inline_images) == 1
    assert result.inline_images[0]["cid"] == "qa_01"


def test_resolve_image_bytes_base64():
    """Verify base64 data URLs decode to raw bytes and set correct MIME subtype."""
    # 1x1 transparent PNG base64
    b64_png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    res = _resolve_image_bytes(b64_png, fallback_cid="qa_evidence_01")
    assert res is not None
    assert res["cid"] == "qa_evidence_01"
    assert res["subtype"] == "png"
    assert len(res["data"]) > 0


def test_resolve_image_bytes_disk_and_url():
    """Verify local files and localhost URLs resolve to valid binary image data."""
    # 1. Existing QA upload in storage/uploads/qa or fallback cake image
    qa_files = list(Path("storage/uploads/qa").glob("*.jpg"))
    test_target = f"/uploads/qa/{qa_files[0].name}" if qa_files else "http://localhost:8000/images/cakes/cake_002_15659580.jpg"

    res = _resolve_image_bytes(test_target, fallback_cid="qa_evidence_01")
    assert res is not None, f"Failed to resolve {test_target}"
    assert res["cid"] == "qa_evidence_01"
    assert len(res["data"]) > 0
    assert res["subtype"] in ("jpeg", "png", "webp", "gif")


def test_resolve_image_file_path_and_bytes_with_query_params():
    """Verify URLs with query params (e.g. ?v=2 or ?t=1732050000) resolve cleanly without breaking disk path lookup."""
    qa_files = list(Path("storage/uploads/qa").glob("*.jpg"))
    fn = qa_files[0].name if qa_files else "cake_002_15659580.jpg"

    # Relative with query param
    target_rel = f"/uploads/qa/{fn}?v=2&cache=false"
    p = _resolve_image_file_path(target_rel)
    assert p is not None, f"Failed to resolve relative path with query: {target_rel}"
    assert p.is_file()

    res = _resolve_image_bytes(target_rel, fallback_cid="qa_evidence_01")
    assert res is not None
    assert res["cid"] == "qa_evidence_01"
    assert len(res["data"]) > 0


def test_sniff_image_subtype_magic_bytes():
    """Verify magic bytes detection accurately identifies JPEG, PNG, GIF, WEBP, and BMP."""
    assert _sniff_image_subtype(b"\xff\xd8\xff\xe0\x00\x10JFIF") == "jpeg"
    assert _sniff_image_subtype(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR") == "png"
    assert _sniff_image_subtype(b"GIF89a\x01\x00\x01\x00") == "gif"
    assert _sniff_image_subtype(b"RIFF\x1a\x00\x00\x00WEBPVP8 ") == "webp"
    assert _sniff_image_subtype(b"BM\x36\x00\x00\x00\x00\x00\x00\x00") == "bmp"
    assert _sniff_image_subtype(b"unknown_bytes_data", fallback="jpeg") == "jpeg"


def test_resolve_image_bytes_localhost_http_fetch():
    """Verify that when a localhost URL is provided and not directly found as a static file, HTTP fetch succeeds."""
    # Test against mock or local running server
    with patch("urllib.request.urlopen") as mock_urlopen:
        mock_resp = MagicMock()
        mock_resp.status = 200
        mock_resp.read.return_value = b"\xff\xd8\xff\xe0mock_jpeg_bytes"
        mock_urlopen.return_value.__enter__.return_value = mock_resp

        res = _resolve_image_bytes("http://127.0.0.1:9000/customcakeai-media/remote_qa_01.jpg", fallback_cid="qa_evidence_01")
        assert res is not None
        assert res["cid"] == "qa_evidence_01"
        assert res["subtype"] == "jpeg"
        assert res["data"] == b"\xff\xd8\xff\xe0mock_jpeg_bytes"


def test_build_cinema_ticket_html_with_qa_photos_cid():
    """Verify build_cinema_ticket_html embeds cid:qa_evidence_01 and returns inline_images."""
    ctx = {
        "order": {
            "order_code": "CAKE-TEST-CID99",
            "order_status": "READY_FOR_HANDOFF",
            "customer_name": "Nguyen Van A",
            "customer_phone": "0901234567",
            "grand_total": 450000,
        },
        "items": [],
        "blueprint": None,
        "qa": None,
    }

    # Use base64 or sample photos for extra_photos
    extra = [
        "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    ]

    res = MailService.build_cinema_ticket_html(
        ctx=ctx,
        stage_key="READY_FOR_HANDOFF",
        extra_photos=extra,
    )

    assert isinstance(res, CinemaTicketResult)
    subj, html_body = res
    assert "READY_FOR_HANDOFF" not in subj  # Human readable in subject
    assert "QA Passed & Ready for Handoff" in subj
    assert "cid:qa_evidence_01" in html_body
    assert "cid:qa_evidence_02" in html_body
    assert "QA Evidence 01" in html_body
    assert "QA Evidence 02" in html_body

    assert len(res.inline_images) == 2
    assert res.inline_images[0]["cid"] == "qa_evidence_01"
    assert res.inline_images[1]["cid"] == "qa_evidence_02"


def test_send_email_constructs_multipart_related_with_rfc_headers():
    """Verify send_email with inline_images creates multipart/related with Date, Message-ID, Content-ID, X-Attachment-Id, and filename."""
    captured_msg = None

    def mock_sendmail(from_addr, to_addrs, msg_str):
        nonlocal captured_msg
        captured_msg = msg_str

    inline_images = [
        {
            "cid": "qa_evidence_01",
            "data": b"\xff\xd8\xff\xe0samplecakebytes",
            "filename": "finished_cake.jpg",
            "subtype": "jpeg",
        },
        {
            "cid": "qa_evidence_02",
            "data": b"\x89PNG\r\n\x1a\nsampleboxbytes",
            "filename": "sealed_box.png",
            "subtype": "png",
        },
    ]

    html_content = '<html><body><img src="cid:qa_evidence_01" alt="QA Evidence 01" /><img src="cid:qa_evidence_02" alt="QA Evidence 02" /></body></html>'

    with patch("smtplib.SMTP") as mock_smtp_cls:
        instance = MagicMock()
        mock_smtp_cls.return_value.__enter__.return_value = instance
        instance.sendmail.side_effect = mock_sendmail

        success = MailService.send_email(
            to_email="patron@gmail.com",
            subject="[Ticket #CAKE-TEST-CID99] QA Passed & Ready for Handoff",
            html_body=html_content,
            inline_images=inline_images,
        )

        assert success is True
        assert captured_msg is not None
        assert "Content-Type: multipart/related;" in captured_msg
        assert "Date:" in captured_msg
        assert "Message-ID:" in captured_msg
        assert "Content-ID: <qa_evidence_01>" in captured_msg
        assert "Content-ID: <qa_evidence_02>" in captured_msg
        assert "X-Attachment-Id: qa_evidence_01" in captured_msg
        assert "X-Attachment-Id: qa_evidence_02" in captured_msg
        assert 'filename="finished_cake.jpg"' in captured_msg
        assert 'filename="sealed_box.png"' in captured_msg

        # Parse message using standard email parser to verify inner HTML and attachments
        import email
        parsed_email = email.message_from_string(captured_msg)
        assert parsed_email.is_multipart()
        parts = list(parsed_email.walk())
        part_content_ids = [p.get("Content-ID") for p in parts if p.get("Content-ID")]
        assert "<qa_evidence_01>" in part_content_ids
        assert "<qa_evidence_02>" in part_content_ids

        # Check html body
        html_parts = [p.get_payload(decode=True).decode("utf-8") for p in parts if p.get_content_type() == "text/html"]
        assert len(html_parts) == 1
        assert "cid:qa_evidence_01" in html_parts[0]
        assert "cid:qa_evidence_02" in html_parts[0]


def test_persist_image_if_base64_dual_storage():
    """Verify base64 image persistence writes to both FE and BE storage folders."""
    b64_sample = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    saved_url = _persist_image_if_base64(b64_sample, prefix="test_dual")
    assert saved_url.startswith("/uploads/qa/test_dual_")

    fn = Path(saved_url).name
    be_file = Path("storage/uploads/qa") / fn
    fe_file = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public/uploads/qa") / fn

    assert be_file.exists(), f"BE file was not mirrored: {be_file}"
    assert fe_file.exists(), f"FE file was not created: {fe_file}"

    # Clean up test files
    be_file.unlink(missing_ok=True)
    fe_file.unlink(missing_ok=True)
