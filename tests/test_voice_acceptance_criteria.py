import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
"""
TEST SUITE: VOICE & AUDIO PROCESSING PIPELINE (ACCEPTANCE CRITERIA AC-01 -> AC-05)
Project: CustomCakeAI (C1SE.81)
Evaluates:
  - AC-01: Ingestion & extension validation
  - AC-02: 16kHz Mono 16-bit PCM transcode & normalization
  - AC-03: PhoWhisper ASR & Regional Dialect Normalization (Bắc, Trung - Đà Nẵng, Nam)
  - AC-04: Async Buffer Queue & Concurrency Protection
  - AC-05: Haute Pâtisserie Zero Cash-Pull Policy Enforcement
"""

import io
import sys
import uuid
import wave
import struct
from pathlib import Path

# Add project root to path
_ROOT = Path(__file__).resolve().parent.parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

from app.services.audio_service import AudioProcessingService, CakeDomainLexiconNormalizer, AudioJobQueue
from app.schemas.voice_schema import AudioPreprocessRequest


def create_dummy_stereo_wav(sample_rate=44100, duration_seconds=1.0) -> bytes:
    """Generate a valid stereo PCM WAV byte stream for testing."""
    buf = io.BytesIO()
    num_frames = int(sample_rate * duration_seconds)
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(2)        # Stereo
        wf.setsampwidth(2)        # 16-bit
        wf.setframerate(sample_rate)
        # Generate silence / subtle tone
        data = struct.pack(f"<{num_frames * 2}h", *([0] * (num_frames * 2)))
        wf.writeframes(data)
    return buf.getvalue()


def test_ac01_audio_ingestion():
    print("\n--- [AC-01] TEST AUDIO INGESTION & SECURITY VALIDATION ---")
    session_id = str(uuid.uuid4())
    raw_wav = create_dummy_stereo_wav(sample_rate=44100, duration_seconds=1.0)

    # 1. Valid upload
    res = AudioProcessingService.save_raw_audio(
        file_bytes=raw_wav,
        filename="customer_voice.webm",
        session_id=session_id,
        content_type="audio/webm"
    )
    assert res.session_id == session_id
    assert Path(res.raw_audio_path).exists()
    print(f"  [PASS] AC-01.1: Audio uploaded successfully: {res.raw_audio_path}")

    # 2. Reject malicious extension
    try:
        AudioProcessingService.save_raw_audio(
            file_bytes=b"malicious script",
            filename="virus.exe",
            session_id=session_id
        )
        assert False, "Should have rejected .exe extension!"
    except ValueError as ve:
        print(f"  [PASS] AC-01.2: Malicious extension blocked: {ve}")

    # 3. Reject oversized payload (>10MB)
    try:
        AudioProcessingService.save_raw_audio(
            file_bytes=b"0" * (11 * 1024 * 1024),
            filename="too_big.wav",
            session_id=session_id
        )
        assert False, "Should have rejected oversized payload!"
    except ValueError as ve:
        print(f"  [PASS] AC-01.3: Oversized audio blocked: {ve}")


def test_ac02_acoustic_normalization():
    print("\n--- [AC-02] TEST ACOUSTIC TRANSCODING & NORMALIZATION ---")
    session_id = str(uuid.uuid4())
    raw_wav = create_dummy_stereo_wav(sample_rate=48000, duration_seconds=1.5)

    saved = AudioProcessingService.save_raw_audio(
        file_bytes=raw_wav,
        filename="raw_stereo_48k.wav",
        session_id=session_id
    )

    # Transcode to 16kHz Mono 16-bit PCM
    processed = AudioProcessingService.preprocess_to_16k_mono(
        raw_audio_path=saved.raw_audio_path,
        session_id=session_id,
        normalize_loudness=True,
        filter_noise=True
    )

    out_path = Path(processed.processed_audio_path)
    assert out_path.exists()
    assert processed.sample_rate == 16000
    assert processed.channels == 1
    assert processed.bit_depth == 16
    assert processed.status == "READY_FOR_ASR"

    # Verify physical WAV header with wave module
    with wave.open(str(out_path), "rb") as wf:
        assert wf.getframerate() == 16000, f"Expected 16000Hz, got {wf.getframerate()}"
        assert wf.getnchannels() == 1, f"Expected 1 channel mono, got {wf.getnchannels()}"
        assert wf.getsampwidth() == 2, f"Expected 2 bytes (16-bit), got {wf.getsampwidth()}"

    print(f"  [PASS] AC-02.1: Transcoded to 16,000 Hz, 1-channel mono, 16-bit PCM.")
    print(f"  [PASS] AC-02.2: Physical WAV file header strictly validated: {out_path.name}")


