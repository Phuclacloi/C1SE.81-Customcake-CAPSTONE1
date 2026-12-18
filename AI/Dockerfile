# CustomCakeAI (C1SE.81) — Dedicated AI Microservice (FastAPI :8001)
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY CODE/AI/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

# Pre-bake VinAI PhoWhisper-tiny (CTranslate2 INT8) weights for 100% offline low-latency ASR
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('mad1999/pho-whisper-tiny-ct2', local_dir='/app/models/phowhisper-tiny-ct2')"

# Copy AI service source and OKF/RAG knowledge bundle
COPY CODE/AI/app /app/app
COPY RAG_OKF/knowledge_bundle /app/RAG_OKF/knowledge_bundle

EXPOSE 8001

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
    CMD curl -fsS http://127.0.0.1:8001/api/v1/ai/ai-config > /dev/null || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
