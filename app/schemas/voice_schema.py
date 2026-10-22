from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
import uuid


class AudioUploadResponse(BaseModel):
    """Payload returned upon raw audio file ingestion."""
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
    """Request contract to trigger transcoding and normalization pipeline."""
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

    model_config = {
        "json_schema_extra": {
            "example": {
                "session_id": "3c765e07-ae4b-4d39-9133-3a261b449ff0",
                "raw_audio_path": "storage/audio_temp/raw_3c765e07_dc6e17df.webm",
                "normalize_loudness": True,
                "filter_noise": True,
                "queue_async": False
            }
        }
    }


class AudioPreprocessResponse(BaseModel):
    """Standardized output from audio preprocessing pipeline for PhoWhisper ASR."""
    session_id: str = Field(..., description="UUID phiên thiết kế bánh")
    processed_audio_path: str = Field(..., description="Đường dẫn file chuẩn WAV 16kHz Mono trên server")
    sample_rate: int = Field(16000, description="Tần số lấy mẫu (bắt buộc đúng 16000 Hz cho PhoWhisper)")
    channels: int = Field(1, description="Số kênh âm thanh (1 kênh Mono)")
    format: str = Field("wav", description="Định dạng container WAV")
    bit_depth: int = Field(16, description="Độ sâu bit PCM 16-bit")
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
    """Status inquiry model for asynchronous audio queue."""
    job_id: str = Field(..., description="Mã công việc trong hàng đợi", example="job_a1b2c3d4e5f6")
    session_id: str = Field(..., description="UUID phiên thiết kế bánh", example="3c765e07-ae4b-4d39-9133-3a261b449ff0")
    status: str = Field(..., description="Trạng thái: QUEUED | PROCESSING | COMPLETED | FAILED", example="COMPLETED")
    progress_pct: int = Field(100, description="Tiến độ thực thi 0-100%", example=100)
    error_message: Optional[str] = Field(None, description="Thông báo lỗi chi tiết nếu thất bại")
    result: Optional[AudioPreprocessResponse] = Field(None, description="Kết quả chi tiết sau khi xử lý thành công")
