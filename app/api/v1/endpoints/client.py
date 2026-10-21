from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, get_current_user
from app.schemas.response_envelope import ApiResponse
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService
from app.services.feasibility_service import FeasibilityRuleEngine
import random

router = APIRouter()

# --- SCHEMAS ---
class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None

class ActivateRequest(BaseModel):
    email: EmailStr
    code: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class PriceEstimateRequest(BaseModel):
    diameter_cm: float
    tiers: int = 1
    flavor: str = "Vanille de Madagascar"
    frosting_color: str = "Champagne Gold"
    distance_km: float = 0.0
    fulfillment_type: str = "HOME_DELIVERY"

# --- AUTH ENDPOINTS ---
@router.post("/auth/register", response_model=ApiResponse)
def register(req: RegisterRequest):
    """Customer Registration (Trang Thach task)."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE email = %s", (req.email,))
            if cur.fetchone():
                return ApiResponse.error(message="Email đã tồn tại trên hệ thống")

            pwd_hash = hash_password(req.password)
            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, phone, role, is_active)
                VALUES (%s, %s, %s, %s, 'CUSTOMER', TRUE)
                RETURNING user_id, email, full_name;
            """, (req.full_name, req.email, pwd_hash, req.phone))
            user = cur.fetchone()

    # Generate 6-digit mock code & trigger Master Mail
    code = f"{random.randint(100000, 999999)}"
    MailService.send_activation_code(req.email, code, req.full_name)

    return ApiResponse.success(
        data={"user_id": str(user["user_id"]), "email": user["email"], "activation_code_sent": True},
        message="Đăng ký thành công! Vui lòng kiểm tra email để nhận mã xác minh."
    )

@router.post("/auth/login", response_model=ApiResponse)
def login(req: LoginRequest):
    """Customer Login with JWT generation."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id, full_name, email, password_hash, role, is_active FROM users WHERE email = %s", (req.email,))
            user = cur.fetchone()

            if not user or not user["password_hash"] or not verify_password(req.password, user["password_hash"]):
                return ApiResponse.error(message="Tài khoản hoặc mật khẩu không chính xác")

            if not user["is_active"]:
                return ApiResponse.error(message="Tài khoản đã bị tạm khóa")

    token = create_access_token({"sub": str(user["user_id"]), "email": user["email"], "role": user["role"]})
    return ApiResponse.success(
        data={
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "user_id": str(user["user_id"]),
                "full_name": user["full_name"],
                "email": user["email"],
                "role": user["role"]
            }
        },
        message="Đăng nhập thành công"
    )

@router.get("/auth/profile", response_model=ApiResponse)
def get_profile(user: dict = Depends(get_current_user)):
    """Get authenticated user profile."""
    return ApiResponse.success(data=user, message="User profile retrieved")

# --- CATALOG PUBLIC ENDPOINTS ---
@router.get("/catalog/categories", response_model=ApiResponse)
def get_categories():
    """Retrieve artisanal cake categories."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT category_id, category_name, icon FROM cake_categories ORDER BY category_name;")
            rows = cur.fetchall()
            for r in rows:
                r["category_id"] = str(r["category_id"])
    return ApiResponse.success(data=rows)

@router.get("/catalog/cakes", response_model=ApiResponse)
def get_cakes():
    """Retrieve catalog ready-made cakes."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT cake_id, category_id, cake_name, image_url, base_price, is_available FROM cakes ORDER BY cake_name;")
            rows = cur.fetchall()
            for r in rows:
                r["cake_id"] = str(r["cake_id"])
                r["category_id"] = str(r["category_id"])
                r["base_price"] = float(r["base_price"])
    return ApiResponse.success(data=rows)

@router.get("/catalog/accessories", response_model=ApiResponse)
def get_accessories():
    """Retrieve toppers, candles, gift cards."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT accessory_id, name, image_url, price, stock_qty FROM accessories ORDER BY price;")
            rows = cur.fetchall()
            for r in rows:
                r["accessory_id"] = str(r["accessory_id"])
                r["price"] = float(r["price"])
    return ApiResponse.success(data=rows)

# --- STUDIO CALCULATION & FEASIBILITY ENDPOINTS ---
@router.post("/studio/estimate-price", response_model=ApiResponse)
def estimate_price(req: PriceEstimateRequest):
    """Estimate 5-part pricing breakdown for custom cakes."""
    pricing = PricingCalculationService.calculate_custom_cake(
        diameter_cm=req.diameter_cm,
        tiers=req.tiers,
        flavor=req.flavor,
        frosting_color=req.frosting_color,
        distance_km=req.distance_km,
        fulfillment_type=req.fulfillment_type
    )
    return ApiResponse.success(data=pricing)

@router.post("/studio/check-feasibility", response_model=ApiResponse)
def check_feasibility(req: PriceEstimateRequest):
    """Evaluate physical structural integrity (RQ3)."""
    result = FeasibilityRuleEngine.check_integrity(diameter_cm=req.diameter_cm, tiers=req.tiers)
    return ApiResponse.success(data=result)

# --- ORDER TRACKING ---
@router.get("/orders/track/{order_code}", response_model=ApiResponse)
def track_order(order_code: str):
    """Public order progress tracking."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, order_status, grand_total, due_time, fulfillment_type, created_at
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Không tìm thấy đơn hàng với mã tra cứu này")
            order["order_id"] = str(order["order_id"])
            order["grand_total"] = float(order["grand_total"])
    return ApiResponse.success(data=order)
