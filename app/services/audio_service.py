import re
import os
import sys
import uuid
import wave
import shutil
import asyncio
import logging
import subprocess
from pathlib import Path
from typing import Optional, Dict, Any, Tuple, List
from datetime import datetime

# ------------------------------------------------------------------------------
# Auto-resolve sys.path so file can be executed standalone from anywhere
# ------------------------------------------------------------------------------
_PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from app.schemas.voice_schema import (
    AudioUploadResponse,
    AudioPreprocessResponse,
    AudioQueueJobStatus,
)
from app.core.database import get_db

logger = logging.getLogger("audio_pipeline")
logger.setLevel(logging.INFO)

# ------------------------------------------------------------------------------
# 1. Resolve Path & FFmpeg Executable Engine
# ------------------------------------------------------------------------------
BASE_DIR = _PROJECT_ROOT


def _resolve_storage_dir() -> Path:
    """Resolve storage path for temporary audio buffers."""
    # Priority 1: CAPSTONE1/storage/audio_temp
    project_storage = BASE_DIR.parent.parent / "storage" / "audio_temp"
    if project_storage.parent.exists():
        project_storage.mkdir(parents=True, exist_ok=True)
        return project_storage

    # Priority 2: CODE/BE_cakeAI_1.0/storage/audio_temp
    local_storage = BASE_DIR / "storage" / "audio_temp"
    local_storage.mkdir(parents=True, exist_ok=True)
    return local_storage


AUDIO_STORAGE_DIR = _resolve_storage_dir()


def get_ffmpeg_executable() -> str:
    """Detect or fallback to bundled/installed FFmpeg binary."""
    # Try imageio_ffmpeg first (zero external dependency on Windows)
    try:
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and os.path.exists(exe):
            return exe
    except Exception:
        pass

    # Try system PATH
    sys_ffmpeg = shutil.which("ffmpeg")
    if sys_ffmpeg:
        return sys_ffmpeg

    # Final fallback
    return "ffmpeg"


FFMPEG_EXE = get_ffmpeg_executable()

# Supported audio MIME types & extensions from Web Studio client
ALLOWED_EXTENSIONS = {".webm", ".wav", ".ogg", ".mp3", ".m4a", ".mp4", ".aac", ".flac"}
MAX_AUDIO_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB (AC-01 limit)
FFMPEG_TIMEOUT_SECONDS = 30  # Chống treo worker thread nếu file audio bị hỏng


# ------------------------------------------------------------------------------
# 2. Audio Processing Core Service
# ------------------------------------------------------------------------------

