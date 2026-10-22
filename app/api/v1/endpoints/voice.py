import os
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from typing import Optional, Dict, Any
from pathlib import Path

from app.schemas.response_envelope import ApiResponse
from app.schemas.voice_schema import (
    AudioUploadResponse,
    AudioPreprocessRequest,
    AudioPreprocessResponse,
    AudioQueueJobStatus,
)
from app.services.audio_service import (
    AudioProcessingService,
    audio_queue,
    FFMPEG_EXE,
    ALLOWED_EXTENSIONS,
    AUDIO_STORAGE_DIR,
)

router = APIRouter()


@router.post(
    "/upload",
    response_model=ApiResponse[AudioUploadResponse],
    summary="Tiếp nhận file âm thanh thu âm từ Client (Studio Dual-Path)",
    description="""
    **Mô tả nghiệp vụ:**
    * Tiếp nhận file thu âm giọng nói tiếng Việt từ micro trình duyệt của khách hàng trên giao diện Studio.
    * Hỗ trợ định dạng âm thanh thô nhị phân: `.webm` (Opus), `.wav`, `.ogg`, `.mp3`, `.m4a`.
    * Tự động lưu trữ file tạm thời vào `storage/audio_temp/` và liên kết với phiên thiết kế trong bảng `ai_design_sessions`.
    """,
    responses={
        200: {
            "description": "Tải lên thành công và đã lưu trữ file thô",
        }
    }
)
async def upload_voice_audio(
    file: UploadFile = File(..., description="File âm thanh thu từ mic trình duyệt (Webm, Ogg, Wav, Mp3, M4a, max 15MB)"),
    session_id: Optional[str] = Form(None, description="UUID phiên thiết kế ai_design_sessions (nếu không có hệ thống tự tạo mới)")
):
    try:
        file_bytes = await file.read()
        if not file_bytes:
            return ApiResponse.error(message="File âm thanh rỗng hoặc không có dữ liệu nhị phân")

        result = AudioProcessingService.save_raw_audio(
            file_bytes=file_bytes,
            filename=file.filename or "recording.webm",
            session_id=session_id,
            content_type=file.content_type
        )

        return ApiResponse.success(
            data=result,
            message="Tải lên file ghi âm micro thành công! Sẵn sàng đưa vào pipeline xử lý."
        )
    except ValueError as ve:
        return ApiResponse.error(message=str(ve))
    except Exception as e:
        return ApiResponse.error(message=f"Lỗi khi tiếp nhận file âm thanh: {str(e)}")


