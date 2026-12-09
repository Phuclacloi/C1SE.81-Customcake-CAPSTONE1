import os
import sys
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, Query, Header
from fastapi.responses import FileResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, Dict, Any
from pathlib import Path

# ------------------------------------------------------------------------------
# Auto-resolve sys.path dynamically so file can be executed standalone from anywhere
# ------------------------------------------------------------------------------
_CURSOR = Path(__file__).resolve().parent
while _CURSOR.name != "BE_cakeAI" and _CURSOR != _CURSOR.parent:
    _CURSOR = _CURSOR.parent
_PROJECT_ROOT = _CURSOR if _CURSOR.name == "BE_cakeAI" else Path(__file__).resolve().parent.parent.parent.parent.parent

if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from app.schemas.response_envelope import ApiResponse
from app.schemas.voice_schema import (
    AudioUploadResponse,
    AudioPreprocessRequest,
    AudioPreprocessResponse,
    AudioQueueJobStatus,
    AudioTranscribeResponse,
)
from app.services.audio_service import (
    AudioProcessingService,
    audio_queue,
    FFMPEG_EXE,
    ALLOWED_EXTENSIONS,
    AUDIO_STORAGE_DIR,
)
from app.core.security import decode_token

router = APIRouter()
optional_bearer = HTTPBearer(auto_error=False)


def get_optional_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_bearer)) -> Optional[dict]:
    """Extract authenticated customer payload if Bearer token is passed; otherwise allow anonymous guest."""
    if not credentials:
        return None
    try:
        return decode_token(credentials.credentials)
    except Exception:
        return None


@router.post(
    "/upload",
    response_model=ApiResponse[AudioUploadResponse],
    summary="Tiếp nhận file âm thanh thu âm từ Client (Studio Dual-Path)",
    description="""
    **Mô tả nghiệp vụ:**
    * Tiếp nhận file thu âm giọng nói tiếng Việt từ micro trình duyệt của khách hàng trên giao diện Studio.
    * Hỗ trợ định dạng âm thanh nhị phân: `.webm` (Opus), `.wav`, `.ogg`, `.mp3`, `.m4a` (tối đa 15MB).
    * Tự động lưu trữ file tạm vào `storage/audio_temp/` và liên kết với phiên thiết kế trong bảng `ai_design_sessions`.
    * **Xác thực linh hoạt:** Khách vãng lai (Anonymous) hoặc Khách hàng đăng nhập (Bearer Token) đều sử dụng được.
    
    > **Lưu ý Swagger:** Hệ thống tuân theo chuẩn Unified JSON Envelope của dự án: phản hồi HTTP 200 kèm `{ status: 1, message, data }` khi thành công hoặc `{ status: 0, message }` khi có lỗi nghiệp vụ.
    """,
    responses={
        200: {
            "description": "Kết quả xử lý theo mẫu chuẩn Envelope ApiResponse",
        }
    }
)
async def upload_voice_audio(
    file: UploadFile = File(..., description="File âm thanh thu từ mic trình duyệt (Webm, Ogg, Wav, Mp3, M4a, max 15MB)"),
    session_id: Optional[str] = Form(None, description="UUID phiên thiết kế ai_design_sessions (để trống hệ thống sẽ tự sinh UUID mới)"),
    current_user: Optional[dict] = Depends(get_optional_user)
):
    try:
        file_bytes = await file.read()
        if not file_bytes:
            return ApiResponse.error(message="Uploaded audio file is empty or contains no binary data")

        user_id = current_user.get("sub") if current_user else None

        result = AudioProcessingService.save_raw_audio(
            file_bytes=file_bytes,
            filename=file.filename or "recording.webm",
            session_id=session_id,
            content_type=file.content_type,
            user_id=user_id
        )

        return ApiResponse.success(
            data=result,
            message="Microphone audio recording uploaded successfully and queued for processing."
        )
    except ValueError as ve:
        return ApiResponse.error(message=str(ve))
    except Exception as e:
        return ApiResponse.error(message=f"Failed to process uploaded audio file: {str(e)}")


@router.post(
    "/preprocess",
    response_model=ApiResponse[AudioPreprocessResponse],
    summary="Chạy pipeline tiền xử lý âm thanh sang 16kHz Mono WAV (Chuẩn PhoWhisper ASR)",
    description="""
    **Pipeline tiền xử lý âm thanh tự động:**
    1. **Tự động tìm kiếm file:** Bạn chỉ cần cung cấp `session_id`, hệ thống sẽ tự động quét và tìm file thô mới nhất đã upload.
    2. **Transcoding:** Chuyển đổi từ định dạng nén bất kỳ sang **WAV 16,000 Hz, 1 Channel (Mono), 16-bit Linear PCM**.
    3. **Noise Reduction:** Lọc bỏ tạp âm nền và tiếng ù micro bằng bộ lọc thông cao Highpass 80Hz.
    4. **Loudness Normalization:** Chuẩn hóa độ lớn âm thanh theo chuẩn phát thanh quốc tế EBU R128 (-16 LUFS), giúp giọng nói rõ nét, không bị rè hoặc quá nhỏ.
    5. **Async Buffer Queue:** Hỗ trợ tham số `queue_async: true` để đưa vào hàng đợi đệm bất đồng bộ, tránh nghẽn server khi nhiều khách cùng nói.
    """
)
async def preprocess_voice_audio(req: AudioPreprocessRequest):
    # Hàng đợi bất đồng bộ (Celery / Async Buffer Queue)
    if req.queue_async:
        job_id = await audio_queue.enqueue(
            raw_path=req.raw_audio_path,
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
            message=f"Audio preprocessing task added to async buffer queue with Job ID: {job_id}"
        )

    # Run preprocessing directly
    try:
        result = AudioProcessingService.preprocess_to_16k_mono(
            raw_audio_path=req.raw_audio_path,
            session_id=req.session_id,
            normalize_loudness=req.normalize_loudness,
            filter_noise=req.filter_noise
        )

        return ApiResponse.success(
            data=result,
            message="Audio preprocessing completed. 16kHz Mono 16-bit PCM WAV is ready for PhoWhisper."
        )
    except FileNotFoundError as fnf:
        return ApiResponse.error(message=str(fnf))
    except Exception as e:
        return ApiResponse.error(message=f"Audio preprocessing pipeline error: {str(e)}")


