from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, get_current_user, get_optional_current_user
from app.schemas import (
    ApiResponse,
    UserRegisterRequest,
    UserActivateRequest,
    UserLoginRequest,
    PriceEstimateRequest,
    OrderCreateRequest,
    FormConceptRequest,
)
from app.core.config import settings
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService
from app.services.feasibility_service import FeasibilityRuleEngine
from app.services.sepay_service import SepayPaymentService
import random
import uuid
import httpx
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

router = APIRouter()

# --- AUTH ENDPOINTS ---
@router.post("/auth/register", response_model=ApiResponse)
def register(req: UserRegisterRequest):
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
def login(req: UserLoginRequest):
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


@router.post("/studio/intercept-scope", response_model=ApiResponse)
async def intercept_scope(req: dict):
    """
    Fast-path zero-latency OKF scope & policy interception.
    Validates user prompt directly at Stage 1 before allowing transition to Stage 2.
    """
    text_to_check = req.get("text", "")
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/intercept-scope"
    try:
        async with httpx.AsyncClient(timeout=10.0) as http_client:
            resp = await http_client.post(ai_url, json={"text": text_to_check})
            if resp.status_code == 200:
                data = resp.json()
                if data.get("allowed") is False or data.get("status") == 0:
                    violation = data.get("violation", {})
                    return ApiResponse.error(
                        message=violation.get("message_vi", "Yêu cầu bị từ chối do vi phạm quy chuẩn tiệm bánh."),
                        errors=violation
                    )
                return ApiResponse.success(message="Ý tưởng hoàn toàn hợp lệ.")
            else:
                return ApiResponse.success(message="Cho phép tiếp tục.")
    except Exception as e:
        logger.warning(f"[INTERCEPT SCOPE WARNING] {e}")
        return ApiResponse.success(message="Cho phép tiếp tục.")


@router.post("/studio/generate-form-concept", response_model=ApiResponse)
async def generate_form_concept(req: FormConceptRequest, user: Optional[dict] = Depends(get_optional_current_user)):
    """
    Generate 3 grounded artisanal cake concepts via dedicated AI Microservice (Port 8001).
    Enforces OKF Police Chief gate (Cash-pull interception) & Physics feasibility.
    Persists session and blueprint into PostgreSQL 16 3NF database.
    """
    user_id = user["sub"] if user else None
    ai_url = f"{settings.AI_SERVICE_URL.rstrip('/')}/api/v1/ai/generate-form-concept"

    payload = {
        "occasion": req.occasion,
        "tiers": req.tiers,
        "diameter_cm": req.diameter_cm,
        "sponge_flavor": req.sponge_flavor,
        "frosting_color": req.frosting_color,
        "lettering_text": req.lettering_text,
        "prompt_text": req.prompt_text
    }

    try:
        async with httpx.AsyncClient(timeout=120.0) as http_client:
            resp = await http_client.post(ai_url, json=payload)
            if resp.status_code == 400:
                err_data = resp.json()
                return ApiResponse.error(message=err_data.get("detail", "Yêu cầu bị từ chối do vi phạm quy chuẩn tiệm bánh."))
            elif resp.status_code == 422:
                err_data = resp.json()
                warnings = err_data.get("detail", {}).get("warnings", ["Kết cấu không đạt chuẩn an toàn vật lý."])
                return ApiResponse.error(message=" ".join(warnings), errors=err_data.get("detail"))
            elif resp.status_code != 200:
                try:
                    err_data = resp.json()
                    err_msg = err_data.get("detail", f"Dịch vụ AI phản hồi mã lỗi: {resp.status_code}")
                except Exception:
                    err_msg = f"Dịch vụ AI phản hồi mã lỗi: {resp.status_code}"
                return ApiResponse.error(message=err_msg)

            ai_data = resp.json()
    except Exception as e:
        return ApiResponse.error(message=f"Không thể kết nối đến Dịch vụ AI (Port 8001): {e}")

    session_id = ai_data.get("session_id")
    concepts = ai_data.get("concepts", [])
    feasibility = ai_data.get("feasibility", {})
    effective_tiers = feasibility.get("tiers", req.tiers)
    effective_diameter = feasibility.get("base_diameter_cm", req.diameter_cm)
    primary_img_url = concepts[0]["concept_img_url"] if concepts else None

    # Persist in PostgreSQL 16 3NF
    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Fallback user if unauthenticated
            if not user_id:
                cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                default_user = cur.fetchone()
                user_id = default_user["user_id"] if default_user else None

            # 2. Insert into ai_design_sessions
            cur.execute("""
                INSERT INTO ai_design_sessions (session_id, user_id, prompt_text, concept_img_url)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (session_id) DO UPDATE SET concept_img_url = EXCLUDED.concept_img_url;
            """, (session_id, user_id, req.prompt_text or req.occasion, primary_img_url))

            # 3. Insert into design_blueprints
            cur.execute("""
                INSERT INTO design_blueprints (
                    session_id, diameter_cm, tiers, sponge_flavor, frosting_color, canvas_data
                ) VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING blueprint_id;
            """, (
                session_id,
                effective_diameter,
                effective_tiers,
                req.sponge_flavor,
                req.frosting_color,
                '{"mode": "FORM_AI_GROUNDED", "concepts_count": 3}'
            ))
            bp = cur.fetchone()
            blueprint_id = str(bp["blueprint_id"]) if bp else None

    ai_data["blueprint_id"] = blueprint_id
    return ApiResponse.success(data=ai_data, message="Sinh mẫu bánh thành công!")


