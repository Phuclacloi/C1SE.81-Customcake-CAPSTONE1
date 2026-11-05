from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid


class AudioUploadResponse(BaseModel):
    """Payload returned upon raw audio file ingestion (AC-01)."""
    session_id: str = Field(..., description="UUID của phiên thiết kế ai_design_sessions liên kết")
    file_id: str = Field(..., description="Mã định danh duy nhất của file âm thanh tải lên")
    original_filename: str = Field(..., description="Tên file gốc từ thiết bị client")
    file_size_bytes: int = Field(..., description="Dung lượng file tính bằng bytes")
    content_type: str = Field(..., description="MIME type của file âm thanh")
    raw_audio_path: str = Field(..., description="Đường dẫn lưu trữ file âm thanh gốc trên server")
    status: str = Field("UPLOADED", description="Trạng thái tiếp nhận file")

    model_config = {
        "json_schema_extra": {
            "example": {
                "session_id": "3c765e07-ae4b-4d39-9133-3a261b449ff0",
                "file_id": "dc6e17df-939e-46f1-afa4-5567db587b3a",
                "original_filename": "mic_recording.webm",
                "file_size_bytes": 176444,
                "content_type": "audio/webm",
                "raw_audio_path": "storage/audio_temp/raw_3c765e07_dc6e17df.webm",
                "status": "UPLOADED"
            }
        }
    }


class AudioPreprocessRequest(BaseModel):
    """Request contract to trigger transcoding and normalization pipeline (AC-02 & AC-03)."""
    session_id: str = Field(
        ..., 
        description="UUID phiên thiết kế bánh (ai_design_sessions)",
        example="3c765e07-ae4b-4d39-9133-3a261b449ff0"
    )
    raw_audio_path: Optional[str] = Field(
        None, 
        description="Đường dẫn file thô (nếu để trống hệ thống tự tìm theo session_id)",
        example="storage/audio_temp/raw_3c765e07_dc6e17df.webm"
    )
    normalize_loudness: bool = Field(
        True, 
        description="Chuẩn hóa âm lượng tự động theo tiêu chuẩn EBU R128 (-16 LUFS)",
        example=True
    )
    filter_noise: bool = Field(
        True, 
        description="Khử tạp âm tần số thấp dưới 80Hz (tiếng ù micro, tiếng thở)",
        example=True
    )
    queue_async: bool = Field(
        False, 
        description="Đưa vào hàng đợi bất đồng bộ (Celery / Async Buffer) nếu bật True",
        example=False
    )
    language: Optional[str] = Field(
        "vi",
        description="Ngôn ngữ giọng nói: Mặc định 'vi' (PhoWhisper), hỗ trợ mở rộng 'en', 'zh', 'ko', 'ja', 'th'",
        example="vi"
    )
    live_text: Optional[str] = Field(
        default=None,
        description="Chuỗi văn bản thu trực tiếp từ micro trình duyệt (Web Speech API) để chuẩn hóa phương ngữ"
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "session_id": "3c765e07-ae4b-4d39-9133-3a261b449ff0",
                "raw_audio_path": "storage/audio_temp/raw_3c765e07_dc6e17df.webm",
                "normalize_loudness": True,
                "filter_noise": True,
                "queue_async": False,
                "language": "vi"
            }
        }
    }


class AudioPreprocessResponse(BaseModel):
    """Standardized output from audio preprocessing pipeline for PhoWhisper ASR (AC-02)."""
    session_id: str = Field(..., description="UUID phiên thiết kế bánh")
    processed_audio_path: str = Field(..., description="Đường dẫn file chuẩn WAV 16kHz Mono trên server")
    sample_rate: int = Field(16000, description="Tần số lấy mẫu (bắt buộc đúng 16000 Hz cho PhoWhisper)")
    channels: int = Field(1, description="Số kênh âm thanh (1 kênh Mono)")
    format: str = Field("wav", description="Định dạng âm thanh đầu ra")
    bit_depth: int = Field(16, description="Độ sâu bit (16-bit Linear PCM)")
    duration_seconds: float = Field(..., description="Thời lượng giọng nói tính bằng giây")
    file_size_bytes: int = Field(..., description="Dung lượng file WAV sau tiền xử lý")
    status: str = Field("READY_FOR_ASR", description="Sẵn sàng gửi sang mô hình PhoWhisper ASR")

    model_config = {
        "json_schema_extra": {
            "example": {
                "session_id": "3c765e07-ae4b-4d39-9133-3a261b449ff0",
                "processed_audio_path": "storage/audio_temp/processed_3c765e07-ae4b-4d39-9133-3a261b449ff0.wav",
                "sample_rate": 16000,
                "channels": 1,
                "format": "wav",
                "bit_depth": 16,
                "duration_seconds": 2.45,
                "file_size_bytes": 78478,
                "status": "READY_FOR_ASR"
            }
        }
    }


