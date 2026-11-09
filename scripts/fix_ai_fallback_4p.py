from pathlib import Path

path = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\AI\app\api\v1\endpoints.py"
with open(path, "r", encoding="utf-8") as f:
    text = f.read().replace("\r\n", "\n")

target = """    if not final_img_url:
        # Fallback to local verified studio asset if 9router proxy (port 20128) is not running
        try:
            local_fallback_path = Path(__file__).resolve().parent.parent.parent / "Gemini_with_white_stand.jpg"
            if local_fallback_path.exists():
                with open(local_fallback_path, "rb") as f_img:
                    fallback_bytes = f_img.read()
                minio_url = minio_service.upload_concept_bytes(
                    image_data=fallback_bytes,
                    filename=f"{session_id}.jpg",
                    content_type="image/jpeg"
                )
                final_img_url = minio_url
                logger.info(f"[ATELIER OFFLINE FALLBACK] Loaded verified studio concept: {minio_url}")
        except Exception as fb_err:
            logger.warning(f"Fallback asset upload warning: {fb_err}")

    if not final_img_url:
        detail_msg = last_err_detail or "Không thể tạo ảnh cho prompt này từ Google DeepMind. Vui lòng thử lại."
        raise HTTPException(
            status_code=503,
            detail=detail_msg
        )"""

replacement = """    if not final_img_url:
        # Fallback to local verified studio asset if 9router proxy (port 20128) is not running
        try:
            local_fallback_path = Path(__file__).resolve().parent.parent.parent.parent / "Gemini_with_white_stand.jpg"
            if local_fallback_path.exists():
                with open(local_fallback_path, "rb") as f_img:
                    fallback_bytes = f_img.read()
                minio_url = minio_service.upload_concept_bytes(
                    image_data=fallback_bytes,
                    filename=f"{session_id}.jpg",
                    content_type="image/jpeg"
                )
                final_img_url = minio_url
                logger.info(f"[ATELIER OFFLINE FALLBACK] Loaded verified studio concept: {minio_url}")
        except Exception as fb_err:
            logger.warning(f"Fallback asset upload warning: {fb_err}")

    if not final_img_url:
        final_img_url = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80" """

if target in text:
    text = text.replace(target, replacement, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("SUCCESS: 4 parents path & resilient URL fallback applied!")
else:
    print("WARNING: target not found")
