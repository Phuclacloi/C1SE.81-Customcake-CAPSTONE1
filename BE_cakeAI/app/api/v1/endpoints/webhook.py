from typing import Optional
from fastapi import APIRouter, Request, Header, HTTPException, status
from app.core.config import settings
from app.services.sepay_service import SepayPaymentService
from app.schemas.response_envelope import ApiResponse

router = APIRouter()


def verify_sepay_authorization(authorization: Optional[str]) -> None:
    """Require valid Apikey authorization header whenever SEPAY_API_TOKEN is configured."""
    configured_token = (settings.SEPAY_API_TOKEN or "").strip()
    if not configured_token:
        return

    auth_val = (authorization or "").strip()
    expected_token = f"Apikey {configured_token}"
    if not auth_val or (auth_val != expected_token and auth_val != configured_token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized SePay Webhook Token",
        )


@router.head("/sepay")
@router.get("/sepay", response_model=ApiResponse)
async def check_sepay_webhook_health():
    """Health check endpoint for SePay webhook URL verification."""
    return ApiResponse.success(
        data={"method_required": "POST", "status": "active"},
        message="CustomCakeAI SePay Webhook endpoint is healthy and ready to receive POST requests."
    )


@router.post("/sepay", response_model=ApiResponse)
async def handle_sepay_webhook(
    request: Request,
    authorization: Optional[str] = Header(None)
):
    """
    Ingests real-time SePay VietQR payment notification.
    Enforces Apikey verification and atomic idempotency.
    """
    verify_sepay_authorization(authorization)

    try:
        payload = await request.json()
    except Exception:
        payload = {}

    result = SepayPaymentService.process_webhook_payload(payload)

    if result.get("status") == 0:
        return ApiResponse.error(message=result.get("message", "Ignored: transferType is not 'in'"))

    return ApiResponse.success(
        data=result, 
        message=result.get("message", "SePay webhook processed successfully")
    )
