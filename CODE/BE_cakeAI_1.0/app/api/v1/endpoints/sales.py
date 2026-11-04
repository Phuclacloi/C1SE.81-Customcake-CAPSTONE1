from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from app.core.database import get_db
from app.core.security import require_role
from app.schemas import ApiResponse, OrderApprovalRequest
from app.services.pricing_service import PricingCalculationService

router = APIRouter()
sales_guard = require_role(["SALES", "ADMIN"])


class PricingCalculateRequest(BaseModel):
    diameter_cm: float = Field(20.0, ge=12.0, le=45.0)
    tiers: int = Field(1, ge=1, le=4)
    sponge_flavor: str = "Vanille de Madagascar"
    frosting_color: str = "Butter Cream"
    accessories: Optional[List[Dict[str, Any]]] = []
    fulfillment_type: str = "DELIVERY"
    address: Optional[str] = None
    dest_lat: Optional[float] = None
    dest_lng: Optional[float] = None
    distance_km: Optional[float] = None
    voucher_code: Optional[str] = None


@router.post("/pricing/calculate", response_model=ApiResponse)
def calculate_dynamic_pricing(req: PricingCalculateRequest):
    """
    Task #19: 5-Part Dynamic Pricing Engine
    Calculates instant order price:
      giá đơn = giá cốt bánh gốc + phụ phí số tầng + phụ phí màu kem nghệ thuật + tiền phụ kiện + phí ship Google Maps
    """
    discount_pct = 0.0
    if req.voucher_code:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT discount_pct FROM vouchers 
                    WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;
                """, (req.voucher_code,))
                v = cur.fetchone()
                if v:
                    discount_pct = float(v["discount_pct"])

    pricing_result = PricingCalculationService.calculate_5part_dynamic_pricing(
        diameter_cm=req.diameter_cm,
        tiers=req.tiers,
        sponge_flavor=req.sponge_flavor,
        frosting_color=req.frosting_color,
        accessories_items=req.accessories,
        fulfillment_type=req.fulfillment_type,
        address=req.address,
        dest_lat=req.dest_lat,
        dest_lng=req.dest_lng,
        distance_km=req.distance_km,
        discount_pct=discount_pct,
        voucher_code=req.voucher_code
    )
    return ApiResponse.success(data=pricing_result, message="5-part dynamic pricing computed successfully")


@router.get("/approvals/pending", response_model=ApiResponse)
def get_pending_approvals(user: dict = Depends(sales_guard)):
    """Retrieve orders waiting for Sales feasibility review and production approval."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT o.order_id, o.order_code, o.grand_total, o.cake_revenue, o.order_status, 
                       o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.created_at, 
                       o.blueprint_id,
                       u.full_name as customer_name, u.phone as customer_phone,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                WHERE o.order_status = 'PAID_PENDING_APPROVAL'
                ORDER BY o.created_at DESC;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["order_id"] = str(r["order_id"])
                if r.get("blueprint_id"):
                    r["blueprint_id"] = str(r["blueprint_id"])
                r["grand_total"] = float(r["grand_total"])
                r["cake_revenue"] = float(r["cake_revenue"])
                if r.get("diameter_cm") is not None:
                    r["diameter_cm"] = float(r["diameter_cm"])
    return ApiResponse.success(data=rows, message="Danh sách đơn hàng chờ duyệt sản xuất")


@router.post("/approvals/action", response_model=ApiResponse)
def approve_or_reject_order(req: OrderApprovalRequest, user: dict = Depends(sales_guard)):
    """Sales Staff approves order into production, creating the Single Work Order Production Task."""
    staff_id = user["sub"]
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT order_status FROM orders WHERE order_id = %s", (req.order_id,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Không tìm thấy đơn hàng")

            if req.approved:
                # 1. Update order state to APPROVED_FOR_PRODUCTION
                cur.execute("""
                    UPDATE orders 
                    SET order_status = 'APPROVED_FOR_PRODUCTION', approved_by_id = %s, updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s;
                """, (staff_id, req.order_id))

                # 2. Spawn Production Task for Kitchen station (1:1 Single Work Order)
                cur.execute("""
                    INSERT INTO production_tasks (order_id, station_type, task_status)
                    VALUES (%s, 'KITCHEN', 'PENDING')
                    ON CONFLICT (order_id) DO NOTHING;
                """, (req.order_id,))

                msg = "Đã duyệt đơn hàng thành công! Lệnh nướng cốt đã được chuyển vào trạm Bếp."
            else:
                cur.execute("""
                    UPDATE orders 
                    SET order_status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s;
                """, (req.order_id,))
                msg = f"Đã từ chối đơn hàng. Lý do: {req.rejection_reason}"

    return ApiResponse.success(message=msg)
