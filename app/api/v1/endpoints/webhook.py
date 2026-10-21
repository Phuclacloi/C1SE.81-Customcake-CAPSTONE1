from fastapi import APIRouter, Request, Header, HTTPException, status
from app.core.config import settings
from app.services.sepay_service import SepayPaymentService
from app.schemas.response_envelope import ApiResponse

router = APIRouter()


@router.post("/sepay", response_model=ApiResponse)
async def handle_sepay_webhook(
    request: Request,
    authorization: str = Header(None)
):
    """
    Ingests real-time SePay VietQR payment notification.
    Enforces HMAC / Apikey verification and atomic idempotency.
    """
    # 1. Verify Authorization Header
    expected_token = f"Apikey {settings.SEPAY_API_TOKEN}"
    if not authorization or authorization.strip() != expected_token.strip():
        # Fallback check if raw token matches
        if authorization != settings.SEPAY_API_TOKEN:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized SePay Webhook Token"
            )

    payload = await request.json()
    result = SepayPaymentService.process_webhook_payload(payload)

    if result.get("status") == 1:
        return ApiResponse.success(data=result, message=result.get("message"))
    else:
        return ApiResponse.error(message=result.get("message"))