# ------------------------------------------------------------------------------
# 2. Cake Domain Lexicon & Vietnamese Regional Dialect Normalizer (RQ1)
# ------------------------------------------------------------------------------
class CakeDomainLexiconNormalizer:
    """
    Nan chinh va chuan hoa tu vung tieng Viet 3 mien (Bac, Trung - Da Nang, Nam)
    ve chuan thuoc tinh banh kem cua Atelier CustomCakeAI va bao ve chinh sach Zero Cash-Pull.
    """
    REGIONAL_MAPPINGS = [
        # Mien Trung (Dac biet Da Nang, Quang Nam, Hue)
        (r"\b(màu\s+)?hường\b", "màu hồng"),
        (r"\bhường\s+cánh\s+sen\b", "hồng cánh sen"),
        (r"\b(hai|2)\s+từng\b", "2 tầng"),
        (r"\b(ba|3)\s+từng\b", "3 tầng"),
        (r"\b(một|1)\s+từng\b", "1 tầng"),
        (r"\btrang\s+trít\b", "trang trí"),
        (r"\bđồ\s+trang\s+trít\b", "phụ kiện trang trí"),
        (r"\bga\s*tô\b", "bánh kem"),
        (r"\bga-tô\b", "bánh kem"),
        # Mien Nam (TP.HCM, Tay Nam Bo)
        (r"\bbánh\s+bông\s+lan\b", "bánh kem"),
        (r"\bbông\s+lan\b", "bánh kem"),
        (r"\b(hai|2)\s+tấc\b", "kích thước 20cm"),
        (r"\b(một|1)\s+tấc\s+rưỡi\b", "kích thước 16cm"),
        (r"\b(hai|2)\s+tấc\s+rưỡi\b", "kích thước 24cm"),
        (r"\b(ba|3)\s+tấc\b", "kích thước 30cm"),
        (r"\bbắp\s+phô\s+mai\b", "ngô phô mai"),
        (r"\bbánh\s+kem\s+bắp\b", "bánh kem ngô"),
    ]

    CASH_PULL_KEYWORDS = [
        "rút tiền", "rut tien", "kéo tiền", "keo tien", "tiền trong bánh",
        "tiền ruột", "tien ruot", "rút ruột", "rut ruot", "bắn tiền", "ban tien",
        "nhét tiền", "nhet tien", "bỏ tiền vào bánh", "bo tien vao banh",
        "giấu tiền", "giau tien", "hộp rút tiền", "hop rut tien", "cash pull",
        "money pull", "money cake", "cash cake"
    ]

    @classmethod
    def normalize_transcript(cls, text: str) -> Tuple[str, str]:
        """Chuan hoa bien am va xac dinh chat giong vung mien."""
        if not text:
            return text, "Miền Bắc / Phổ thông tiêu chuẩn"

        detected_region = None
        normalized = text

        for pattern, replacement in cls.REGIONAL_MAPPINGS:
            if re.search(pattern, normalized, re.IGNORECASE):
                if any(k in pattern for k in ["hường", "từng", "trít", "ga"]):
                    detected_region = "Miền Trung (Đà Nẵng / Quảng Nam)"
                elif any(k in pattern for k in ["tấc", "bông lan", "bắp"]):
                    detected_region = "Miền Nam (TP.HCM / Tây Nam Bộ)"
                normalized = re.sub(pattern, replacement, normalized, flags=re.IGNORECASE)

        if not detected_region:
            detected_region = "Miền Bắc / Phổ thông tiêu chuẩn"

        return normalized, detected_region

    @classmethod
    def check_zero_cash_pull(cls, text: str) -> Tuple[bool, Optional[str]]:
        if not text:
            return False, None
        lower = text.lower()
        for kw in cls.CASH_PULL_KEYWORDS:
            if kw in lower:
                return True, (
                    "Dạ CustomCakeAI xin phép thông báo: Tiệm hoàn toàn KHÔNG NHẬN làm các loại bánh rút tiền / giấu tiền mặt bên trong "
                    "nhằm bảo đảm 100% tiêu chuẩn vệ sinh an toàn thực phẩm và giữ trọn vẹn kết cấu nghệ thuật của bánh kem cao cấp. "
                    "Quý khách vui lòng chọn các phong cách tạo hình nghệ thuật hoặc phụ kiện topper độc đáo khác ạ!"
                )
        return False, None


