from typing import Optional
from pathlib import Path
import httpx
from fastapi import FastAPI, Request, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.core.database import ensure_order_email_columns, get_db
from app.api.v1.api_router import api_router
from app.api.v1.endpoints import voice, sales, webhook, feasibility_production
from app.services.sepay_service import SepayPaymentService
from app.schemas.response_envelope import ApiResponse

# Canonical 5 Actors & Subsystems Swagger Tags Documentation
tags_metadata = [
    {
        "name": "Healthcheck",
        "description": "System operational status, environment info, and entrypoint routes."
    },
    {
        "name": "Client (Customer)",
        "description": "Customer authentication (Email, Google GIS), Atelier catalog, and bespoke cake studio."
    },
    {
        "name": "Voice & Audio Pipeline",
        "description": "Multimodal voice input: Chunked upload, FFmpeg 16kHz conversion, and PhoWhisper STT queue."
    },
    {
        "name": "Sales Staff (NV-BH)",
        "description": "Human-in-the-loop review station: Feasibility verification, customer CRM, POS counter, and order approvals."
    },
    {
        "name": "Kitchen Staff (NV-BEP)",
        "description": "Baking queue board: Sponge batter preparation, oven scheduling, and station handoff."
    },
    {
        "name": "Decorator (NV-DECOR)",
        "description": "Artisan finishing board: Sugar craft, frosting palette, and dual-evidence QA inspection submission."
    },
    {
        "name": "Admin (ADMIN)",
        "description": "Storewide management: RBAC user roles, financial ledger, and promotional vouchers."
    },
    {
        "name": "Voice & Audio Pipeline",
        "description": "Studio Speech-to-Text preprocessing: Audio ingestion, 16kHz Mono WAV transcoding, volume normalization & async buffering."
    },
    {
        "name": "Payments & Webhook",
        "description": "Real-time VietQR payment notifications via SePay webhook with HMAC & Apikey verification."
    },
    {
        "name": "Kitchen & Feasibility Engine (Thông - RQ3)",
        "description": "Rule-Based Expert System (Lead: Thông) validating 3 core physical laws (Stepping, Load-bearing, Aspect ratio), task claiming, and QA inspections."
    }
]

app = FastAPI(
    title="CustomCakeAI — Backend Core MVC (3NF PostgreSQL 16)",
    description=(
        "Production-grade FastAPI Backend Core for CustomCakeAI Atelier.\n\n"
        "**Core Invariants Enforced:**\n"
        "- 5 Canonical Actors: Customer, Sales Staff (NV-BH), Kitchen Staff (NV-BEP), Decorator (NV-DECOR), Admin.\n"
        "- Zero Cash-Pull Policy: Enforced by OKF Police Chief and Pricing Matrix.\n"
        "- Human-in-the-loop: Paid orders require Sales Staff feasibility approval before oven baking.\n"
        "- Feasibility Engine (Thông - RQ3): F1 >= 90% physical integrity verification."
    ),
    version="1.0.0",
    openapi_tags=tags_metadata,
    docs_url="/docs",
    redoc_url="/redoc"
)


@app.on_event("startup")
def _run_startup_schema_checks():
    ensure_order_email_columns()
    # Best-effort sync of persisted 9Router gateway config to AI microservice (port 8001)
    try:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT setting_value FROM system_settings WHERE setting_key = 'ai_gateway_config';"
                )
                row = cur.fetchone()
        if row and isinstance(row.get("setting_value"), dict):
            httpx.put(
                "http://127.0.0.1:8001/api/v1/ai/ai-config",
                json=row["setting_value"],
                timeout=2.0,
            )
    except Exception:
        pass

# Cross-Origin Resource Sharing (CORS) Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Master API v1 Router (e.g. /api/v1/voice/upload, /api/v1/feasibility/validate)
app.include_router(api_router, prefix="/api/v1")

# Also alias non-versioned paths and webhook plural variants directly (matches User Story specs & safeguards)
app.include_router(voice.router, prefix="/api/voice", tags=["Voice & Audio Pipeline"], include_in_schema=False)
app.include_router(sales.router, prefix="/api/sales", tags=["Sales Staff (NV-BH)"], include_in_schema=False)
app.include_router(feasibility_production.router, prefix="/api", tags=["Kitchen & Feasibility Engine (Thông - RQ3)"], include_in_schema=False)
app.include_router(webhook.router, prefix="/api/v1/webhooks", tags=["Payments & Webhook"], include_in_schema=False)
app.include_router(webhook.router, prefix="/webhooks", tags=["Payments & Webhook"], include_in_schema=False)
app.include_router(webhook.router, prefix="/webhook", tags=["Payments & Webhook"], include_in_schema=False)
app.include_router(webhook.router, prefix="", tags=["Payments & Webhook"], include_in_schema=False)

# Mount Static Uploads for QA inspection images & media assets
code_dir = Path(__file__).resolve().parents[2]
uploads_dir = code_dir / "FE_cakeAI_1.0" / "public" / "uploads"
if not uploads_dir.parent.parent.exists():
    uploads_dir = Path("C:/xampp/htdocs/CAPSTONE1/CODE/FE_cakeAI_1.0/public/uploads")
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")


@app.get("/", tags=["Healthcheck"], response_model=ApiResponse)
def root_healthcheck():
    """System Gateway Healthcheck & Swagger Entrypoint."""
    return ApiResponse.success(
        data={
            "app_name": settings.APP_NAME,
            "version": "1.0.0",
            "environment": settings.APP_ENV,
            "swagger_docs": "/docs",
            "redoc_docs": "/redoc",
            "api_prefix": "/api/v1",
            "lead_engineer_feasibility": "Thông (RQ3)",
            "actors": ["CUSTOMER", "SALES", "KITCHEN", "DECORATOR", "ADMIN"],
            "subsystems": ["VOICE_PIPELINE", "SEPAY_WEBHOOK", "FEASIBILITY_ENGINE"]
        },
        message="CustomCakeAI Backend API Core is operational"
    )
@app.post("/", tags=["Payments & Webhook"], response_model=ApiResponse)
async def root_post_webhook(
    request: Request,
    authorization: Optional[str] = Header(None)
):
    """
    Direct root POST handler catching SePay pings when the base tunnel URL is configured without path suffix.
    Processes webhook payment notifications and returns 200 OK.
    """
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    result = SepayPaymentService.process_webhook_payload(payload)
    return ApiResponse.success(
        data=result,
        message=result.get("message", "SePay root webhook processed successfully")
    )
