from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.core.security import require_role
from app.schemas.response_envelope import ApiResponse

router = APIRouter()
admin_guard = require_role(["ADMIN"])


class BroadcastNotificationRequest(BaseModel):
    title: str
    message: str
    type: str = "PROMOTION"
    link_url: Optional[str] = None


class CreateVoucherRequest(BaseModel):
    code: str
    discount_pct: float
    valid_until: str


@router.get("/users", response_model=ApiResponse)
def list_users(user: dict = Depends(admin_guard)):
    """Admin: List all users across 5 canonical roles."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, full_name, email, role, is_active, created_at FROM users ORDER BY created_at DESC;")
            rows = cur.fetchall()
            for r in rows:
                r["user_id"] = str(r["user_id"])
    return ApiResponse.success(data=rows)


@router.post("/notifications/broadcast", response_model=ApiResponse)
def broadcast_notification(req: BroadcastNotificationRequest, user: dict = Depends(admin_guard)):
    """Admin broadcasts alert to all customers (user_id = NULL)."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO notifications (user_id, title, message, type, link_url)
                VALUES (NULL, %s, %s, %s, %s)
                RETURNING notification_id;
            """, (req.title, req.message, req.type, req.link_url))

    return ApiResponse.success(message="Đã phát thông báo broadcast thành công tới tất cả khách hàng!")


@router.post("/vouchers", response_model=ApiResponse)
def create_voucher(req: CreateVoucherRequest, user: dict = Depends(admin_guard)):
    """Admin: Create promotional voucher."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO vouchers (code, discount_pct, valid_until, is_active)
                VALUES (%s, %s, %s, TRUE)
                RETURNING voucher_id;
            """, (req.code, req.discount_pct, req.valid_until))

    return ApiResponse.success(message=f"Đã tạo mã ưu đãi '{req.code}' giảm {req.discount_pct}% thành công.")