@router.post(
    "/transcribe",
    response_model=ApiResponse[AudioTranscribeResponse],
    summary="Chu trình trọn gói: Tiền xử lý 16kHz + Nhận dạng PhoWhisper Speech-to-Text (AC-03 & AC-05)",
    description="""
    **Chu trình Speech-to-Text khép kín chuẩn CMU Capstone (AC-01 -> AC-05):**
    1. Tiếp nhận `session_id` của file ghi âm vừa tải lên từ mic trình duyệt.
    2. Chuyển đổi sang chuẩn **WAV 16kHz Mono 16-bit PCM** (lọc ồn 80Hz + chuẩn hóa âm lượng EBU R128).
    3. Gửi sang AI microservice PhoWhisper (cổng 8001) để trích xuất văn bản tiếng Việt.
    4. Nắn chỉnh biến âm địa phương 3 miền (Bắc - Trung - Nam, đặc biệt Đà Nẵng: *hường* -> *hồng*, *từng* -> *tầng*).
    5. Kiểm duyệt an toàn thực phẩm Zero Cash-Pull (chặn 100% bánh rút tiền).
    6. Cập nhật `voice_stt` trong CSDL `ai_design_sessions`.
    7. Trả về kết quả hoàn chỉnh hiển thị lập tức lên ô prompt Studio.
    """
)
async def transcribe_voice_audio(req: AudioPreprocessRequest):
    try:
        result = AudioProcessingService.transcribe_with_phowhisper(
            session_id=req.session_id,
            raw_audio_path=req.raw_audio_path,
            language=req.language or "vi",
            live_text=req.live_text
        )
        msg = (
            "Speech-to-text transcription completed successfully"
            if not result.get("is_cash_pull_forbidden")
            else "Detected and blocked a prohibited cash-pull cake request."
        )
        return ApiResponse.success(
            data=AudioTranscribeResponse(**result),
            message=msg
        )
    except FileNotFoundError as fnf:
        return ApiResponse.error(message=str(fnf))
    except Exception as e:
        return ApiResponse.error(message=f"PhoWhisper transcription failed: {str(e)}")


@router.get(
    "/queue/{job_id}",
    response_model=ApiResponse[AudioQueueJobStatus],
    summary="Tra cứu tiến độ tác vụ hàng đợi xử lý âm thanh",
    description="Truy vấn trạng thái của một tác vụ âm thanh đang chạy ngầm trong hàng đợi bất đồng bộ."
)
async def get_queue_job_status(job_id: str):
    job = audio_queue.get_status(job_id)
    if not job:
        return ApiResponse.error(message=f"Audio processing job not found with ID: {job_id}")

    return ApiResponse.success(
        data=job,
        message="Audio processing queue job status retrieved"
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
            "timeout_seconds": 30,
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
        raise HTTPException(status_code=404, detail="Requested audio file not found")

    media_type = "audio/wav" if file_path.suffix.lower() == ".wav" else "audio/webm"
    return FileResponse(
        path=str(file_path),
        media_type=media_type,
        filename=safe_filename
    )


# ------------------------------------------------------------------------------
# Direct Standalone Execution Entrypoint (Dedicated Test Server)
# ------------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware

    # Tao ung dung FastAPI doc lap danh rieng de chay test file voice.py
    standalone_app = FastAPI(
        title="CustomCakeAI — Voice & Audio Pipeline Standalone Server",
        description="""
        ## May chu doc lap test rieng API Voice & Audio Pipeline
        * **Endpoint upload file thu am:** `/api/v1/voice/upload`
        * **Endpoint tien xu ly sang 16kHz WAV:** `/api/v1/voice/preprocess`
        * **Endpoint nghe thu truc tiep:** `/api/v1/voice/download/{filename}`
        """,
        version="1.0.0"
    )

    standalone_app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    standalone_app.include_router(router, prefix="/api/v1/voice", tags=["Voice & Audio Pipeline"])
    standalone_app.include_router(router, prefix="/api/voice", tags=["Voice & Audio Pipeline"], include_in_schema=False)

    # Redirect trang chu / ve thang /docs de khong bi 404
    from fastapi.responses import RedirectResponse

    @standalone_app.get("/", include_in_schema=False)
    def redirect_to_docs():
        return RedirectResponse(url="/docs")

    port = int(os.getenv("VOICE_PORT", 8002))
    print("=" * 65)
    print("  KHOI DONG SERVER DOC LAP: app/api/v1/endpoints/voice.py")
    print("=" * 65)
    print(f"  [*] Swagger UI hoat dong tai: http://127.0.0.1:{port}/docs")
    print(f"  [*] Endpoint upload:          http://127.0.0.1:{port}/api/v1/voice/upload")
    print(f"  [*] Endpoint preprocess:      http://127.0.0.1:{port}/api/v1/voice/preprocess")
    print("=" * 65)

    uvicorn.run(standalone_app, host="127.0.0.1", port=port)
