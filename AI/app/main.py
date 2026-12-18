import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.endpoints import router as ai_router, asr_router
from app.services.phowhisper_service import phowhisper_service

app = FastAPI(
    title="CustomCakeAI — Dedicated AI Microservice",
    version="2.0.0",
    description="Dedicated AI Microservice for PhoWhisper STT, Gemini 3.8 Flash High Grounded Synthesis, and OKF Rule Engine."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ai_router, prefix="/api/v1/ai", tags=["AI Core"])
app.include_router(asr_router, prefix="/api/asr", tags=["PhoWhisper ASR"])


@app.get("/")
@app.get("/health")
def healthcheck():
    return {
        "status": 1,
        "service": "CustomCakeAI-AI-Microservice",
        "port": 8001,
        "environment": "local",
        "okf_gate": "active",
        "gemini_proxy": "active",
        "phowhisper_asr": phowhisper_service.get_status(),
    }


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8001, reload=True)