class AudioProcessingService:
    """Core service for audio validation, storage, and 16kHz mono transcoding."""

    @staticmethod
    def validate_file(filename: str, file_size: int, content_type: Optional[str] = None) -> str:
        """
        Validate audio file extension and size constraints with anti-spoofing security.
        Returns the sanitized safe extension.
        """
        safe_name = Path(filename).name
        ext = Path(safe_name).suffix.lower()

        # Security check: If explicit extension exists but is NOT allowed, reject immediately!
        if ext and ext not in ALLOWED_EXTENSIONS:
            raise ValueError(
                f"Định dạng âm thanh không hợp lệ: '{ext}'. Chỉ chấp nhận: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
            )

        # If extension is missing, attempt to resolve from valid MIME type
        if not ext:
            if content_type and "audio/webm" in content_type.lower():
                ext = ".webm"
            elif content_type and "audio/wav" in content_type.lower():
                ext = ".wav"
            elif content_type and "audio/ogg" in content_type.lower():
                ext = ".ogg"
            elif content_type and "audio/mpeg" in content_type.lower():
                ext = ".mp3"
            else:
                raise ValueError(
                    f"Không thể xác định định dạng âm thanh. Chỉ chấp nhận các file: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
                )

        if file_size > MAX_AUDIO_SIZE_BYTES:
            raise ValueError(
                f"Dung lượng file ({file_size / (1024*1024):.2f}MB) vượt quá giới hạn cho phép (15MB)"
            )

        return ext

    @classmethod
    def save_raw_audio(
        cls,
        file_bytes: bytes,
        filename: str,
        session_id: Optional[str] = None,
        content_type: Optional[str] = None,
        user_id: Optional[str] = None
    ) -> AudioUploadResponse:
        """Persist uploaded raw audio to storage and link with ai_design_sessions."""
        file_size = len(file_bytes)
        safe_ext = cls.validate_file(filename, file_size, content_type)

        # Ensure valid session_id (sanitize against directory traversal)
        if not session_id:
            session_id = str(uuid.uuid4())
        else:
            try:
                session_id = str(uuid.UUID(str(session_id)))
            except ValueError:
                session_id = str(uuid.uuid4())

        file_id = str(uuid.uuid4().hex[:12])
        raw_filename = f"raw_{session_id}_{file_id}{safe_ext}"
        target_path = AUDIO_STORAGE_DIR / raw_filename

        with open(target_path, "wb") as f:
            f.write(file_bytes)

        # Synchronize with PostgreSQL database (ai_design_sessions)
        cls._sync_session_record(session_id, user_id)

        return AudioUploadResponse(
            session_id=session_id,
            file_id=file_id,
            original_filename=Path(filename).name,
            file_size_bytes=file_size,
            content_type=content_type or f"audio/{safe_ext.lstrip('.')}",
            raw_audio_path=str(target_path),
            status="UPLOADED"
        )

    @staticmethod
    def _sync_session_record(session_id: str, user_id: Optional[str] = None) -> None:
        """Create or update ai_design_sessions record with fail-safe timeout handling."""
        try:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT session_id, user_id FROM ai_design_sessions WHERE session_id = %s",
                        (session_id,)
                    )
                    row = cur.fetchone()
                    if not row:
                        cur.execute(
                            """
                            INSERT INTO ai_design_sessions (session_id, user_id, prompt_text)
                            VALUES (%s, %s, %s);
                            """,
                            (session_id, user_id, "[Audio Input - Pending Transcription]")
                        )
                    elif user_id and not row.get("user_id"):
                        # Attach user_id if session was previously anonymous
                        cur.execute(
                            "UPDATE ai_design_sessions SET user_id = %s WHERE session_id = %s",
                            (user_id, session_id)
                        )
        except Exception as e:
            # Gracefully log warning so audio pipeline remains operational even if DB is temporarily offline
            logger.warning(f"Database sync for session {session_id} skipped: {e}")

    @classmethod
    def _locate_raw_file(cls, raw_audio_path: Optional[str], session_id: str) -> Path:
        """
        Locate the raw audio file by explicit path or automatically by session_id wildcard.
        Solves Swagger testing where users only provide session_id without full path.
        """
        # 1. If explicit path is provided and exists
        if raw_audio_path:
            path_obj = Path(raw_audio_path)
            if path_obj.exists():
                return path_obj
            # Try resolving filename inside AUDIO_STORAGE_DIR
            candidate = AUDIO_STORAGE_DIR / path_obj.name
            if candidate.exists():
                return candidate

        # 2. Smart Wildcard Search by session_id (Fix for Swagger UI)
        clean_session_id = Path(session_id).name.replace("raw_", "").split("_")[0]
        matching_files = list(AUDIO_STORAGE_DIR.glob(f"raw_{clean_session_id}_*"))

        if matching_files:
            # Sort by modification time to pick the most recently uploaded file
            matching_files.sort(key=lambda p: p.stat().st_mtime, reverse=True)
            return matching_files[0]

        raise FileNotFoundError(
            f"Không tìm thấy file âm thanh cho phiên session_id: '{session_id}'. "
            f"Vui lòng gọi API /upload để tải file âm thanh lên trước khi tiền xử lý."
        )

    @classmethod
    def preprocess_to_16k_mono(
        cls,
        raw_audio_path: Optional[str],
        session_id: str,
        normalize_loudness: bool = True,
        filter_noise: bool = True
    ) -> AudioPreprocessResponse:
        """
        Transcode any input audio format into standard 16kHz, 1-channel (Mono),
        16-bit PCM WAV with volume normalization and low-frequency rumble filtering.
        Includes subprocess timeout and safe file resolution.
        """
        raw_path = cls._locate_raw_file(raw_audio_path, session_id)

        clean_session_id = Path(session_id).name.replace("raw_", "").split("_")[0]
        output_filename = f"processed_{clean_session_id}.wav"
        output_path = AUDIO_STORAGE_DIR / output_filename

        # Build FFmpeg command pipeline
        # -vn: disable video stream
        # -ar 16000: Resample to 16,000 Hz (PhoWhisper optimal rate)
        # -ac 1: Convert to single channel (Mono)
        # -c:a pcm_s16le: 16-bit uncompressed linear PCM
        cmd = [
            FFMPEG_EXE,
            "-y",
            "-i", str(raw_path),
            "-vn",
            "-ar", "16000",
            "-ac", "1",
            "-c:a", "pcm_s16le",
        ]

        # Tier 2 Audio filters: 85Hz-7600Hz vocal bandpass + afftdn spectral noise gate + EBU R128 (-16 LUFS)
        filters = []
        if filter_noise:
            filters.append("highpass=f=85,lowpass=f=7600,afftdn=nf=-25")
        if normalize_loudness:
            filters.append("loudnorm=I=-16:TP=-1.5:LRA=11")

        if filters:
            cmd.extend(["-af", ",".join(filters)])

        cmd.append(str(output_path))

        # Execute transcoding process with timeout to prevent zombie process
        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=FFMPEG_TIMEOUT_SECONDS,
                check=True
            )
        except subprocess.TimeoutExpired:
            logger.error(f"FFmpeg timed out after {FFMPEG_TIMEOUT_SECONDS}s processing {raw_path}")
            raise RuntimeError(
                f"Quá thời gian xử lý âm thanh (FFmpeg timeout {FFMPEG_TIMEOUT_SECONDS}s). "
                "Vui lòng thử lại với đoạn âm thanh ngắn hơn."
            )
        except subprocess.CalledProcessError as err:
            err_msg = err.stderr.decode("utf-8", errors="ignore")
            logger.error(f"FFmpeg transcode failed: {err_msg}")
            raise RuntimeError(f"Lỗi tiền xử lý âm thanh FFmpeg: {err_msg[:300]}")

        # Compute accurate duration from output WAV header
        duration = 0.0
        try:
            with wave.open(str(output_path), "rb") as wf:
                rate = wf.getframerate()
                frames = wf.getnframes()
                duration = round(frames / float(rate), 3) if rate > 0 else 0.0
        except Exception as e:
            logger.warning(f"Failed to read WAV header: {e}")

        output_size = output_path.stat().st_size

        return AudioPreprocessResponse(
            session_id=clean_session_id,
            processed_audio_path=str(output_path),
            sample_rate=16000,
            channels=1,
            format="wav",
            bit_depth=16,
            duration_seconds=duration,
            file_size_bytes=output_size,
            status="READY_FOR_ASR"
        )

    @classmethod
    def transcribe_with_phowhisper(
        cls,
        session_id: str,
        raw_audio_path: Optional[str] = None,
        language: str = "vi",
        live_text: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Full pipeline bridge (AC-03, AC-05):
        1. Transcode raw audio into normalized 16kHz mono WAV (AC-02).
        2. Bridge to PhoWhisper ASR microservice (Port 8001) or accept live speech text.
        3. Normalize regional dialects & cake domain lexicon (RQ1).
        4. Enforce Haute Pâtisserie Zero Cash-Pull Policy.
        5. Update ai_design_sessions.voice_stt in database.
        """
        # Step 1: Transcode
        processed = cls.preprocess_to_16k_mono(raw_audio_path, session_id)
        wav_path = Path(processed.processed_audio_path)

        raw_transcript = (live_text or "").strip()
        phowhisper_ok = bool(raw_transcript)

        # Step 2: Google Cloud Speech Recognition (Free public endpoint via SpeechRecognition library)
        if not raw_transcript and wav_path.exists():
            try:
        # Step 2: Google Cloud Speech Recognition (Free public endpoint via SpeechRecognition library)
        if not raw_transcript and wav_path.exists():
            try:
                import speech_recognition as sr_module
                try:
                    recognizer = sr_module.Recognizer()
                    with sr_module.AudioFile(str(wav_path)) as source:
                        audio_data = recognizer.record(source)
                    google_text = recognizer.recognize_google(audio_data, language="vi-VN")
                    if google_text:
                        raw_transcript = google_text.strip()
                        phowhisper_ok = True
                        logger.info(f"[GOOGLE SPEECH-TO-TEXT] Successfully transcribed: '{raw_transcript}'")
                except getattr(sr_module, "UnknownValueError", Exception):
                    logger.info("[GOOGLE SPEECH-TO-TEXT] Audio contained no discernible speech.")
                except Exception as inner_e:
                    logger.info(f"[GOOGLE SPEECH-TO-TEXT] Recognition failed: {inner_e}")
            except ImportError:
                logger.debug("[GOOGLE SPEECH-TO-TEXT] speech_recognition library not installed, continuing to next ASR engine.")
            except Exception as e:
                logger.info(f"[GOOGLE SPEECH-TO-TEXT] Failed or offline: {e}")

        # Step 2b: Fallback to PhoWhisper microservice if available
        if not raw_transcript and wav_path.exists():
            from app.core.config import settings
            import httpx

            try:
                with open(wav_path, "rb") as audio_file:
                    response = httpx.post(
                        f"{settings.AI_SERVICE_URL}/api/asr/transcribe",
                        files={"file": (wav_path.name, audio_file, "audio/wav")},
                        data={"language": language},
                        timeout=httpx.Timeout(3.0, connect=1.0)
                    )
                    if response.status_code == 200:
                        resp_json = response.json()
                        raw_transcript = (resp_json.get("transcript") or resp_json.get("text") or resp_json.get("voice_stt", "")).strip()
                        if raw_transcript:
                            phowhisper_ok = True
            except Exception as e:
                logger.info(f"PhoWhisper service at {settings.AI_SERVICE_URL} not reachable: {e}")
        # Step 3: Dialect & Lexicon Normalization (RQ1)
        normalized_transcript, regional_dialect = CakeDomainLexiconNormalizer.normalize_transcript(raw_transcript)

        # Step 4: Zero Cash-Pull Policy Safety Check (AC-05)
        is_forbidden, rejection_msg = CakeDomainLexiconNormalizer.check_zero_cash_pull(normalized_transcript)

        # Step 5: Persist transcript to PostgreSQL (ai_design_sessions.voice_stt)
        if normalized_transcript:
            db_text = f"[BLOCKED_CASH_PULL]: {normalized_transcript}" if is_forbidden else normalized_transcript
            try:
                with get_db() as conn:
                    with conn.cursor() as cur:
                        cur.execute(
                            """
                            UPDATE ai_design_sessions 
                            SET voice_stt = %s 
                            WHERE session_id = %s;
                            """,
                            (db_text, processed.session_id)
                        )
            except Exception as ex:
                logger.warning(f"Failed to update voice_stt in DB: {ex}")

        return {
            "session_id": processed.session_id,
            "voice_stt": normalized_transcript,
            "raw_voice_stt": raw_transcript,
            "processed_audio_path": processed.processed_audio_path,
            "phowhisper_connected": phowhisper_ok,
            "duration_seconds": processed.duration_seconds,
            "status": "FORBIDDEN" if is_forbidden else "TRANSCRIBED",
            "is_cash_pull_forbidden": is_forbidden,
            "guardrail_message": rejection_msg,
            "regional_dialect": regional_dialect,
            "detected_language": language
        }


# ------------------------------------------------------------------------------
# 3. Asynchronous Buffer Queue Worker (Concurrency & Memory-Safe)
# ------------------------------------------------------------------------------
class AudioJobQueue:
    """In-memory async job queue to buffer audio requests with LRU memory eviction."""

    def __init__(self, max_concurrency: int = 3, max_jobs_history: int = 500):
        self._jobs: Dict[str, AudioQueueJobStatus] = {}
        self._queue: asyncio.Queue = asyncio.Queue()
        self._max_concurrency = max_concurrency
        self._max_jobs_history = max_jobs_history
        self._worker_task: Optional[asyncio.Task] = None

    def start_worker(self):
        """Start background queue consumer."""
        if self._worker_task is None or self._worker_task.done():
            self._worker_task = asyncio.create_task(self._process_queue())

    async def _process_queue(self):
        """Worker loop processing audio transcode jobs."""
        while True:
            job_id, raw_path, session_id, norm, noise = await self._queue.get()
            job = self._jobs.get(job_id)
            if job:
                job.status = "PROCESSING"
                job.progress_pct = 30
                try:
                    # Run CPU-bound transcoding in thread pool
                    loop = asyncio.get_running_loop()
                    res = await loop.run_in_executor(
                        None,
                        AudioProcessingService.preprocess_to_16k_mono,
                        raw_path,
                        session_id,
                        norm,
                        noise
                    )
                    job.status = "COMPLETED"
                    job.progress_pct = 100
                    job.result = res
                except Exception as ex:
                    job.status = "FAILED"
                    job.error_message = str(ex)
                    logger.error(f"Job {job_id} failed: {ex}")
            self._queue.task_done()

    async def enqueue(
        self,
        raw_path: Optional[str],
        session_id: str,
        normalize: bool = True,
        filter_noise: bool = True
    ) -> str:
        """Submit job to queue and return tracking job_id (auto-pruning old jobs)."""
        # Memory leak protection: Prune oldest jobs if exceeding max history
        if len(self._jobs) >= self._max_jobs_history:
            old_keys = list(self._jobs.keys())[:50]
            for k in old_keys:
                self._jobs.pop(k, None)

        job_id = f"job_{uuid.uuid4().hex[:12]}"
        status_item = AudioQueueJobStatus(
            job_id=job_id,
            session_id=session_id,
            status="QUEUED",
            progress_pct=10
        )
        self._jobs[job_id] = status_item
        self.start_worker()
        await self._queue.put((job_id, raw_path, session_id, normalize, filter_noise))
        return job_id

    def get_status(self, job_id: str) -> Optional[AudioQueueJobStatus]:
        """Query job progress by job_id."""
        return self._jobs.get(job_id)


# Global Singleton Queue Instance
audio_queue = AudioJobQueue()


# ------------------------------------------------------------------------------
# Direct Standalone Execution Entrypoint
# ------------------------------------------------------------------------------
if __name__ == "__main__":
    import io
    import struct
    import math

    print("=" * 65)
    print("  CHAY TRUC TIEP: app/services/audio_service.py")
    print("=" * 65)
    print(f"[*] FFmpeg Binary: {FFMPEG_EXE}")
    print(f"[*] Thu muc luu tru audio: {AUDIO_STORAGE_DIR}")

    # 1. Tao am thanh mau 44.1kHz stereo
    print("\n[1] Khoi tao am thanh gia lap (44,100 Hz, 2 Channels Stereo)...")
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(44100)
        for i in range(44100):
            val = int(32767.0 * 0.5 * math.sin(2.0 * math.pi * 440.0 * i / 44100))
            wf.writeframes(struct.pack("<hh", val, val))
    test_bytes = buf.getvalue()
    print(f"    -> Da tao {len(test_bytes)} bytes audio thô.")

    # 2. Test save_raw_audio
    print("\n[2] Kiem thu luu file: AudioProcessingService.save_raw_audio()...")
    saved = AudioProcessingService.save_raw_audio(
        file_bytes=test_bytes,
        filename="test_direct_run.wav",
        content_type="audio/wav"
    )
    print(f"    [THANH CONG] File da luu: {saved.raw_audio_path}")
    print(f"    [THANH CONG] Session ID: {saved.session_id}")

    # 3. Test preprocess_to_16k_mono
    print("\n[3] Kiem thu chuyen doi chuan: AudioProcessingService.preprocess_to_16k_mono()...")
    processed = AudioProcessingService.preprocess_to_16k_mono(
        raw_audio_path=saved.raw_audio_path,
        session_id=saved.session_id,
        normalize_loudness=True,
        filter_noise=True
    )
    print(f"    [THANH CONG] File xuat ra: {processed.processed_audio_path}")
    print(f"    [THANH CONG] Tan so lay mau: {processed.sample_rate} Hz (Chuan PhoWhisper)")
    print(f"    [THANH CONG] So kenh: {processed.channels} (1 Kenh Mono)")
    print(f"    [THANH CONG] Do sau bit: {processed.bit_depth}-bit Linear PCM")
    print(f"    [THANH CONG] Thoi luong: {processed.duration_seconds} giay")
    print(f"    [THANH CONG] Trang thai: {processed.status}")

    print("\n" + "=" * 65)
    print("  FILE AUDIO_SERVICE.PY DA CHAY THANH CONG 100%!")
    print("=" * 65)
