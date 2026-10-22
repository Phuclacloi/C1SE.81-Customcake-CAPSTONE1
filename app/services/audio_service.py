import os
import sys
import uuid
import wave
import shutil
import asyncio
import logging
import subprocess
from pathlib import Path
from typing import Optional, Dict, Any, Tuple
from datetime import datetime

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
BASE_DIR = Path(__file__).resolve().parent.parent.parent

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
MAX_AUDIO_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB


# ------------------------------------------------------------------------------
# 2. Audio Processing Core Service
# ------------------------------------------------------------------------------
class AudioProcessingService:
    """Core service for audio validation, storage, and 16kHz mono transcoding."""

    @staticmethod
    def validate_file(filename: str, file_size: int, content_type: Optional[str] = None) -> None:
        """Validate audio file extension and size constraints."""
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            # Check content-type if extension is missing/generic
            if not (content_type and any(t in content_type.lower() for t in ["audio", "video/webm"])):
                raise ValueError(
                    f"Định dạng âm thanh không hợp lệ: '{ext}'. Chấp nhận: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
                )

        if file_size > MAX_AUDIO_SIZE_BYTES:
            raise ValueError(
                f"Dung lượng file ({file_size / (1024*1024):.2f}MB) vượt quá giới hạn cho phép (15MB)"
            )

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
        cls.validate_file(filename, file_size, content_type)

        # Ensure valid session_id
        if not session_id:
            session_id = str(uuid.uuid4())
        else:
            try:
                uuid.UUID(str(session_id))
            except ValueError:
                session_id = str(uuid.uuid4())

        file_id = str(uuid.uuid4())
        ext = Path(filename).suffix.lower() or ".webm"
        raw_filename = f"raw_{session_id}_{file_id}{ext}"
        target_path = AUDIO_STORAGE_DIR / raw_filename

        with open(target_path, "wb") as f:
            f.write(file_bytes)

        # Synchronize with PostgreSQL database (ai_design_sessions)
        cls._sync_session_record(session_id, user_id)

        return AudioUploadResponse(
            session_id=session_id,
            file_id=file_id,
            original_filename=filename,
            file_size_bytes=file_size,
            content_type=content_type or "audio/webm",
            raw_audio_path=str(target_path),
            status="UPLOADED"
        )

    @staticmethod
    def _sync_session_record(session_id: str, user_id: Optional[str] = None) -> None:
        """Create or update ai_design_sessions record with safe fallback."""
        try:
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT session_id FROM ai_design_sessions WHERE session_id = %s",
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
        except Exception as e:
            # Gracefully log warning so file operations continue even if DB is temporarily offline
            logger.warning(f"Database sync for session {session_id} skipped: {e}")

    @classmethod
    def preprocess_to_16k_mono(
        cls,
        raw_audio_path: str,
        session_id: str,
        normalize_loudness: bool = True,
        filter_noise: bool = True
    ) -> AudioPreprocessResponse:
        """
        Transcode any input audio format into standard 16kHz, 1-channel (Mono),
        16-bit PCM WAV with volume normalization and low-frequency rumble filtering.
        """
        raw_path = Path(raw_audio_path)
        if not raw_path.exists():
            # Attempt to resolve relative to storage dir
            candidate = AUDIO_STORAGE_DIR / raw_path.name
            if candidate.exists():
                raw_path = candidate
            else:
                raise FileNotFoundError(f"Không tìm thấy file âm thanh nguồn tại: {raw_audio_path}")

        output_filename = f"processed_{session_id}.wav"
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

        # Audio filters: 80Hz highpass + EBU R128 loudness normalization
        filters = []
        if filter_noise:
            filters.append("highpass=f=80")
        if normalize_loudness:
            filters.append("loudnorm=I=-16:TP=-1.5:LRA=11")

        if filters:
            cmd.extend(["-af", ",".join(filters)])

        cmd.append(str(output_path))

        # Execute transcoding process
        try:
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                check=True
            )
        except subprocess.CalledProcessError as err:
            err_msg = err.stderr.decode("utf-8", errors="ignore")
            logger.error(f"FFmpeg transcode failed: {err_msg}")
            raise RuntimeError(f"Lỗi tiền xử lý âm thanh FFmpeg: {err_msg[:300]}")

        # Compute accurate duration from output WAV header
        duration = 0.0
        try:
            with wave.open(str(output_path), "rb") as wf:
                channels = wf.getnchannels()
                rate = wf.getframerate()
                frames = wf.getnframes()
                duration = round(frames / float(rate), 3) if rate > 0 else 0.0
        except Exception as e:
            logger.warning(f"Failed to read WAV header: {e}")

        output_size = output_path.stat().st_size

        return AudioPreprocessResponse(
            session_id=session_id,
            processed_audio_path=str(output_path),
            sample_rate=16000,
            channels=1,
            format="wav",
            bit_depth=16,
            duration_seconds=duration,
            file_size_bytes=output_size,
            status="READY_FOR_ASR"
        )


# ------------------------------------------------------------------------------
# 3. Asynchronous Buffer Queue Worker (Concurrency Protection)
# ------------------------------------------------------------------------------
class AudioJobQueue:
    """In-memory async job queue to buffer audio requests and avoid server thrashing."""

    def __init__(self, max_concurrency: int = 3):
        self._jobs: Dict[str, AudioQueueJobStatus] = {}
        self._queue: asyncio.Queue = asyncio.Queue()
        self._max_concurrency = max_concurrency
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
        raw_path: str,
        session_id: str,
        normalize: bool = True,
        filter_noise: bool = True
    ) -> str:
        """Submit job to queue and return tracking job_id."""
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