class AudioQueueJobStatus(BaseModel):
    """Status inquiry model for asynchronous audio queue (AC-04)."""
    job_id: str = Field(..., description="Mã công việc trong hàng đợi", example="job_a1b2c3d4e5f6")
    session_id: str = Field(..., description="UUID phiên thiết kế bánh", example="3c765e07-ae4b-4d39-9133-3a261b449ff0")
    status: str = Field(..., description="Trạng thái: QUEUED | PROCESSING | COMPLETED | FAILED", example="COMPLETED")
    progress_pct: int = Field(100, description="Tiến độ thực thi 0-100%", example=100)
    error_message: Optional[str] = Field(None, description="Thông báo lỗi chi tiết nếu thất bại")
    result: Optional[AudioPreprocessResponse] = Field(None, description="Kết quả chi tiết sau khi xử lý thành công")


class AudioTranscribeResponse(BaseModel):
    """Full transcription response bridging 16kHz audio to PhoWhisper ASR with regional dialects & Zero Cash-Pull validation (AC-03 & AC-05)."""
    session_id: str = Field(..., description="UUID phiên thiết kế bánh", example="3c765e07-ae4b-4d39-9133-3a261b449ff0")
    voice_stt: str = Field(..., description="Văn bản tiếng Việt trích xuất và đã chuẩn hóa từ vựng bánh", example="Bánh kem sinh nhật công chúa màu hồng có nơ ruy băng và vương miện")
    raw_voice_stt: Optional[str] = Field(None, description="Chuỗi văn bản gỡ băng gốc trước khi chuẩn hóa biến âm địa phương")
    processed_audio_path: str = Field(..., description="Đường dẫn file WAV 16kHz Mono", example="storage/audio_temp/processed_3c765e07.wav")
    phowhisper_connected: bool = Field(False, description="Kết nối trực tiếp tới AI microservice port 8001")
    duration_seconds: float = Field(0.0, description="Thời lượng giọng nói tính bằng giây", example=3.2)
    status: str = Field("TRANSCRIBED", description="Trạng thái hoàn thành: TRANSCRIBED | FORBIDDEN | ERROR")
    detected_language: str = Field("vi", description="Mã ngôn ngữ nhận diện: vi | en | zh | ko | ja | th")
    regional_dialect: Optional[str] = Field(None, description="Chất giọng vùng miền: Miền Bắc, Miền Trung (Đà Nẵng / Quảng Nam), Miền Nam")
    is_cash_pull_forbidden: bool = Field(False, description="Cờ cảnh báo nếu vi phạm chính sách bánh rút tiền")
    guardrail_message: Optional[str] = Field(None, description="Thông báo từ chối chính thức của tiệm bánh nếu vi phạm an toàn thực phẩm")

    model_config = {
        "json_schema_extra": {
            "example": {
                "session_id": "3c765e07-ae4b-4d39-9133-3a261b449ff0",
                "voice_stt": "Bánh kem sinh nhật 2 tầng màu hồng pastel vị dâu tây với hoa bơ và nơ ruy băng",
                "raw_voice_stt": "Bánh kem sinh nhật hai từng màu hường pastel vị dâu tây với hoa bơ và nơ ruy băng",
                "processed_audio_path": "storage/audio_temp/processed_3c765e07.wav",
                "phowhisper_connected": True,
                "duration_seconds": 3.2,
                "status": "TRANSCRIBED",
                "detected_language": "vi",
                "regional_dialect": "Miền Trung (Đà Nẵng / Quảng Nam)",
                "is_cash_pull_forbidden": False,
                "guardrail_message": None
            }
        }
    }