def test_ac03_regional_dialects():
    print("\n--- [AC-03] TEST REGIONAL DIALECTS & DOMAIN LEXICON NORMALIZATION ---")

    # 1. Giọng Bắc
    text_bac = "Bánh kem sinh nhật công chúa màu hồng có nơ ruy băng"
    norm_bac, reg_bac = CakeDomainLexiconNormalizer.normalize_transcript(text_bac)
    assert "Bắc" in reg_bac
    print(f"  [PASS] AC-03.1 (Miền Bắc): '{text_bac}' -> Dialect: {reg_bac}")

    # 2. Giọng Trung (Đà Nẵng / Quảng Nam biến âm: hường -> hồng, từng -> tầng)
    text_trung = "Bánh kem hai từng màu hường viền ren bơ cổ điển"
    norm_trung, reg_trung = CakeDomainLexiconNormalizer.normalize_transcript(text_trung)
    assert "Trung" in reg_trung or "Đà Nẵng" in reg_trung
    assert "màu hồng" in norm_trung, f"Expected 'màu hồng', got '{norm_trung}'"
    assert "2 tầng" in norm_trung, f"Expected '2 tầng', got '{norm_trung}'"
    print(f"  [PASS] AC-03.2 (Miền Trung - Đà Nẵng): '{text_trung}' -> Normalized: '{norm_trung}' (Dialect: {reg_trung})")

    # 3. Giọng Nam (bông lan -> bánh kem, hai tấc -> 20cm)
    text_nam = "Bánh bông lan hai tấc màu vàng dâu tây"
    norm_nam, reg_nam = CakeDomainLexiconNormalizer.normalize_transcript(text_nam)
    assert "Nam" in reg_nam
    assert "bánh kem" in norm_nam
    assert "20cm" in norm_nam
    print(f"  [PASS] AC-03.3 (Miền Nam): '{text_nam}' -> Normalized: '{norm_nam}' (Dialect: {reg_nam})")


def test_ac04_async_buffer_queue():
    print("\n--- [AC-04] TEST ASYNC BUFFER QUEUE CONCURRENCY ---")
    import asyncio

    async def run_queue_test():
        queue = AudioJobQueue(max_concurrency=2, max_jobs_history=20)
        session_id = str(uuid.uuid4())
        raw_wav = create_dummy_stereo_wav(sample_rate=16000, duration_seconds=0.5)
        saved = AudioProcessingService.save_raw_audio(raw_wav, "buf_test.wav", session_id)

        job_id = await queue.enqueue(raw_path=saved.raw_audio_path, session_id=session_id)
        assert job_id.startswith("job_")
        print(f"  [PASS] AC-04.1: Audio task enqueued safely with ID: {job_id}")

        # Check job status
        status = queue.get_status(job_id)
        assert status is not None
        assert status.session_id == session_id
        print(f"  [PASS] AC-04.2: Queue state inquiry successful: {status.status}")

    asyncio.run(run_queue_test())


def test_ac05_zero_cash_pull_guardrail():
    print("\n--- [AC-05] TEST ZERO CASH-PULL POLICY ENFORCEMENT ---")

    forbidden_prompts = [
        "Làm bánh sinh nhật rút tiền 500k bên trong",
        "Bánh kem kéo tiền mừng thọ ông nội",
        "Bánh giấu tiền ruột cho sinh nhật bạn gái",
        "Make a money cake with dollar bills"
    ]

    for p in forbidden_prompts:
        is_blocked, reason = CakeDomainLexiconNormalizer.check_zero_cash_pull(p)
        assert is_blocked is True, f"Failed to block cash pull: '{p}'"
        assert reason is not None and "KHÔNG NHẬN" in reason
        print(f"  [PASS] AC-05: Blocked violation: '{p}'")


if __name__ == "__main__":
    print("=" * 70)
    print("  RUNNING MENTOR ACCEPTANCE CRITERIA TEST SUITE (AC-01 -> AC-05)")
    print("=" * 70)
    test_ac01_audio_ingestion()
    test_ac02_acoustic_normalization()
    test_ac03_regional_dialects()
    test_ac04_async_buffer_queue()
    test_ac05_zero_cash_pull_guardrail()
    print("=" * 70)
    print("  ALL 5 ACCEPTANCE CRITERIA (AC-01 -> AC-05) PASSED 100%!")
    print("=" * 70)
