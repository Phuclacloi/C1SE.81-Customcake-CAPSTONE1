from typing import Optional
from fastapi import FastAPI, Request, Header
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api_router import api_router
from app.api.v1.endpoints import voice, sales, webhook
from app.services.sepay_service import SepayPaymentService
from app.schemas.response_envelope import ApiResponse

# Canonical 5 Actors & Subsystems Swagger Tags Documentation
tags_metadata = [
    {
        "name": "Client (Customer)",
        "description": "Storefront APIs: Authentication, Catalog browsing, Studio Dual-Path estimation, Feasibility checks, Order tracking."
    },
    {
        "name": "Sales Staff (NV-BH)",
        "description": "Sales Portal APIs: Pending custom order reviews, Feasibility assessment, 5-part pricing overrides, Manual production approval."
    },
    {
        "name": "Kitchen Staff (NV-BEP)",
        "description": "Kitchen Board APIs: Allocated baking ticket queue, Sponge baking status transitions."
    },
    {
        "name": "Decorator (NV-DECOR)",
        "description": "Decor Board APIs: Cake decoration ticket queue, QA photographic inspection uploads (cake_pic, box_pic)."
    },
    {
        "name": "Admin (ADMIN)",
        "description": "Admin Dashboard APIs: User RBAC management, Catalog base pricing, Promotional vouchers, Global broadcast alerts."
    },
    {
        "name": "Voice & Audio Pipeline",
        "description": "Studio Speech-to-Text preprocessing: Audio ingestion, 16kHz Mono WAV transcoding, volume normalization & async buffering."
    },
    {
        "name": "Payments & Webhook",
        "description": "Banking Integrations: SePay real-time VietQR payment webhooks with cryptographic token verification and atomic idempotency."
    }
]

app = FastAPI(
    title=f"{settings.APP_NAME} — Haute Confectionery AI Platform",
    description="""
    ## CustomCakeAI (C1SE.81) Backend Core API Specification
    
    Academic Capstone Project &bull; Course: CMU-SE 450 & CMU-IS 450 &bull; Mentor: ThS. Nguyễn Đăng Quang Huy
    
    ### Architectural Invariants:
    * **5 Canonical System Actors:** `Customer`, `Sales Staff (NV-BH)`, `Kitchen Staff (NV-BEP)`, `Decorator (NV-DECOR)`, `Admin (ADMIN)`.
    * **Zero Cash-Pull Scope:** 100% artisanal cake & accessory e-commerce; zero money disbursement or escrow.
    * **Mandatory Human Approval:** VietQR payment success transitions status to `PAID_PENDING_APPROVAL`. Transition to production requires explicit review by Sales Staff (`NV-BH`).
    * **Standard Photographic Inspection:** Strictly stores `cake_pic` and `box_pic` (zero 360-degree turntable hardware).
    * **Unified JSON Envelope:** All responses wrapped in `{ status: 1|0, message: string, data: object, errors: object }`.
    """,
    version="1.0.0",
    openapi_tags=tags_metadata,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware (Allows Next.js 14 frontend on localhost:3000)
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

# Include Master API v1 Router (e.g. /api/v1/voice/upload)
app.include_router(api_router, prefix="/api/v1")

# Also alias /api/voice directly (matches legacy / non-versioned paths from User Story specs)
app.include_router(voice.router, prefix="/api/voice", tags=["Voice & Audio Pipeline"], include_in_schema=False)
app.include_router(sales.router, prefix="/api/sales", tags=["Sales Staff (NV-BH)"], include_in_schema=False)
app.include_router(webhook.router, prefix="/webhook", tags=["Payments & Webhook"], include_in_schema=False)
app.include_router(webhook.router, prefix="", tags=["Payments & Webhook"], include_in_schema=False)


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
            "actors": ["CUSTOMER", "SALES", "KITCHEN", "DECORATOR", "ADMIN"],
            "subsystems": ["VOICE_PIPELINE", "SEPAY_WEBHOOK"]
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
