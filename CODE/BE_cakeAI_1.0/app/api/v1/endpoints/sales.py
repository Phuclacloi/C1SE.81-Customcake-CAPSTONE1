from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.core.database import get_db
from app.core.security import require_role
from app.schemas import ApiResponse, OrderApprovalRequest

router = APIRouter()
sales_guard = require_role(["SALES", "ADMIN"])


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