# --- ORDER TRACKING & PAYMENT ---
@router.post("/orders", response_model=ApiResponse)
def create_order(req: OrderCreateRequest, user: Optional[dict] = Depends(get_optional_current_user)):
    """
    Create a new order (Custom cake blueprint or catalog cake line items).
    Computes immutable accounting snapshots and returns dynamic VietQR details.
    """
    user_id = user["sub"] if user else None
    order_code = f"CAKE-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:4].upper()}"
    fulfillment_norm = "PICKUP" if "PICKUP" in req.fulfillment_type.upper() else "DELIVERY"

    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Fallback user if unauthenticated
            if not user_id:
                cur.execute("SELECT user_id FROM users WHERE role = 'CUSTOMER' ORDER BY created_at ASC LIMIT 1;")
                default_user = cur.fetchone()
                user_id = default_user["user_id"] if default_user else None

            # 2. Check Voucher
            voucher_id = None
            discount_pct = 0.0
            if req.voucher_code:
                cur.execute("""
                    SELECT voucher_id, discount_pct 
                    FROM vouchers 
                    WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;
                """, (req.voucher_code,))
                v = cur.fetchone()
                if v:
                    voucher_id = v["voucher_id"]
                    discount_pct = float(v["discount_pct"])

            # 3. Calculate financial totals
            if req.test_amount is not None and req.test_amount > 0:
                cake_revenue = float(req.test_amount)
                discount_amount = 0.0
                shipping_fee = 0.0
                grand_total = float(req.test_amount)
            else:
                cake_revenue = 0.0
                # If custom cake blueprint
                if req.blueprint_id:
                    cur.execute("""
                        SELECT diameter_cm, tiers, sponge_flavor, frosting_color
                        FROM design_blueprints WHERE blueprint_id = %s;
                    """, (req.blueprint_id,))
                    bp = cur.fetchone()
                    if bp:
                        calc = PricingCalculationService.calculate_custom_cake(
                            diameter_cm=float(bp["diameter_cm"]),
                            tiers=bp["tiers"],
                            flavor=bp["sponge_flavor"],
                            frosting_color=bp["frosting_color"],
                            discount_pct=discount_pct,
                            fulfillment_type=fulfillment_norm
                        )
                        cake_revenue = calc["cake_revenue"]
                    else:
                        cake_revenue = 350000.0
                elif req.items:
                    for it in req.items:
                        cur.execute("SELECT base_price FROM cakes WHERE cake_id = %s;", (it.cake_id,))
                        c = cur.fetchone()
                        price = float(c["base_price"]) if c else 250000.0
                        cake_revenue += price * it.quantity
                else:
                    cake_revenue = 250000.0

                discount_amount = cake_revenue * (discount_pct / 100.0)
                shipping_fee = 0.0 if fulfillment_norm == "PICKUP" else 15000.0
                grand_total = max(0.0, cake_revenue - discount_amount) + shipping_fee

            # 4. Insert into orders table (Strict Historical Accounting Snapshots)
            cur.execute("""
                INSERT INTO orders (
                    user_id, blueprint_id, voucher_id, order_code, fulfillment_type,
                    delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
                    grand_total, due_time, order_status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'SUBMITTED')
                RETURNING order_id, order_code, grand_total, order_status;
            """, (
                user_id,
                req.blueprint_id,
                voucher_id,
                order_code,
                fulfillment_norm,
                req.delivery_address,
                cake_revenue,
                shipping_fee,
                discount_amount,
                grand_total,
                req.due_time
            ))
            new_order = cur.fetchone()
            order_id = new_order["order_id"]

            # 5. Insert order line items if any
            if req.items:
                for it in req.items:
                    cur.execute("SELECT base_price FROM cakes WHERE cake_id = %s;", (it.cake_id,))
                    c = cur.fetchone()
                    item_price = float(c["base_price"]) if c else 250000.0
                    cur.execute("""
                        INSERT INTO order_items (
                            order_id, cake_id, quantity, price_at_purchase,
                            selected_size_cm, frosting_color, lettering_text
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s);
                    """, (
                        order_id,
                        it.cake_id,
                        it.quantity,
                        item_price,
                        it.selected_size_cm,
                        it.frosting_color,
                        it.lettering_text
                    ))

    # 6. Generate VietQR payment info
    vietqr_info = SepayPaymentService.generate_vietqr_info(order_code, grand_total)

    return ApiResponse.success(
        data={
            "order_id": str(order_id),
            "order_code": order_code,
            "grand_total": grand_total,
            "cake_revenue": cake_revenue,
            "shipping_fee": shipping_fee,
            "discount_amount": discount_amount,
            "order_status": "SUBMITTED",
            "payment_vietqr": vietqr_info
        },
        message="Đặt đơn thành công! Vui lòng quét mã VietQR để thanh toán."
    )


@router.get("/payments/vietqr/{order_code}", response_model=ApiResponse)
def get_order_vietqr(order_code: str):
    """Retrieve dynamic VietQR payment code and banking instructions for an order."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, grand_total, order_status
                FROM orders WHERE order_code = %s;
            """, (order_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Không tìm thấy đơn hàng với mã tra cứu này")

    vietqr_info = SepayPaymentService.generate_vietqr_info(
        order["order_code"],
        float(order["grand_total"])
    )
    vietqr_info["order_status"] = order["order_status"]

    return ApiResponse.success(data=vietqr_info, message="Tạo mã thanh toán VietQR thành công")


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
