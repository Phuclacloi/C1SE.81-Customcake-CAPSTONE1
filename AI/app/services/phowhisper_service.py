"""
CustomCakeAI (C1SE.81) — Real PhoWhisper Vietnamese ASR Service
===============================================================
Runs VinAI PhoWhisper-tiny (CTranslate2 INT8 via faster-whisper) on CPU
inside the dedicated AI Microservice (:8001).

Model weights are pre-baked in /app/models/phowhisper-tiny-ct2 during
Docker image build (fallback: HuggingFace mad1999/pho-whisper-tiny-ct2,
CTranslate2 export of vinai/PhoWhisper-tiny) so transcription works 100%
offline with low RAM (~180 MB) and fast CPU latency (~1-2s).
"""

import logging
import os
import tempfile
import threading
import time
from pathlib import Path
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

DEFAULT_LOCAL_MODEL_DIR = "/app/models/phowhisper-tiny-ct2"
DEFAULT_HF_REPO_ID = "mad1999/pho-whisper-tiny-ct2"
CANONICAL_MODEL_NAME = "vinai/PhoWhisper-tiny"


class PhoWhisperASRService:
    """Thread-safe, lazy-loaded PhoWhisper CTranslate2 INT8 speech-to-text service."""

    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()
        self._model_source = self._resolve_model_source()
        self._compute_type = os.getenv("PHOWHISPER_COMPUTE_TYPE", "int8")
        self._cpu_threads = int(os.getenv("PHOWHISPER_CPU_THREADS", "2"))

    @staticmethod
    def _resolve_model_source() -> str:
        env_override = (os.getenv("PHOWHISPER_MODEL_PATH") or "").strip()
        if env_override:
            return env_override
        local_path = Path(DEFAULT_LOCAL_MODEL_DIR)
        if local_path.exists() and (local_path / "model.bin").exists():
            return str(local_path)
        return os.getenv("PHOWHISPER_HF_REPO", DEFAULT_HF_REPO_ID)

    def _get_model(self):
        if self._model is not None:
            return self._model
        with self._lock:
            if self._model is not None:
                return self._model
            from faster_whisper import WhisperModel

            source = self._resolve_model_source()
            self._model_source = source
            t0 = time.perf_counter()
            logger.info(
                "Loading PhoWhisper CTranslate2 model from '%s' (compute_type=%s, cpu_threads=%d)...",
                source,
                self._compute_type,
                self._cpu_threads,
            )
            self._model = WhisperModel(
                source,
                device="cpu",
                compute_type=self._compute_type,
                cpu_threads=self._cpu_threads,
            )
            logger.info("PhoWhisper model ready in %.2fs", time.perf_counter() - t0)
            return self._model

    def get_status(self) -> Dict[str, Any]:
        source = self._resolve_model_source()
        return {
            "engine": "PhoWhisper (CTranslate2 INT8)",
            "model_id": CANONICAL_MODEL_NAME,
            "model_source": source,
            "weights_baked_locally": Path(DEFAULT_LOCAL_MODEL_DIR, "model.bin").exists(),
            "loaded_in_memory": self._model is not None,
            "compute_type": self._compute_type,
        }

    def transcribe_bytes(
        self,
        audio_bytes: bytes,
        filename: str = "audio.wav",
        language: Optional[str] = "vi",
    ) -> Dict[str, Any]:
        if not audio_bytes or len(audio_bytes) < 64:
            raise ValueError("Audio payload is empty or too short for PhoWhisper transcription.")

        t0 = time.perf_counter()
        suffix = Path(filename or "audio.wav").suffix.lower() or ".wav"
        if suffix not in {".wav", ".webm", ".ogg", ".mp3", ".m4a", ".flac"}:
            suffix = ".wav"

        lang_code = (language or "vi").strip().lower()
        if lang_code.startswith("vi"):
            whisper_lang: Optional[str] = "vi"
        elif lang_code.startswith("en"):
            whisper_lang = "en"
        else:
            whisper_lang = "vi"

        model = self._get_model()

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
                tmp.write(audio_bytes)
                tmp_path = tmp.name

            segments, info = model.transcribe(
                tmp_path,
                language=whisper_lang,
                beam_size=3,
                vad_filter=True,
                vad_parameters={"min_silence_duration_ms": 300},
                condition_on_previous_text=False,
            )
            transcript = " ".join(
                seg.text.strip() for seg in segments if seg.text and seg.text.strip()
            ).strip()

            # Retry once without VAD filter if clip was very short (< 1.5s) and VAD trimmed speech
            if not transcript:
                segments_retry, info = model.transcribe(
                    tmp_path,
                    language=whisper_lang,
                    beam_size=3,
                    vad_filter=False,
                    condition_on_previous_text=False,
                )
                transcript = " ".join(
                    seg.text.strip() for seg in segments_retry if seg.text and seg.text.strip()
                ).strip()

            latency_ms = int((time.perf_counter() - t0) * 1000)
            logger.info(
                "[PHOWHISPER ASR] Transcribed in %dms (lang=%s, dur=%.2fs): '%s'",
                latency_ms,
                getattr(info, "language", whisper_lang),
                float(getattr(info, "duration", 0.0) or 0.0),
                transcript,
            )
            return {
                "transcript": transcript,
                "text": transcript,
                "voice_stt": transcript,
                "language": getattr(info, "language", whisper_lang) or "vi",
                "duration_seconds": round(float(getattr(info, "duration", 0.0) or 0.0), 2),
                "latency_ms": latency_ms,
                "engine": "PhoWhisper (CTranslate2 INT8)",
                "model_id": CANONICAL_MODEL_NAME,
            }
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass


phowhisper_service = PhoWhisperASRService()