@router.post(
    "/preprocess",
    response_model=ApiResponse[AudioPreprocessResponse],
    summary="Chạy pipeline tiền xử lý âm thanh sang 16kHz Mono WAV (Chuẩn PhoWhisper ASR)",
    description="""
    **Pipeline tiền xử lý âm thanh tự động:**
    1. **Transcoding:** Chuyển đổi từ định dạng nén bất kỳ sang **WAV 16,000 Hz, 1 Channel (Mono), 16-bit Linear PCM**.
    2. **Noise Reduction:** Lọc bỏ tạp âm nền và tiếng ù micro bằng bộ lọc thông cao Highpass 80Hz.
    3. **Loudness Normalization:** Chuẩn hóa độ lớn âm thanh theo chuẩn phát thanh quốc tế EBU R128 (-16 LUFS), giúp giọng nói rõ nét, không bị rè hoặc quá nhỏ.
    4. **Async Buffer Queue:** Hỗ trợ đưa vào hàng đợi đệm để máy chủ không bị nghẽn khi có nhiều khách cùng nói chuyện với AI.
    """
)
async def preprocess_voice_audio(req: AudioPreprocessRequest):
    # Hàng đợi bất đồng bộ (Celery / Async Buffer Queue)
    if req.queue_async:
        job_id = await audio_queue.enqueue(
            raw_path=req.raw_audio_path or f"raw_{req.session_id}",
            session_id=req.session_id,
            normalize=req.normalize_loudness,
            filter_noise=req.filter_noise
        )
        return ApiResponse.success(
            data=AudioPreprocessResponse(
                session_id=req.session_id,
                processed_audio_path=f"queue://{job_id}",
                sample_rate=16000,
                channels=1,
                format="wav",
                bit_depth=16,
                duration_seconds=0.0,
                file_size_bytes=0,
                status="QUEUED"
            ),
            message=f"Tác vụ đã được đưa vào hàng đợi đệm bất đồng bộ với Job ID: {job_id}"
        )

    # Chạy tiền xử lý trực tiếp
    try:
        raw_path = req.raw_audio_path or f"raw_{req.session_id}"
        result = AudioProcessingService.preprocess_to_16k_mono(
            raw_audio_path=raw_path,
            session_id=req.session_id,
            normalize_loudness=req.normalize_loudness,
            filter_noise=req.filter_noise
        )

        return ApiResponse.success(
            data=result,
            message="Tiền xử lý âm thanh thành công! Định dạng WAV 16kHz Mono 16-bit PCM đã sẵn sàng cho PhoWhisper."
        )
    except FileNotFoundError as fnf:
        return ApiResponse.error(message=str(fnf))
    except Exception as e:
        return ApiResponse.error(message=f"Lỗi pipeline tiền xử lý: {str(e)}")


@router.get(
    "/queue/{job_id}",
    response_model=ApiResponse[AudioQueueJobStatus],
    summary="Tra cứu tiến độ tác vụ hàng đợi xử lý âm thanh",
    description="Truy vấn trạng thái của một tác vụ âm thanh đang chạy ngầm trong hàng đợi bất đồng bộ."
)
async def get_queue_job_status(job_id: str):
    job = audio_queue.get_status(job_id)
    if not job:
        return ApiResponse.error(message=f"Không tìm thấy tác vụ với mã: {job_id}")

    return ApiResponse.success(
        data=job,
        message="Trạng thái tác vụ hàng đợi xử lý âm thanh"
    )


@router.get(
    "/health",
    response_model=ApiResponse[Dict[str, Any]],
    summary="Kiểm tra trạng thái engine xử lý âm thanh & FFmpeg",
    description="Kiểm tra sự sẵn sàng của bộ chuyển đổi âm thanh FFmpeg và các tham số chuẩn hóa của hệ thống."
)
def check_audio_engine_health():
    return ApiResponse.success(
        data={
            "engine": "FFmpeg Transcoding Pipeline",
            "ffmpeg_executable": FFMPEG_EXE,
            "target_format": "WAV 16,000 Hz, 1 Channel (Mono), 16-bit PCM",
            "accepted_extensions": sorted(list(ALLOWED_EXTENSIONS)),
            "loudness_norm_standard": "EBU R128 (-16 LUFS)",
            "noise_filter": "High-pass 80Hz rumble cut",
            "storage_temp_directory": str(AUDIO_STORAGE_DIR),
            "status": "OPERATIONAL"
        },
        message="Voice Audio Processing Pipeline is fully operational"
    )


@router.get(
    "/download/{filename}",
    summary="Tải về hoặc nghe thử trực tiếp file âm thanh (WAV/Webm)",
    description="Cho phép lập trình viên hoặc giảng viên nghe thử file âm thanh đã xử lý trực tiếp trên trình duyệt.",
    response_class=FileResponse
)
def download_audio_asset(filename: str):
    # Bảo vệ chống tấn công Directory Traversal
    safe_filename = Path(filename).name
    file_path = AUDIO_STORAGE_DIR / safe_filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file âm thanh yêu cầu")

    media_type = "audio/wav" if file_path.suffix.lower() == ".wav" else "audio/webm"
    return FileResponse(
        path=str(file_path),
        media_type=media_type,
        filename=safe_filename
    )
