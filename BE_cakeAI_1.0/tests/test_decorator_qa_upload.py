import io
import uuid
import pytest
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import get_db

client = TestClient(app)


def test_decorator_upload_qa_image_formats():
    """Verify upload-qa-image accepts JPG, PNG, WEBP, GIF and writes to static disk storage."""
    formats = [
        ("test_turntable.jpg", b"\xff\xd8\xff\xe0\x00\x10JFIFfakejpgdata", "image/jpeg"),
        ("test_turntable.png", b"\x89PNG\r\n\x1a\n\x00\x00\x00\rfakepngdata", "image/png"),
        ("test_turntable.webp", b"RIFF\x00\x00\x00\x00WEBPVP8 fakewebpdata", "image/webp"),
        ("test_turntable.gif", b"GIF89afakegifdata", "image/gif"),
    ]

    for fname, data, mime in formats:
        response = client.post(
            "/api/v1/decorator/upload-qa-image",
            files={"file": (fname, io.BytesIO(data), mime)},
        )
        assert response.status_code == 200, f"Upload failed for {fname}: {response.text}"
        res_json = response.json()
        assert res_json["status"] == 1
        assert "url" in res_json["data"]
        rel_url = res_json["data"]["url"]
        assert rel_url.startswith("/uploads/qa/")

        # Verify physical file existence on disk
        disk_path = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public") / rel_url.lstrip("/")
        assert disk_path.exists(), f"Persisted file missing on disk: {disk_path}"


def test_decorator_submit_qa_database_persistence():
    """Verify submit-qa creates real PostgreSQL qa_inspections row and updates order to READY_FOR_HANDOFF."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT pt.production_task_id, pt.order_id, o.order_code
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                WHERE pt.station_type IN ('DECOR', 'DECORATING')
                ORDER BY pt.created_at DESC
                LIMIT 1;
                """
            )
            task = cur.fetchone()

    assert task is not None, "At least one decoration task must exist for QA test"
    task_id = str(task["production_task_id"])
    order_id = str(task["order_id"])

    # 1. Upload photo 1 & 2 via multipart with valid image payloads
    fe_cakes = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public/images/cakes")
    cake_f = fe_cakes / "cake_001_15789855.jpg"
    box_f = fe_cakes / "cake_luxury_gift_packaging_box.jpg"
    cake_bytes = cake_f.read_bytes() if cake_f.is_file() else b"\xff\xd8\xff\xe0" + b"0" * 600
    box_bytes = box_f.read_bytes() if box_f.is_file() else b"\x89PNG\r\n\x1a\n" + b"0" * 600

    r1 = client.post(
        "/api/v1/decorator/upload-qa-image",
        files={"file": ("finished_turntable.jpg", io.BytesIO(cake_bytes), "image/jpeg")},
    )
    r2 = client.post(
        "/api/v1/decorator/upload-qa-image",
        files={"file": ("packaged_box.png", io.BytesIO(box_bytes), "image/png")},
    )
    cake_url = r1.json()["data"]["url"]
    box_url = r2.json()["data"]["url"]

    # 2. Submit QA inspection
    submit_payload = {
        "task_id": task_id,
        "cake_pic_url": cake_url,
        "box_pic_url": box_url,
        "notes": "Verified by Decorator QA automated suite - 100% pristine finish",
    }
    r_submit = client.post("/api/v1/decorator/board/submit-qa", json=submit_payload)
    assert r_submit.status_code == 200, f"QA submit failed: {r_submit.text}"
    submit_data = r_submit.json()
    assert submit_data["status"] == 1
    assert "inspection_id" in submit_data["data"]
    inspection_id = submit_data["data"]["inspection_id"]

    # 3. Verify 100% genuine database persistence in qa_inspections table
    with get_db() as conn:
        with conn.cursor() as cur:
            try:
                cur.execute(
                    """
                    SELECT inspection_id, production_task_id, cake_pic, box_pic, inspected_at
                    FROM qa_inspections
                    WHERE inspection_id = %s::uuid;
                    """,
                    (inspection_id,),
                )
                inspect_row = cur.fetchone()
                assert inspect_row is not None, "QA inspection row not found in PostgreSQL!"
                assert inspect_row["cake_pic"] == cake_url
                assert inspect_row["box_pic"] == box_url

                # Verify task updated to COMPLETED
                cur.execute(
                    "SELECT task_status FROM production_tasks WHERE production_task_id = %s::uuid;",
                    (task_id,),
                )
                assert cur.fetchone()["task_status"] == "COMPLETED"

                # Verify order updated to READY_FOR_HANDOFF
                cur.execute(
                    "SELECT order_status FROM orders WHERE order_id = %s::uuid;",
                    (order_id,),
                )
                assert cur.fetchone()["order_status"] == "READY_FOR_HANDOFF"
            finally:
                # Clean up test inspection row to protect live orders from test pollution
                cur.execute("DELETE FROM qa_inspections WHERE inspection_id = %s::uuid;", (inspection_id,))
                conn.commit()


def test_decorator_submit_qa_with_base64_data_urls():
    """Verify submit-qa automatically decodes and persists base64 data URLs to static disk without truncation."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_id, order_code FROM orders ORDER BY created_at DESC LIMIT 1;")
            order = cur.fetchone()

    assert order is not None

    b64_cake = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA="
    b64_box = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

    submit_payload = {
        "task_id": order["order_code"],
        "cake_pic_url": b64_cake,
        "box_pic_url": b64_box,
        "notes": "Testing Base64 auto-persist pipeline",
    }
    r_submit = client.post("/api/v1/decorator/board/submit-qa", json=submit_payload)
    assert r_submit.status_code == 200, f"Submit failed: {r_submit.text}"
    data = r_submit.json()["data"]
    assert data["cake_pic"].startswith("/uploads/qa/qa_cake_")
    assert data["box_pic"].startswith("/uploads/qa/qa_box_")

    # Confirm files written on disk
    cake_disk = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public") / data["cake_pic"].lstrip("/")
    box_disk = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public") / data["box_pic"].lstrip("/")
    assert cake_disk.exists()
    assert box_disk.exists()

    # Clean up test row
    if "inspection_id" in data:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM qa_inspections WHERE inspection_id = %s::uuid;", (data["inspection_id"],))
                conn.commit()
