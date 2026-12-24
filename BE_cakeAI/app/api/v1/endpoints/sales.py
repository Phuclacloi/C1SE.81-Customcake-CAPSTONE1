from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, UploadFile, File, Query, status
from datetime import date, datetime, timezone
from uuid import UUID
import json
import time
import uuid
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from app.core.database import get_db
from app.core.security import require_role
from app.schemas import ApiResponse, OrderApprovalRequest
from app.services.mail_service import MailService
from app.services.pricing_service import PricingCalculationService, log_system_audit, VN_TZ
from app.services.recommendation_service import index_single_cake_embedding

sales_guard = require_role(["SALES", "ADMIN"])
router = APIRouter(dependencies=[Depends(sales_guard)])


def _to_vn_dt(dt: Optional[datetime]) -> Optional[datetime]:
    if not dt:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc).astimezone(VN_TZ)
    return dt.astimezone(VN_TZ)


def _restore_ready_to_eat_stock(cur, order_id_str: str) -> None:
    """Atomically restore showcase daily_stock when a READY_TO_EAT order is rejected/cancelled."""
    cur.execute(
        """
        UPDATE cakes c
        SET daily_stock = c.daily_stock + oi.quantity
        FROM order_items oi
        WHERE oi.order_id = %s::uuid
          AND oi.cake_id = c.cake_id
          AND COALESCE(oi.item_fulfillment_type, 'PRE_ORDER') = 'READY_TO_EAT';
        """,
        (str(order_id_str),),
    )


def _ensure_payments_refund_constraint(cur) -> None:
    """Idempotently allow 'REFUNDED' in payments.pay_status CHECK constraint."""
    try:
        cur.execute("SAVEPOINT sp_pay_status_chk;")
        cur.execute(
            """
            SELECT pg_get_constraintdef(c.oid) AS def
            FROM pg_constraint c
            JOIN pg_class t ON c.conrelid = t.oid
            WHERE t.relname = 'payments' AND c.conname = 'payments_pay_status_check'
            LIMIT 1;
            """
        )
        row = cur.fetchone()
        cdef = str((row or {}).get("def") or "")
        if "REFUNDED" not in cdef:
            cur.execute("ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_pay_status_check;")
            cur.execute(
                """
                ALTER TABLE payments ADD CONSTRAINT payments_pay_status_check CHECK (
                    pay_status IN ('PENDING', 'UNPAID', 'SUCCESS', 'PAID', 'FAILED', 'REFUNDED')
                );
                """
            )
        cur.execute("RELEASE SAVEPOINT sp_pay_status_chk;")
    except Exception:
        cur.execute("ROLLBACK TO SAVEPOINT sp_pay_status_chk;")


def _refund_order_payments(cur, order_id_str: str) -> float:
    """Mark any settled payments for a rejected order as REFUNDED and void pending rows."""
    _ensure_payments_refund_constraint(cur)
    cur.execute(
        """
        SELECT COALESCE(SUM(amount), 0) AS paid_sum
        FROM payments
        WHERE order_id = %s::uuid AND pay_status IN ('SUCCESS', 'PAID');
        """,
        (str(order_id_str),),
    )
    row = cur.fetchone()
    refunded_amt = float((row or {}).get("paid_sum") or 0.0)
    if refunded_amt > 0:
        cur.execute(
            """
            UPDATE payments
            SET pay_status = 'REFUNDED'
            WHERE order_id = %s::uuid AND pay_status IN ('SUCCESS', 'PAID');
            """,
            (str(order_id_str),),
        )
    cur.execute(
        """
        UPDATE payments
        SET pay_status = 'FAILED'
        WHERE order_id = %s::uuid AND pay_status IN ('PENDING', 'UNPAID');
        """,
        (str(order_id_str),),
    )
    return refunded_amt


def _resolve_payment_summary(
    order_status: Optional[str],
    raw_pay_status: Optional[str],
    raw_pay_method: Optional[str],
    sepay_tx_id: Optional[str],
    grand_total: float,
) -> Dict[str, Any]:
    """Normalize payment method, settlement state, and COD due amount across Sales views."""
    st_upper = str(order_status or "").upper().strip()
    p_stat = str(raw_pay_status or "").upper().strip()
    p_meth = str(raw_pay_method or "").upper().strip()
    tx_str = str(sepay_tx_id or "").strip()
    has_sepay_tx = bool(tx_str) and not tx_str.upper().startswith("COD-")
    is_explicit_cod = p_meth in ("COD", "CASH", "COD_SALES_CHECKOUT")
    is_vietqr = ("VIETQR" in p_meth) or ("SEPAY" in p_meth) or has_sepay_tx or (not is_explicit_cod)

    if p_stat == "REFUNDED":
        return {
            "pay_method": "VIETQR" if is_vietqr else (p_meth or "COD"),
            "raw_pay_method": raw_pay_method or ("VIETQR_SEPAY" if is_vietqr else "COD"),
            "pay_status": "REFUNDED",
            "payment_status": "REFUNDED",
            "payment_state": "REFUNDED",
            "is_settled": False,
            "is_vietqr": is_vietqr,
            "cod_due": 0.0,
            "is_cod_due": False,
        }

    is_cancelled = st_upper in ("CANCELLED", "REJECTED")
    is_settled = p_stat in ("SUCCESS", "PAID") or (
        st_upper == "PAID_PENDING_APPROVAL" and not is_explicit_cod
    )
    if is_settled:
        norm_method = "VIETQR" if is_vietqr else ("CASH" if p_meth in ("CASH", "COD", "COD_SALES_CHECKOUT", "") else p_meth)
        return {
            "pay_method": norm_method,
            "raw_pay_method": raw_pay_method or ("VIETQR_SEPAY" if is_vietqr else "CASH"),
            "pay_status": p_stat if p_stat in ("SUCCESS", "PAID") else "SUCCESS",
            "payment_status": "PAID",
            "payment_state": "PAID_VIETQR" if is_vietqr else "PAID_CASH",
            "is_settled": True,
            "is_vietqr": is_vietqr,
            "cod_due": 0.0,
            "is_cod_due": False,
        }

    cod_due = 0.0 if (is_cancelled or is_vietqr) else float(grand_total or 0.0)
    norm_method = "COD" if is_explicit_cod else "VIETQR"
    return {
        "pay_method": norm_method,
        "raw_pay_method": raw_pay_method or ("COD" if is_explicit_cod else "VIETQR_SEPAY"),
        "pay_status": p_stat or "PENDING",
        "payment_status": "CANCELLED" if is_cancelled else (p_stat or "PENDING"),
        "payment_state": "COD_PENDING" if is_explicit_cod else "VIETQR_PENDING",
        "is_settled": False,
        "is_vietqr": is_vietqr,
        "cod_due": cod_due,
        "is_cod_due": cod_due > 0,
    }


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
    discount_pct = 0.0
    if req.voucher_code:
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT discount_pct FROM vouchers 
                    WHERE UPPER(code) = UPPER(%s) AND is_active = TRUE AND valid_until > CURRENT_TIMESTAMP;
                    """,
                    (req.voucher_code,),
                )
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
        voucher_code=req.voucher_code,
    )
    return ApiResponse.success(data=pricing_result, message="5-part dynamic pricing computed successfully")


@router.get("/dashboard/overview", response_model=ApiResponse)
def get_sales_dashboard_overview():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT COUNT(*) as c
                FROM orders o
                LEFT JOIN LATERAL (
                    SELECT p1.pay_method
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY p1.created_at DESC
                    LIMIT 1
                ) p ON true
                WHERE (o.order_status = 'PAID_PENDING_APPROVAL' OR (o.order_status = 'SUBMITTED' AND (p.pay_method = 'COD' OR o.blueprint_id IS NOT NULL OR o.created_at >= '2026-11-12 00:00:00+07')));
            """)
            pending_count = int(cur.fetchone()["c"])

            cur.execute(
                """
                SELECT
                    COUNT(*) FILTER (
                        WHERE DATE(due_time AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                          AND order_status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED', 'DELIVERED')
                    ) as due_today,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY')
                    ) as ready_for_handoff,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')
                          AND DATE(updated_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ) as dispatched_today
                FROM orders;
                """
            )
            deliv_row = cur.fetchone()
            today_deliveries = int(deliv_row["due_today"] or 0)
            ready_for_handoff = int(deliv_row["ready_for_handoff"] or 0)
            dispatched_today = int(deliv_row["dispatched_today"] or 0)

            cur.execute(
                """
                SELECT
                    COUNT(o.order_id) as total_count,
                    COALESCE(SUM(o.grand_total), 0) as total_amount,
                    COUNT(o.order_id) FILTER (
                        WHERE o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY')
                    ) as handoff_count,
                    COALESCE(SUM(o.grand_total) FILTER (
                        WHERE o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY')
                    ), 0) as handoff_amount
                FROM orders o
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND NOT EXISTS (
                    SELECT 1 FROM payments ps WHERE ps.order_id = o.order_id AND ps.pay_status IN ('SUCCESS', 'PAID', 'REFUNDED')
                  )
                  AND NOT EXISTS (
                    SELECT 1 FROM payments pv
                    WHERE pv.order_id = o.order_id
                      AND (UPPER(COALESCE(pv.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(pv.pay_method, '')) LIKE '%SEPAY%')
                  )
                AND (
                    o.order_status IN ('APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING', 'READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY')
                    OR (o.order_status = 'SUBMITTED' AND EXISTS (
                        SELECT 1 FROM payments pc WHERE pc.order_id = o.order_id AND pc.pay_method = 'COD' AND pc.pay_status = 'PENDING'
                    ))
                );
                """
            )
            cod_row = cur.fetchone()
            cod_count = int(cod_row["total_count"] or 0)
            cod_total = float(cod_row["total_amount"] or 0)
            handoff_cod_count = int(cod_row["handoff_count"] or 0)
            handoff_cod_total = float(cod_row["handoff_amount"] or 0)

            cur.execute(
                """
                SELECT
                    COALESCE(SUM(p.amount) FILTER (
                        WHERE DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ), 0) as today_total,
                    COUNT(*) FILTER (
                        WHERE DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ) as today_orders,
                    COALESCE(SUM(p.amount), 0) as all_time_total
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED');
                """
            )
            sales_row = cur.fetchone()
            daily_sales = float(sales_row["today_total"] or 0)
            daily_orders_count = int(sales_row["today_orders"] or 0)
            all_time_sales = float(sales_row["all_time_total"] or 0)

            cur.execute(
                """
                SELECT o.order_id, o.order_code, o.grand_total, o.order_status, 
                       o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.created_at, 
                       COALESCE(u.full_name, 'Atelier Patron') as customer_name, 
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       COALESCE(b.sponge_flavor, 'Artisan Vanilla') as flavor,
                       COALESCE(b.frosting_color, 'Pastel Cream') as frosting_color,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as concept_img_url,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Personalized Artisanal Cake') as ai_prompt,
                       b.canvas_data,
                       p.pay_method, p.pay_status, p.sepay_tx_id
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT oi1.cake_id, oi1.cake_name, oi1.image_url
                    FROM order_items oi1
                    WHERE oi1.order_id = o.order_id
                    ORDER BY oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN LATERAL (
                    SELECT p1.pay_method, p1.pay_status, p1.sepay_tx_id
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY CASE WHEN p1.pay_status IN ('SUCCESS', 'PAID') THEN 0 ELSE 1 END, p1.created_at DESC
                    LIMIT 1
                ) p ON true
                WHERE (o.order_status = 'PAID_PENDING_APPROVAL' OR (o.order_status = 'SUBMITTED' AND (p.pay_method = 'COD' OR o.blueprint_id IS NOT NULL OR o.created_at >= '2026-11-12 00:00:00+07')))
                ORDER BY o.created_at DESC
                LIMIT 10;
                """
            )
            priority_orders = cur.fetchall()
            for o in priority_orders:
                o["order_id"] = str(o["order_id"])
                o["grand_total"] = float(o["grand_total"])
                ps = _resolve_payment_summary(
                    o.get("order_status"),
                    o.get("pay_status"),
                    o.get("pay_method"),
                    o.get("sepay_tx_id"),
                    o["grand_total"],
                )
                o["pay_method"] = ps["pay_method"]
                o["pay_status"] = ps["pay_status"]
                o["payment_status"] = ps["payment_status"]
                o["is_cod"] = ps["is_cod_due"]
                o["cod_due"] = ps["cod_due"]
                o["is_cod_due"] = ps["is_cod_due"]

    return ApiResponse.success(
        data={
            "pending_review_count": pending_count,
            "today_deliveries_count": today_deliveries,
            "ready_for_handoff_count": ready_for_handoff,
            "dispatched_today_count": dispatched_today,
            "awaiting_cod_invoices": cod_count,
            "awaiting_cod_total": cod_total,
            "handoff_cod_invoices": handoff_cod_count,
            "handoff_cod_total": handoff_cod_total,
            "daily_sales_total": daily_sales,
            "daily_orders_count": daily_orders_count,
            "all_time_sales_total": all_time_sales,
            "priority_orders": priority_orders,
        },
        message="Sales dashboard overview loaded successfully",
    )



@router.get("/orders", response_model=ApiResponse)
def get_sales_orders(
    status: Optional[str] = Query(None),
    user: Optional[dict] = Depends(sales_guard)
):
    """
    Sales Staff (NV-BH) Queue of orders.
    Supports filtering by status (e.g. status=PENDING_APPROVAL or status=PAID_PENDING_APPROVAL).
    Returns complete order, custom cake design specs, ai_prompt, and customer details.
    """
    with get_db() as conn:
        with conn.cursor() as cur:
            query = """
                SELECT o.order_id, o.order_code, o.grand_total, o.cake_revenue, o.order_status, 
                       o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.created_at, 
                       o.blueprint_id,
                       u.full_name as customer_name, u.phone as customer_phone, u.email as customer_email,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data,
                       s.prompt_text as ai_prompt, s.concept_img_url,
                       p.pay_status, p.pay_method
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT p1.pay_status, p1.pay_method, p1.sepay_tx_id
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY CASE WHEN p1.pay_status IN ('SUCCESS', 'PAID') THEN 0 ELSE 1 END, p1.created_at DESC
                    LIMIT 1
                ) p ON true
            """
            params = []
            if status:
                st = status.upper().strip()
                if st in ["PENDING_APPROVAL", "PAID_PENDING_APPROVAL"]:
                    query += " WHERE (o.order_status = 'PAID_PENDING_APPROVAL' OR (o.order_status = 'SUBMITTED' AND (p.pay_method = 'COD' OR o.blueprint_id IS NOT NULL OR o.created_at >= '2026-11-12 00:00:00+07')))"
                elif st in ["SUBMITTED", "PENDING_PAYMENT"]:
                    query += " WHERE o.order_status IN ('SUBMITTED', 'PENDING_PAYMENT')"
                else:
                    query += " WHERE o.order_status = %s"
                    params.append(st)
            else:
                query += " WHERE o.order_status IN ('PAID_PENDING_APPROVAL', 'SUBMITTED', 'PENDING_PAYMENT', 'APPROVED_FOR_PRODUCTION')"
            
            query += " ORDER BY o.created_at DESC;"
            cur.execute(query, tuple(params))
            rows = cur.fetchall()

            output = []
            for r in rows:
                c_data = {}
                if r.get("canvas_data"):
                    try:
                        c_data = json.loads(r["canvas_data"]) if isinstance(r["canvas_data"], str) else r["canvas_data"]
                    except Exception:
                        pass
                ps = _resolve_payment_summary(
                    r.get("order_status"),
                    r.get("pay_status"),
                    r.get("pay_method"),
                    r.get("sepay_tx_id"),
                    float(r["grand_total"] or 0),
                )
                
                output.append({
                    "order_id": str(r["order_id"]),
                    "order_number": r["order_code"],
                    "order_code": r["order_code"],
                    "status": r["order_status"],
                    "order_status": r["order_status"],
                    "payment_status": ps["payment_status"],
                    "pay_status": ps["pay_status"],
                    "pay_method": ps["pay_method"],
                    "cod_due": ps["cod_due"],
                    "is_cod_due": ps["is_cod_due"],
                    "cake_design_id": str(r["blueprint_id"]) if r.get("blueprint_id") else None,
                    "blueprint_id": str(r["blueprint_id"]) if r.get("blueprint_id") else None,
                    "ai_prompt": r.get("ai_prompt") or c_data.get("prompt_text") or "",
                    "concept_image_url": r.get("concept_img_url") or c_data.get("concept_img_url") or "",
                    "custom_specs": {
                        "occasion": c_data.get("occasion") or "Celebration & Party",
                        "sponge_flavor": r.get("sponge_flavor") or "Vanille de Madagascar",
                        "frosting_color": r.get("frosting_color") or None,
                        "frosting_type": r.get("frosting_color") or None,
                        "lettering_text": c_data.get("lettering_text") or "",
                        "inscription_text": c_data.get("lettering_text") or "",
                        "tiers": r.get("tiers") or 1,
                        "size_cm": float(r["diameter_cm"]) if r.get("diameter_cm") is not None else 20.0,
                        "diameter_cm": float(r["diameter_cm"]) if r.get("diameter_cm") is not None else 20.0,
                    },
                    "grand_total": float(r["grand_total"]),
                    "customer_name": r.get("customer_name") or "Valued Patron",
                    "customer_phone": r.get("customer_phone") or "",
                    "created_at": r["created_at"].isoformat() if r.get("created_at") else None
                })
    return ApiResponse.success(data=output, message="Sales orders queue loaded successfully")


@router.get("/approvals/pending", response_model=ApiResponse)
def get_pending_approvals(user: dict = Depends(sales_guard)):
    """Retrieve orders waiting for Sales feasibility review and production approval."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT o.order_id, o.order_code, o.grand_total, o.cake_revenue, o.order_status, 
                       o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.created_at, 
                       o.blueprint_id, o.order_flow_type,
                       u.full_name as customer_name, u.phone as customer_phone,
                       b.diameter_cm, b.tiers, b.sponge_flavor,
                       COALESCE(b.frosting_color, oi.frosting_color) as frosting_color,
                       b.canvas_data,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as concept_img_url,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Personalized Artisanal Cake') as ai_prompt,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Personalized Artisanal Cake') as cake_name,
                       COALESCE(oi.cake_name, c.cake_name) as catalog_cake_name,
                       c.fulfillment_type as cake_fulfillment_type,
                       oi.quantity as item_quantity,
                       oi.selected_size_cm,
                       p.pay_method, p.pay_status, p.sepay_tx_id
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT oi1.cake_id, oi1.cake_name, oi1.image_url, oi1.quantity, oi1.selected_size_cm, oi1.frosting_color, oi1.lettering_text
                    FROM order_items oi1
                    WHERE oi1.order_id = o.order_id
                    ORDER BY CASE WHEN oi1.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN LATERAL (
                    SELECT p1.pay_method, p1.pay_status, p1.sepay_tx_id
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY CASE WHEN p1.pay_status IN ('SUCCESS', 'PAID') THEN 0 ELSE 1 END, p1.created_at DESC
                    LIMIT 1
                ) p ON true
                WHERE (o.order_status = 'PAID_PENDING_APPROVAL' OR (o.order_status = 'SUBMITTED' AND (p.pay_method = 'COD' OR o.blueprint_id IS NOT NULL OR o.created_at >= '2026-11-12 00:00:00+07')))
                ORDER BY o.created_at DESC;
            """)
            rows = cur.fetchall()
            order_items_by_order = {}
            if rows:
                order_ids = [str(r["order_id"]) for r in rows]
                cur.execute("""
                    SELECT oi.order_id::text as order_id, oi.cake_id, oi.quantity, oi.price_at_purchase,
                           oi.selected_size_cm, oi.frosting_color, oi.lettering_text,
                           oi.item_fulfillment_type,
                           COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisan Pastry') as cake_name,
                           COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
                           c.fulfillment_type as cake_fulfillment_type
                    FROM order_items oi
                    JOIN orders o ON o.order_id = oi.order_id
                    LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                    LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                    LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                    WHERE oi.order_id = ANY(%s::uuid[])
                    ORDER BY CASE WHEN oi.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi.order_item_id ASC;
                """, (order_ids,))
                for it in cur.fetchall():
                    oid_key = it["order_id"]
                    order_items_by_order.setdefault(oid_key, []).append({
                        "cake_id": it["cake_id"],
                        "cake_name": it["cake_name"],
                        "quantity": int(it["quantity"] or 1),
                        "price_at_purchase": float(it["price_at_purchase"]) if it.get("price_at_purchase") is not None else 0.0,
                        "selected_size_cm": float(it["selected_size_cm"]) if it.get("selected_size_cm") is not None else None,
                        "frosting_color": it.get("frosting_color"),
                        "lettering_text": it.get("lettering_text"),
                        "item_fulfillment_type": it.get("item_fulfillment_type") or it.get("cake_fulfillment_type") or "PRE_ORDER",
                        "image_url": it.get("image_url"),
                    })

            for r in rows:
                r["order_id"] = str(r["order_id"])
                if r.get("blueprint_id"):
                    r["blueprint_id"] = str(r["blueprint_id"])
                    r["cake_design_id"] = str(r["blueprint_id"])
                r["grand_total"] = float(r["grand_total"])
                r["cake_revenue"] = float(r["cake_revenue"])
                ps = _resolve_payment_summary(
                    r.get("order_status"),
                    r.get("pay_status"),
                    r.get("pay_method"),
                    r.get("sepay_tx_id"),
                    r["grand_total"],
                )
                r["pay_method"] = ps["pay_method"]
                r["pay_status"] = ps["pay_status"]
                r["payment_status"] = ps["payment_status"]
                r["is_cod"] = ps["is_cod_due"]
                r["cod_due"] = ps["cod_due"]
                r["is_cod_due"] = ps["is_cod_due"]
                if r.get("diameter_cm") is not None:
                    r["diameter_cm"] = float(r["diameter_cm"])
                if r.get("delivery_address_snapshot") and " - " in r["delivery_address_snapshot"]:
                    cand = r["delivery_address_snapshot"].split(" - ")[0].strip()
                    if cand and len(cand) < 50:
                        r["customer_name"] = cand

                row_items = order_items_by_order.get(r["order_id"], [])
                r["order_items"] = row_items
                r["item_count"] = len(row_items)
                r["total_unit_quantity"] = sum(it["quantity"] for it in row_items) if row_items else int(r.get("item_quantity") or 1)
                
                # Intelligent specs differentiation between READY_TO_EAT and MADE_TO_ORDER
                is_ready_to_eat = (r.get("order_flow_type") == "READY_TO_EAT_ONLY") or (
                    r.get("order_flow_type") is None and r.get("cake_fulfillment_type") == "READY_TO_EAT"
                )
                r["is_ready_to_eat"] = is_ready_to_eat
                if is_ready_to_eat:
                    item_name = r.get("catalog_cake_name") or r.get("ai_prompt") or "Fresh Pâtisserie Treat"
                    if len(row_items) > 1:
                        item_name = f"{row_items[0]['cake_name']} (+{len(row_items) - 1} more item{'s' if len(row_items) > 2 else ''})"
                    r["ai_prompt"] = item_name
                    qty = r["total_unit_quantity"]
                    r["custom_specs"] = {
                        "Category": "Showcase Ready Pastry",
                        "Quantity": f"{qty} pack(s)",
                        "Fulfillment": "Fast Pack & Handoff"
                    }
                else:
                    cake_title = r.get("catalog_cake_name") or r.get("ai_prompt") or "Personalized Artisanal Cake"
                    if len(row_items) > 1:
                        extra_count = len(row_items) - 1
                        cake_title = f"{cake_title} (+{extra_count} more item{'s' if extra_count > 1 else ''})"
                    r["ai_prompt"] = cake_title
                    size_val = r.get("diameter_cm") or r.get("selected_size_cm") or 16
                    tiers_val = r.get("tiers") or 1
                    sponge_val = r.get("sponge_flavor") or "Artisanal Sponge"
                    if r.get("blueprint_id") or r.get("frosting_color"):
                        r["custom_specs"] = {
                            "Size": f"{size_val}cm ({tiers_val} Tier)",
                            "Sponge": sponge_val,
                            "Frosting": r.get("frosting_color") or "Butter Cream"
                        }
                    else:
                        r["custom_specs"] = {
                            "Size": f"{size_val}cm ({tiers_val} Tier)",
                            "Recipe": "Standard Catalog Recipe"
                        }
    return ApiResponse.success(data=rows, message="Pending production approval orders retrieved")


@router.post("/approvals/action", response_model=ApiResponse)
def approve_or_reject_order(req: OrderApprovalRequest, user: dict = Depends(sales_guard)):
    staff_id = user["sub"]
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, order_status, order_flow_type, fulfillment_type, user_id 
                FROM orders WHERE order_id = %s;
            """, (req.order_id,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message="Order not found")

            if req.approved:
                flow_type = order.get("order_flow_type") or "BESPOKE_PREORDER"
                f_type = order.get("fulfillment_type") or "DELIVERY"
                is_pickup = "PICKUP" in f_type.upper()
                if flow_type == "READY_TO_EAT_ONLY":
                    target_status = "READY_FOR_HANDOFF"
                    cur.execute("""
                        UPDATE orders 
                        SET order_status = %s, approved_by_id = %s, updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                    """, (target_status, staff_id, req.order_id))

                    msg = "Ready-to-eat showcase order approved and transitioned directly to Ready for Handoff. No kitchen or decorator tasks created."
                else:
                    cur.execute("""
                        UPDATE orders 
                        SET order_status = 'APPROVED_FOR_PRODUCTION', approved_by_id = %s, updated_at = CURRENT_TIMESTAMP
                        WHERE order_id = %s;
                    """, (staff_id, req.order_id))

                    cur.execute("""
                        INSERT INTO production_tasks (order_id, station_type, task_status)
                        VALUES (%s, 'KITCHEN', 'PENDING')
                        ON CONFLICT (order_id) DO UPDATE SET station_type = 'KITCHEN', task_status = 'PENDING';
                    """, (req.order_id,))

                    msg = "Order approved for production and dispatched to Pastry Kitchen."
            else:
                previous_status = (order.get("order_status") or "").upper()
                cur.execute("""
                    UPDATE orders 
                    SET order_status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s;
                """, (req.order_id,))

                refunded_amt = _refund_order_payments(cur, req.order_id)

                if previous_status != "CANCELLED":
                    _restore_ready_to_eat_stock(cur, req.order_id)

                if order.get("user_id"):
                    cur.execute(
                        """
                        INSERT INTO notifications (user_id, title, message, type, link_url)
                        VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                        """,
                        (
                            order["user_id"],
                            f"Order #{order['order_code']} Cancelled & Refunded",
                            f"Your order #{order['order_code']} was declined ({req.rejection_reason})."
                            + (f" A full refund of {refunded_amt:,.0f} VND has been issued." if refunded_amt > 0 else ""),
                            f"/track?code={order['order_code']}",
                        ),
                    )

                msg = (
                    f"Order declined and {refunded_amt:,.0f} VND refunded. Reason: {req.rejection_reason}"
                    if refunded_amt > 0
                    else f"Order declined. Reason: {req.rejection_reason}"
                )

    if not req.approved:
        log_system_audit(
            actor_name=user.get("full_name") or user.get("email") or "Sales Staff",
            actor_role="SALES",
            action_category="PAYMENT_REFUND" if refunded_amt > 0 else "ORDER_APPROVAL",
            action_title="Order Rejected & Payment Refunded" if refunded_amt > 0 else "Order Rejected",
            target_ref=f"Order #{order['order_code']}",
            details=f"Order #{order['order_code']} rejected via approvals action. Reason: {req.rejection_reason}. Refunded: {refunded_amt:,.0f} VND.",
            severity="WARNING",
        )

    if req.approved:
        flow_t = order.get("order_flow_type") or "BESPOKE_PREORDER"
        MailService.dispatch_order_email_async(
            order_code=order["order_code"],
            stage_key="SHOWCASE_READY" if flow_t == "READY_TO_EAT_ONLY" else "APPROVED_FOR_PRODUCTION",
        )
    else:
        MailService.dispatch_order_email_async(
            order_code=order["order_code"],
            stage_key="CANCELLED",
            note=req.rejection_reason,
        )

    return ApiResponse.success(message=msg)


@router.get("/capacity-check", response_model=ApiResponse)
@router.get("/capacity", response_model=ApiResponse)
def check_capacity(date_str: Optional[str] = Query(None, alias="date")):
    if not date_str:
        target_date = date.today()
    else:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            target_date = date.today()

    capacity_data = PricingCalculationService.check_workshop_capacity(target_date)
    return ApiResponse.success(data=capacity_data, message=capacity_data["message"])


@router.get("/orders/{order_id}", response_model=ApiResponse)
def get_order_detail(order_id: str, user: dict = Depends(sales_guard)):
    with get_db() as conn:
        with conn.cursor() as cur:
            is_uuid = False
            try:
                UUID(order_id)
                is_uuid = True
            except ValueError:
                is_uuid = False

            query = """
                SELECT o.order_id, o.order_code, o.grand_total, o.cake_revenue, o.shipping_fee, o.discount_amount,
                       o.order_status, o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.order_flow_type, o.blueprint_id,
                       o.created_at, u.full_name as customer_name, u.phone as customer_phone, u.email as customer_email,
                       COALESCE(oi.selected_size_cm, b.diameter_cm, 16.0) as diameter_cm,
                       COALESCE(b.tiers, 1) as tiers,
                       COALESCE(b.sponge_flavor, 'Vanille de Madagascar') as sponge_flavor,
                       COALESCE(b.frosting_color, oi.frosting_color) as frosting_color,
                       b.canvas_data,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as concept_img_url,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Bespoke Custom Cake') as cake_name,
                       s.prompt_text as ai_prompt,
                       oi.lettering_text,
                       p.pay_method, p.pay_status, p.sepay_tx_id
                FROM orders o
                JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT oi1.cake_id, oi1.cake_name, oi1.image_url, oi1.selected_size_cm, oi1.frosting_color, oi1.lettering_text
                    FROM order_items oi1
                    WHERE oi1.order_id = o.order_id
                    ORDER BY CASE WHEN oi1.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN LATERAL (
                    SELECT pay_method, pay_status, sepay_tx_id
                    FROM payments
                    WHERE order_id = o.order_id
                    ORDER BY CASE WHEN pay_status IN ('SUCCESS', 'PAID') THEN 0 ELSE 1 END, created_at DESC
                    LIMIT 1
                ) p ON true
            """
            if is_uuid:
                query += " WHERE o.order_id = %s::uuid LIMIT 1;"
            else:
                query += " WHERE o.order_code = %s LIMIT 1;"

            cur.execute(query, (order_id,))
            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="Order not found")

            order["order_id"] = str(order["order_id"])
            if order.get("blueprint_id"):
                order["blueprint_id"] = str(order["blueprint_id"])
            order["grand_total"] = float(order["grand_total"])
            order["cake_revenue"] = float(order["cake_revenue"])
            order["shipping_fee"] = float(order["shipping_fee"])
            if order.get("discount_amount") is not None:
                order["discount_amount"] = float(order["discount_amount"])
            if order.get("diameter_cm") is not None:
                order["diameter_cm"] = float(order["diameter_cm"])

            ps_detail = _resolve_payment_summary(
                order.get("order_status"),
                order.get("pay_status"),
                order.get("pay_method"),
                order.get("sepay_tx_id"),
                order["grand_total"],
            )
            order["pay_method"] = ps_detail["pay_method"]
            order["raw_pay_method"] = ps_detail["raw_pay_method"]
            order["pay_status"] = ps_detail["pay_status"]
            order["payment_status"] = ps_detail["payment_status"]
            order["payment_state"] = ps_detail["payment_state"]
            order["cod_due"] = ps_detail["cod_due"]
            order["is_cod_due"] = ps_detail["is_cod_due"]
            order["is_prepaid"] = ps_detail["is_settled"]
            order["is_cod"] = ps_detail["is_cod_due"]
            
            # Fetch all individual order items
            cur.execute("""
                SELECT oi.order_item_id, oi.cake_id, oi.quantity, oi.price_at_purchase,
                       oi.selected_size_cm, oi.frosting_color, oi.lettering_text,
                       oi.item_fulfillment_type,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisan Pastry') as cake_name,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
                       c.fulfillment_type,
                       (
                           o.blueprint_id IS NOT NULL
                           AND COALESCE(oi.item_fulfillment_type, c.fulfillment_type) <> 'READY_TO_EAT'
                           AND (
                               (s.concept_img_url IS NOT NULL AND oi.image_url = s.concept_img_url)
                               OR c.cake_name IS NULL
                               OR (oi.cake_name IS NOT NULL AND oi.cake_name <> c.cake_name)
                           )
                       ) as is_custom
                FROM order_items oi
                JOIN orders o ON o.order_id = oi.order_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                WHERE oi.order_id = %s::uuid
                ORDER BY CASE WHEN oi.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi.order_item_id ASC;
            """, (order["order_id"],))
            items = cur.fetchall()
            order_items_list = []
            for it in items:
                it["order_item_id"] = str(it["order_item_id"])
                if it.get("cake_id"):
                    it["cake_id"] = str(it["cake_id"])
                it["price_at_purchase"] = float(it["price_at_purchase"])
                if it.get("selected_size_cm"):
                    it["selected_size_cm"] = float(it["selected_size_cm"])
                order_items_list.append(it)
            order["order_items"] = order_items_list

            # Clean up recipient and clean delivery address (prevent duplicates)
            raw_addr = order.get("delivery_address_snapshot") or ""
            if " - " in raw_addr:
                parts = raw_addr.split(" - ", 1)
                cand = parts[0].strip()
                if cand and len(cand) < 50:
                    order["customer_name"] = cand
                pure_addr = parts[1]
            else:
                pure_addr = raw_addr

            if "(Phone:" in pure_addr:
                pure_addr = pure_addr.split("(Phone:")[0].strip()

            addr_segs = [s.strip() for s in pure_addr.split(",") if s.strip()]
            deduped_segs = []
            for s in addr_segs:
                if not deduped_segs or s.lower() != deduped_segs[-1].lower():
                    deduped_segs.append(s)
            order["clean_delivery_address"] = ", ".join(deduped_segs) if deduped_segs else pure_addr

            # Intelligent Ready-to-Eat vs Made-to-Order flag
            is_rte = (order.get("order_flow_type") == "READY_TO_EAT_ONLY") or (
                bool(order_items_list) and all(it.get("item_fulfillment_type") == "READY_TO_EAT" for it in order_items_list)
            )
            order["is_ready_to_eat"] = is_rte
            if is_rte:
                order["sponge_flavor"] = None
                order["tiers"] = None
                order["diameter_cm"] = None
                order["frosting_color"] = None
                order["lettering_text"] = None
                # If there are items, use first item image as primary
                if order_items_list and order_items_list[0].get("image_url"):
                    order["image_url"] = order_items_list[0]["image_url"]
                    order["concept_img_url"] = order_items_list[0]["image_url"]
                    order["cake_name"] = ", ".join([f"{it['quantity']}x {it['cake_name']}" for it in order_items_list])
            else:
                # Bespoke custom or catalog pre-order cake
                if order_items_list and order_items_list[0].get("image_url"):
                    order["image_url"] = order_items_list[0]["image_url"]
                    order["concept_img_url"] = order_items_list[0]["image_url"]
                if order_items_list and order_items_list[0].get("cake_name"):
                    order["cake_name"] = order_items_list[0]["cake_name"]
    return ApiResponse.success(data=order, message="Order details retrieved")


@router.post("/orders/{order_id}/approve", response_model=ApiResponse)
def approve_order_by_id(order_id: str, user: dict = Depends(sales_guard)):
    staff_id = user.get("sub") or user.get("user_id") or "8bb4b143-cc99-47ef-a0a2-419a6db1abb0"
    staff_name = "Ta Quoc Thong"
    with get_db() as conn:
        with conn.cursor() as cur:
            is_uuid = False
            try:
                UUID(order_id)
                is_uuid = True
            except ValueError:
                is_uuid = False

            if is_uuid:
                cur.execute(
                    """
                    SELECT order_id, order_code, order_status, order_flow_type, fulfillment_type, grand_total, due_time, blueprint_id, user_id
                    FROM orders WHERE order_id = %s::uuid;
                    """,
                    (order_id,),
                )
            else:
                cur.execute(
                    """
                    SELECT order_id, order_code, order_status, order_flow_type, fulfillment_type, grand_total, due_time, blueprint_id, user_id
                    FROM orders WHERE order_code = %s;
                    """,
                    (order_id,),
                )

            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="Order not found")

            actual_order_id = str(order["order_id"])

            valid_staff_id = None
            if staff_id:
                try:
                    cur.execute("SELECT user_id, full_name FROM users WHERE user_id = %s::uuid;", (staff_id,))
                    s_row = cur.fetchone()
                    if s_row:
                        valid_staff_id = s_row["user_id"]
                        staff_name = s_row["full_name"]
                except Exception:
                    pass
            if not valid_staff_id:
                cur.execute("SELECT user_id, full_name FROM users WHERE role IN ('SALES', 'ADMIN') LIMIT 1;")
                def_row = cur.fetchone()
                if def_row:
                    valid_staff_id = def_row["user_id"]
                    staff_name = def_row["full_name"]

            flow_type = order.get("order_flow_type") or "BESPOKE_PREORDER"
            f_type = order.get("fulfillment_type") or "DELIVERY"
            is_pickup = "PICKUP" in f_type.upper()

            if flow_type == "READY_TO_EAT_ONLY":
                target_status = "READY_FOR_HANDOFF"
                cur.execute(
                    """
                    UPDATE orders
                    SET order_status = %s,
                        approved_by_id = %s,
                        due_time = COALESCE(due_time, CURRENT_DATE + TIME '18:00:00'),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s::uuid;
                    """,
                    (target_status, valid_staff_id, actual_order_id),
                )
                task_id = None

                if order.get("user_id"):
                    cur.execute(
                        """
                        INSERT INTO notifications (user_id, title, message, type, link_url)
                        VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                        """,
                        (
                            order["user_id"],
                            f"Order #{order['order_code']} Packaged & Ready for Handoff",
                            f"Sales Staff ({staff_name}) has verified your showcase items. Your order is packaged and ready for {'counter pickup' if is_pickup else 'courier dispatch'}.",
                            f"/track?code={order['order_code']}",
                        ),
                    )

                action_title = "Showcase Order Approved & Ready for Handoff"
                details_msg = f"Sales Staff {staff_name} approved Showcase Order #{order['order_code']} ({float(order['grand_total']):,.0f} VND) - packaged and ready for handoff without kitchen tickets."
                ret_station = "LOGISTICS_DISPATCH"
                user_msg = f"Order #{order['order_code']} approved and marked Ready for Handoff (showcase quick-fulfillment)."
            else:
                target_status = "APPROVED_FOR_PRODUCTION"
                cur.execute(
                    """
                    UPDATE orders
                    SET order_status = 'APPROVED_FOR_PRODUCTION',
                        approved_by_id = %s,
                        due_time = COALESCE(due_time, CURRENT_DATE + TIME '18:00:00'),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s::uuid;
                    """,
                    (valid_staff_id, actual_order_id),
                )

                cur.execute(
                    """
                    INSERT INTO production_tasks (order_id, station_type, task_status)
                    VALUES (%s::uuid, 'KITCHEN', 'PENDING')
                    ON CONFLICT (order_id) DO UPDATE SET station_type = 'KITCHEN', task_status = 'PENDING'
                    RETURNING production_task_id;
                    """,
                    (actual_order_id,),
                )
                task = cur.fetchone()
                task_id = str(task["production_task_id"]) if task else None

                if order.get("user_id"):
                    cur.execute(
                        """
                        INSERT INTO notifications (user_id, title, message, type, link_url)
                        VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                        """,
                        (
                            order["user_id"],
                            f"Order #{order['order_code']} Approved for Production",
                            f"Sales Staff ({staff_name}) has verified your cake specifications and dispatched Order #{order['order_code']} to the Pastry Kitchen (NV-BEP).",
                            f"/track?code={order['order_code']}",
                        ),
                    )

                action_title = "Custom Order Approved for Production"
                details_msg = f"Sales Staff {staff_name} approved Order #{order['order_code']} ({float(order['grand_total']):,.0f} VND) and dispatched ticket {task_id} to Kitchen station."
                ret_station = "KITCHEN"
                user_msg = f"Order #{order['order_code']} approved and dispatched to Kitchen station."

    log_system_audit(
        actor_name=staff_name,
        actor_role="SALES",
        action_category="ORDER_APPROVAL",
        action_title=action_title,
        target_ref=f"Order #{order['order_code']}",
        details=details_msg,
        severity="SUCCESS",
    )

    MailService.dispatch_order_email_async(
        order_code=order["order_code"],
        stage_key="SHOWCASE_READY" if flow_type == "READY_TO_EAT_ONLY" else "APPROVED_FOR_PRODUCTION",
        actor_name=staff_name,
    )

    return ApiResponse.success(
        data={
            "order_id": actual_order_id,
            "order_code": order["order_code"],
            "production_task_id": task_id,
            "order_status": target_status,
            "order_flow_type": flow_type,
            "next_station": ret_station,
        },
        message=user_msg,
    )


class OrderClarifyRequest(BaseModel):
    reason: Optional[str] = "Needs Lettering Shortening"


@router.post("/orders/{order_id}/clarify", response_model=ApiResponse)
def clarify_order_by_id(order_id: str, body: Optional[OrderClarifyRequest] = None, user: dict = Depends(sales_guard)):
    reason = body.reason if body and body.reason else "Needs Lettering Shortening"
    import re
    with get_db() as conn:
        with conn.cursor() as cur:
            is_uuid = False
            try:
                UUID(order_id)
                is_uuid = True
            except ValueError:
                is_uuid = False

            if is_uuid:
                cur.execute("SELECT order_id, order_code, delivery_address_snapshot FROM orders WHERE order_id = %s::uuid;", (order_id,))
            else:
                cur.execute("SELECT order_id, order_code, delivery_address_snapshot FROM orders WHERE order_code = %s;", (order_id,))

            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="Order not found")

            actual_order_id = str(order["order_id"])
            current_addr = order["delivery_address_snapshot"] or ""
            cleaned_addr = re.sub(r"\s*\[CLARIFICATION_REQUIRED:[^\]]*\]", "", current_addr).strip()
            new_addr = f"{cleaned_addr} [CLARIFICATION_REQUIRED: {reason}]".strip()

            cur.execute(
                """
                UPDATE orders
                SET delivery_address_snapshot = %s,
                    order_status = 'PAID_PENDING_APPROVAL',
                    updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s::uuid;
                """,
                (new_addr, actual_order_id),
            )
            conn.commit()

    log_system_audit(
        actor_name="Ta Quoc Thong",
        actor_role="SALES",
        action_category="ORDER_APPROVAL",
        action_title="Order Flagged for Clarification",
        target_ref=f"Order #{order['order_code']}",
        details=f"Order #{order['order_code']} marked for customer clarification. Reason: {reason}",
        severity="WARNING",
    )

    MailService.dispatch_order_email_async(
        order_code=order["order_code"],
        stage_key="CLARIFICATION_NEEDED",
        note=reason,
    )

    return ApiResponse.success(
        data={"order_id": actual_order_id, "order_code": order["order_code"], "clarification_reason": reason, "order_status": "PAID_PENDING_APPROVAL"},
        message=f"Order #{order['order_code']} moved to Clarification Needed. Reason: {reason}",
    )


class OrderRejectRequest(BaseModel):
    reason: Optional[str] = "Atelier capacity constraint. Full refund issued."


@router.post("/orders/{order_id}/reject", response_model=ApiResponse)
def reject_order_by_id(order_id: str, body: Optional[OrderRejectRequest] = None, user: dict = Depends(sales_guard)):
    reason = body.reason if body and body.reason else "Atelier capacity constraint. Full refund issued."
    with get_db() as conn:
        with conn.cursor() as cur:
            is_uuid = False
            try:
                UUID(order_id)
                is_uuid = True
            except ValueError:
                is_uuid = False

            if is_uuid:
                cur.execute("SELECT order_id, order_code, order_status, user_id FROM orders WHERE order_id = %s::uuid;", (order_id,))
            else:
                cur.execute("SELECT order_id, order_code, order_status, user_id FROM orders WHERE order_code = %s;", (order_id,))

            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="Order not found")

            actual_order_id = str(order["order_id"])
            previous_status = (order.get("order_status") or "").upper()

            cur.execute(
                """
                UPDATE orders
                SET order_status = 'CANCELLED',
                    updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s::uuid;
                """,
                (actual_order_id,),
            )

            refunded_amt = _refund_order_payments(cur, actual_order_id)

            if previous_status != "CANCELLED":
                _restore_ready_to_eat_stock(cur, actual_order_id)

            if order.get("user_id"):
                cur.execute(
                    """
                    INSERT INTO notifications (user_id, title, message, type, link_url)
                    VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                    """,
                    (
                        order["user_id"],
                        f"Order #{order['order_code']} Cancelled & Refunded",
                        f"Your order #{order['order_code']} was declined ({reason})."
                        + (f" A 100% refund of {refunded_amt:,.0f} VND has been issued." if refunded_amt > 0 else " A 100% refund has been initiated."),
                        f"/track?code={order['order_code']}",
                    ),
                )

    actor_name = (user.get("full_name") or user.get("email") or "Sales Staff") if isinstance(user, dict) else "Sales Staff"
    log_system_audit(
        actor_name=actor_name,
        actor_role="SALES",
        action_category="PAYMENT_REFUND" if refunded_amt > 0 else "ORDER_APPROVAL",
        action_title="Order Rejected & Refunded" if refunded_amt > 0 else "Order Rejected",
        target_ref=f"Order #{order['order_code']}",
        details=f"Order #{order['order_code']} rejected by Sales Staff ({actor_name}). Reason: {reason}. Refunded amount: {refunded_amt:,.0f} VND.",
        severity="WARNING",
    )

    MailService.dispatch_order_email_async(
        order_code=order["order_code"],
        stage_key="CANCELLED",
        note=reason,
    )

    return ApiResponse.success(
        data={
            "order_id": actual_order_id,
            "order_code": order["order_code"],
            "order_status": "CANCELLED",
            "payment_status": "REFUNDED" if refunded_amt > 0 else "CANCELLED",
            "refunded_amount": refunded_amt,
        },
        message=f"Order #{order['order_code']} rejected" + (f" and {refunded_amt:,.0f} VND refunded." if refunded_amt > 0 else ".") + f" Reason: {reason}",
    )


@router.get("/approvals/history", response_model=ApiResponse)
def get_approvals_history(tab: Optional[str] = Query("all")):
    """Retrieve approved, clarification-needed, and rejected/refunded orders for Sales Approval tabs."""
    t_norm = (tab or "all").lower().strip()
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT o.order_id, o.order_code, o.grand_total, o.cake_revenue, o.order_status,
                       o.fulfillment_type, o.delivery_address_snapshot, o.due_time, o.created_at, o.updated_at,
                       o.blueprint_id, o.order_flow_type,
                       u.full_name as customer_name, u.phone as customer_phone,
                       b.diameter_cm, b.tiers, b.sponge_flavor,
                       COALESCE(b.frosting_color, oi.frosting_color) as frosting_color,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as concept_img_url,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisanal Cake') as ai_prompt,
                       p.pay_method, p.pay_status, p.sepay_tx_id
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT oi1.cake_id, oi1.cake_name, oi1.image_url, oi1.frosting_color
                    FROM order_items oi1
                    WHERE oi1.order_id = o.order_id
                    ORDER BY CASE WHEN oi1.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                LEFT JOIN LATERAL (
                    SELECT p1.pay_method, p1.pay_status, p1.sepay_tx_id
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY CASE WHEN p1.pay_status IN ('SUCCESS', 'PAID', 'REFUNDED') THEN 0 ELSE 1 END, p1.created_at DESC
                    LIMIT 1
                ) p ON true
                WHERE o.order_status IN (
                    'APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING', 'COMPLETED_QA',
                    'READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY',
                    'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'REJECTED',
                    'PAID_PENDING_APPROVAL'
                )
                ORDER BY o.updated_at DESC, o.created_at DESC
                LIMIT 100;
                """
            )
            rows = cur.fetchall()

    approved_list, clarification_list, rejected_list = [], [], []
    for r in rows:
        st = str(r.get("order_status") or "").upper()
        addr = str(r.get("delivery_address_snapshot") or "")
        is_clarif = "[CLARIFICATION_REQUIRED:" in addr
        ps = _resolve_payment_summary(st, r.get("pay_status"), r.get("pay_method"), r.get("sepay_tx_id"), float(r["grand_total"] or 0))
        entry = {
            "order_id": str(r["order_id"]),
            "order_code": r["order_code"],
            "order_status": st,
            "grand_total": float(r["grand_total"] or 0),
            "customer_name": r.get("customer_name") or "Atelier Patron",
            "customer_phone": r.get("customer_phone") or "",
            "ai_prompt": r.get("ai_prompt") or "Artisanal Cake",
            "concept_img_url": r.get("concept_img_url"),
            "fulfillment_type": r.get("fulfillment_type"),
            "due_time": r["due_time"].isoformat() if r.get("due_time") else None,
            "created_at": r["created_at"].isoformat() if r.get("created_at") else None,
            "updated_at": r["updated_at"].isoformat() if r.get("updated_at") else None,
            "pay_method": ps["pay_method"],
            "pay_status": ps["pay_status"],
            "payment_status": ps["payment_status"],
            "cod_due": ps["cod_due"],
            "is_cod_due": ps["is_cod_due"],
        }
        if st in ("CANCELLED", "REJECTED"):
            rejected_list.append(entry)
        elif st == "PAID_PENDING_APPROVAL" and is_clarif:
            clarification_list.append(entry)
        elif st != "PAID_PENDING_APPROVAL":
            approved_list.append(entry)

    if t_norm == "approved":
        data = approved_list
    elif t_norm == "clarification":
        data = clarification_list
    elif t_norm == "rejected":
        data = rejected_list
    else:
        data = {"approved": approved_list, "clarification": clarification_list, "rejected": rejected_list}
    return ApiResponse.success(data=data, message="Sales approvals history loaded.")



class CounterTicketItem(BaseModel):
    item_type: str = "CAKE"  # CAKE | ACCESSORY
    cake_id: Optional[str] = None
    accessory_id: Optional[str] = None
    name: Optional[str] = None
    qty: int = Field(1, ge=1)
    selected_size_cm: Optional[float] = 16.0
    lettering_text: Optional[str] = None
    unit_price: Optional[float] = None


class CounterTicketCreateRequest(BaseModel):
    items: List[CounterTicketItem]
    subtotal: Optional[float] = None
    customer_name: Optional[str] = "Walk-in Guest"
    customer_phone: Optional[str] = None
    customer_email: Optional[str] = None
    fulfillment_type: Optional[str] = "PICKUP"  # PICKUP | DELIVERY
    delivery_address: Optional[str] = None
    distance_km: Optional[float] = None
    due_time: Optional[datetime] = None
    pay_method: str = "VIETQR"
    notes: Optional[str] = ""


@router.post("/counter/ticket", response_model=ApiResponse)
def create_counter_ticket(req: CounterTicketCreateRequest):
    """
    Registers a walk-in counter ticket in PostgreSQL (`orders`, `order_items`, `payments`).
    - Mode 1 (READY_TO_EAT_ONLY): instant takeaway at counter, no customer contact required.
    - Mode 2 (BESPOKE_PREORDER / MIXED_CONSOLIDATED): requires customer name, phone,
      handoff method (PICKUP / DELIVERY + address), and scheduled due_time; dispatches to Kitchen/Decor.
    Computes authoritative server pricing matching Customer Menu (+0/+20k/+40k, 0 frosting fee)
    and shipping rules (Free pickup or >= 500k; +15,000 VND Home Delivery < 500k).
    """
    import re
    import uuid
    from decimal import Decimal
    from datetime import timedelta
    from app.services.sepay_service import SepayPaymentService

    if not req.items:
        raise HTTPException(status_code=400, detail="Counter ticket cannot be empty.")

    ticket_code = f"CAKE-POS-{uuid.uuid4().hex[:4].upper()}"
    pay_method_norm = (req.pay_method or "VIETQR").upper().strip()

    raw_cust_name = (req.customer_name or "").strip()
    cust_phone_raw = (req.customer_phone or "").strip()
    cust_phone = re.sub(r"\s+", " ", cust_phone_raw)
    phone_digits = re.sub(r"[^0-9]", "", cust_phone)
    cust_email = (req.customer_email or "").strip().lower()

    send_email_flag = False

    with get_db() as conn:
        with conn.cursor() as cur:
            computed_total = Decimal("0")
            resolved_cake_rows: List[Dict[str, Any]] = []
            resolved_acc_notes: List[str] = []
            has_preorder = False
            has_ready_to_eat = False
            requested_oven_cakes = 0

            for item in req.items:
                qty = max(1, int(item.qty or 1))
                kind = (item.item_type or "CAKE").upper().strip()

                if kind == "ACCESSORY" or item.accessory_id:
                    continue

                # CAKE item lookup
                cake_row = None
                if item.cake_id:
                    try:
                        UUID(str(item.cake_id))
                        cur.execute(
                            """
                            SELECT cake_id, cake_name, base_price, daily_stock, fulfillment_type
                            FROM cakes WHERE cake_id = %s FOR UPDATE;
                            """,
                            (str(item.cake_id),),
                        )
                        cake_row = cur.fetchone()
                    except ValueError:
                        cake_row = None
                if not cake_row and item.name:
                    cur.execute(
                        """
                        SELECT cake_id, cake_name, base_price, daily_stock, fulfillment_type
                        FROM cakes WHERE cake_name ILIKE %s LIMIT 1 FOR UPDATE;
                        """,
                        (f"%{item.name}%",),
                    )
                    cake_row = cur.fetchone()
                if not cake_row:
                    raise HTTPException(status_code=404, detail=f"Catalog cake '{item.name or item.cake_id}' not found.")

                c_type = str(cake_row.get("fulfillment_type") or "PRE_ORDER").upper()
                c_stock = int(cake_row.get("daily_stock") or 0)
                if c_type == "READY_TO_EAT":
                    if c_stock < qty:
                        raise HTTPException(
                            status_code=400,
                            detail=f"Showcase cake '{cake_row['cake_name']}' only has {c_stock} item(s) in stock today.",
                        )
                    cur.execute(
                        "UPDATE cakes SET daily_stock = GREATEST(0, daily_stock - %s) WHERE cake_id = %s;",
                        (qty, cake_row["cake_id"]),
                    )
                    has_ready_to_eat = True
                else:
                    has_preorder = True
                    requested_oven_cakes += qty

                size_cm = float(item.selected_size_cm or 16.0)
                if c_type == "READY_TO_EAT":
                    unit_price = Decimal(str(cake_row["base_price"]))
                else:
                    calc = PricingCalculationService.calculate_item_unit_price(
                        size_cm=size_cm,
                        tiers=1,
                        sponge_flavor="Vanille de Madagascar",
                        frosting_color="",
                        base_catalog_price=Decimal(str(cake_row["base_price"])),
                    )
                    unit_price = Decimal(str(calc["unit_price"]))
                computed_total += unit_price * qty
                resolved_cake_rows.append(
                    {
                        "cake_id": cake_row["cake_id"],
                        "cake_name": cake_row["cake_name"],
                        "quantity": qty,
                        "unit_price": float(unit_price),
                        "selected_size_cm": size_cm,
                        "lettering_text": (item.lettering_text or "").strip() or None,
                        "item_fulfillment_type": c_type,
                    }
                )

            if has_preorder and has_ready_to_eat:
                order_flow_type = "MIXED_CONSOLIDATED"
            elif has_preorder:
                order_flow_type = "BESPOKE_PREORDER"
            else:
                order_flow_type = "READY_TO_EAT_ONLY"

            # Mode-specific customer & handoff validation
            if order_flow_type != "READY_TO_EAT_ONLY":
                if not raw_cust_name or raw_cust_name.lower() == "walk-in guest":
                    raise HTTPException(
                        status_code=400,
                        detail="Customer full name is required for Pre-Order cakes at Counter POS.",
                    )
                if len(phone_digits) < 9:
                    raise HTTPException(
                        status_code=400,
                        detail="Valid customer phone number (at least 9-10 digits) is required for Pre-Order cakes at Counter POS.",
                    )
                fulfillment_norm = (
                    "DELIVERY"
                    if (req.fulfillment_type or "").upper().strip() == "DELIVERY"
                    else "PICKUP"
                )
                clean_delivery_addr = (req.delivery_address or "").strip()
                if fulfillment_norm == "DELIVERY" and not clean_delivery_addr:
                    raise HTTPException(
                        status_code=400,
                        detail="Delivery address is required when Home Delivery is selected for a Pre-Order cake.",
                    )
                cust_name = raw_cust_name
            else:
                cust_name = raw_cust_name or "Walk-in Guest"
                fulfillment_norm = "PICKUP"
                clean_delivery_addr = ""

            # Resolve customer account (real customer record for Pre-Order or named walk-in with phone)
            resolved_user_id = None
            if order_flow_type != "READY_TO_EAT_ONLY" or (phone_digits and cust_name.lower() != "walk-in guest"):
                if cust_email and "@" in cust_email:
                    cur.execute(
                        "SELECT user_id, role FROM users WHERE LOWER(email) = %s LIMIT 1;",
                        (cust_email,),
                    )
                    matched_u = cur.fetchone()
                    if matched_u:
                        resolved_user_id = matched_u["user_id"]
                        if matched_u.get("role") == "CUSTOMER":
                            cur.execute(
                                """
                                UPDATE users
                                SET full_name = %s,
                                    phone = COALESCE(NULLIF(%s, ''), phone),
                                    updated_at = CURRENT_TIMESTAMP
                                WHERE user_id = %s;
                                """,
                                (cust_name, cust_phone, resolved_user_id),
                            )

                if not resolved_user_id and phone_digits:
                    cur.execute(
                        """
                        SELECT user_id, role FROM users
                        WHERE role = 'CUSTOMER'
                          AND REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g') = %s
                        LIMIT 1;
                        """,
                        (phone_digits,),
                    )
                    matched_p = cur.fetchone()
                    if matched_p:
                        resolved_user_id = matched_p["user_id"]
                        cur.execute(
                            """
                            UPDATE users
                            SET full_name = %s, phone = %s, updated_at = CURRENT_TIMESTAMP
                            WHERE user_id = %s;
                            """,
                            (cust_name, cust_phone, resolved_user_id),
                        )

                if not resolved_user_id:
                    target_email = (
                        cust_email
                        if (cust_email and "@" in cust_email)
                        else f"walkin.{phone_digits or uuid.uuid4().hex[:8]}@customcake.vn"
                    )
                    cur.execute(
                        """
                        INSERT INTO users (full_name, email, phone, role, auth_provider, is_active)
                        VALUES (%s, %s, %s, 'CUSTOMER', 'LOCAL', TRUE)
                        ON CONFLICT (email) DO UPDATE SET
                            full_name = CASE WHEN users.role = 'CUSTOMER' THEN EXCLUDED.full_name ELSE users.full_name END,
                            phone = CASE WHEN users.role = 'CUSTOMER' THEN EXCLUDED.phone ELSE users.phone END,
                            updated_at = CURRENT_TIMESTAMP
                        RETURNING user_id;
                        """,
                        (cust_name, target_email, cust_phone or None),
                    )
                    resolved_user_id = cur.fetchone()["user_id"]

            if not resolved_user_id:
                cur.execute("SELECT user_id FROM users WHERE role = 'SALES' LIMIT 1;")
                user = cur.fetchone()
                if not user:
                    cur.execute("SELECT user_id FROM users LIMIT 1;")
                    user = cur.fetchone()
                resolved_user_id = user["user_id"]

            user_id = resolved_user_id

            # Scheduled due_time & workshop capacity check
            now_vn = datetime.now(VN_TZ)
            if req.due_time is not None:
                due_time = (
                    req.due_time.astimezone(VN_TZ)
                    if req.due_time.tzinfo is not None
                    else req.due_time.replace(tzinfo=VN_TZ)
                )
                if due_time < (now_vn - timedelta(minutes=2)):
                    raise HTTPException(
                        status_code=400,
                        detail=f"Cannot schedule Counter Pre-Order in the past ({due_time.strftime('%Y-%m-%d %H:%M UTC+7')}).",
                    )
            else:
                due_time = now_vn + timedelta(hours=1 if order_flow_type == "READY_TO_EAT_ONLY" else 4)

            if order_flow_type != "READY_TO_EAT_ONLY":
                cap_check = PricingCalculationService.check_workshop_capacity(due_time.date())
                remaining_slots = int(cap_check.get("remaining_slots", 0) or 0)
                if (
                    cap_check.get("emergency_pause")
                    or cap_check.get("is_closed")
                    or not cap_check["is_available"]
                    or requested_oven_cakes > remaining_slots
                ):
                    block_msg = (
                        cap_check["message"]
                        if (cap_check.get("emergency_pause") or cap_check.get("is_closed") or not cap_check["is_available"])
                        else f"Only {remaining_slots}/{cap_check['max_capacity']} baking slot(s) remaining for {cap_check['target_date']} (requested {requested_oven_cakes} cakes)."
                    )
                    raise HTTPException(status_code=429, detail=block_msg)

            if pay_method_norm == "CASH":
                order_status = "COMPLETED" if order_flow_type == "READY_TO_EAT_ONLY" else "APPROVED_FOR_PRODUCTION"
            else:
                order_status = "PENDING_PAYMENT"

            cake_revenue = float(computed_total)
            if order_flow_type != "READY_TO_EAT_ONLY" and fulfillment_norm == "DELIVERY":
                dist_val = 2.5
                if req.distance_km is not None:
                    dist_val = max(0.0, float(req.distance_km))
                elif clean_delivery_addr:
                    addr_lower = clean_delivery_addr.lower()
                    if "439 phan chau trinh" in addr_lower or "phan chau trinh" in addr_lower:
                        dist_val = 0.1
                    else:
                        dist_val = 2.5
                ship_calc = PricingCalculationService.calculate_shipping_fee(
                    fulfillment_type=fulfillment_norm,
                    distance_km=dist_val,
                    cake_subtotal=Decimal(str(cake_revenue)),
                )
                if not ship_calc["allowed"]:
                    raise HTTPException(
                        status_code=400,
                        detail="Delivery distance exceeds the 10.0 km cold-chain limit. Please switch to Store Pickup.",
                    )
                shipping_fee = float(ship_calc["shipping_fee"])
            else:
                shipping_fee = 0.0
            final_total = cake_revenue + shipping_fee

            acc_note_str = f" | Accessories: {', '.join(resolved_acc_notes)}" if resolved_acc_notes else ""
            user_note_str = f" | Note: {req.notes.strip()}" if (req.notes and req.notes.strip()) else ""
            if order_flow_type == "READY_TO_EAT_ONLY":
                base_addr = f"{cust_name} - Counter Walk-in POS (Da Nang Flagship)"
            elif fulfillment_norm == "DELIVERY":
                base_addr = f"{cust_name} - {clean_delivery_addr} (Phone: {cust_phone})"
            else:
                base_addr = f"{cust_name} - Counter Pre-Order Pickup • 439 Phan Chau Trinh, Da Nang (Phone: {cust_phone})"
            addr_snapshot = f"{base_addr}{acc_note_str}{user_note_str}"

            notif_email = cust_email if (cust_email and "@" in cust_email) else None
            send_email_flag = bool(notif_email)

            cur.execute(
                """
                INSERT INTO orders (
                    user_id, order_code, fulfillment_type, order_flow_type,
                    delivery_address_snapshot, cake_revenue, shipping_fee, discount_amount,
                    grand_total, due_time, order_status, notification_email, send_email_updates
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, 0, %s, %s, %s, %s, %s)
                RETURNING order_id, created_at;
                """,
                (
                    user_id,
                    ticket_code,
                    fulfillment_norm,
                    order_flow_type,
                    addr_snapshot,
                    cake_revenue,
                    shipping_fee,
                    final_total,
                    due_time,
                    order_status,
                    notif_email,
                    send_email_flag,
                ),
            )
            order_record = cur.fetchone()
            order_id = order_record["order_id"]

            for cr in resolved_cake_rows:
                cur.execute(
                    """
                    INSERT INTO order_items (
                        order_id, cake_id, quantity, price_at_purchase,
                        selected_size_cm, frosting_color, lettering_text, item_fulfillment_type
                    )
                    VALUES (%s, %s, %s, %s, %s, NULL, %s, %s);
                    """,
                    (
                        order_id,
                        cr["cake_id"],
                        cr["quantity"],
                        cr["unit_price"],
                        cr["selected_size_cm"],
                        cr["lettering_text"],
                        cr["item_fulfillment_type"],
                    ),
                )

            if pay_method_norm == "CASH":
                cur.execute(
                    """
                    INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                    VALUES (%s, 'CASH', %s, 'SUCCESS', %s);
                    """,
                    (order_id, final_total, f"CASH-{uuid.uuid4().hex[:8].upper()}"),
                )
                if order_flow_type != "READY_TO_EAT_ONLY":
                    cur.execute(
                        """
                        INSERT INTO production_tasks (order_id, station_type, task_status)
                        VALUES (%s, 'KITCHEN', 'PENDING')
                        ON CONFLICT (order_id) DO NOTHING;
                        """,
                        (order_id,),
                    )

    log_system_audit(
        actor_name="Counter Cashier (NV-BH)",
        actor_role="SALES",
        action_category="COUNTER_POS",
        action_title=f"Counter POS Ticket #{ticket_code} Created",
        target_ref=f"Order #{ticket_code}",
        details=(
            f"Customer {cust_name}"
            + (f" ({cust_phone})" if cust_phone else "")
            + f", Fulfillment {fulfillment_norm}, Total {final_total:,.0f} VND via {pay_method_norm} ({order_flow_type})."
        ),
        severity="SUCCESS",
    )

    if pay_method_norm == "CASH" and order_flow_type != "READY_TO_EAT_ONLY" and send_email_flag:
        MailService.dispatch_order_email_async(
            order_code=ticket_code,
            stage_key="APPROVED_FOR_PRODUCTION",
            actor_name="Counter Cashier (NV-BH)",
        )

    vietqr_info = SepayPaymentService.generate_vietqr_info(ticket_code, final_total)

    return ApiResponse.success(
        data={
            "order_id": str(order_id),
            "ticket_code": ticket_code,
            "clean_memo": vietqr_info["clean_memo"],
            "cake_revenue": cake_revenue,
            "shipping_fee": shipping_fee,
            "grand_total": final_total,
            "fulfillment_type": fulfillment_norm,
            "customer_name": cust_name,
            "customer_phone": cust_phone,
            "delivery_address": clean_delivery_addr or None,
            "due_time": due_time.isoformat(),
            "order_status": order_status,
            "order_flow_type": order_flow_type,
            "pay_method": pay_method_norm,
            "vietqr_url": vietqr_info["vietqr_url"],
            "sepay_qr_url": vietqr_info["sepay_qr_url"],
            "qr_data_url": vietqr_info["qr_data_url"],
            "bank_info": {
                "bank_name": vietqr_info["bank_name"],
                "account_number": vietqr_info["account_number"],
                "account_name": vietqr_info["account_name"],
                "transfer_content": vietqr_info["transfer_content"],
            },
        },
        message="Counter ticket created successfully",
    )


@router.get("/counter/status/{ticket_code}", response_model=ApiResponse)
def check_counter_ticket_status(ticket_code: str):
    """
    Polls real-time payment status of counter ticket via SePay.
    """
    clean_code = ticket_code.replace("-", "").upper()
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT o.order_id, o.order_code, o.order_status, o.grand_total,
                       p.payment_id, p.pay_status, p.pay_method, p.sepay_tx_id
                FROM orders o
                LEFT JOIN payments p ON o.order_id = p.order_id
                WHERE REPLACE(UPPER(o.order_code), '-', '') = %s
                   OR o.order_code ILIKE %s
                ORDER BY o.created_at DESC
                LIMIT 1;
            """, (clean_code, ticket_code))
            row = cur.fetchone()
            if not row:
                return ApiResponse.error(message="Ticket not found")

            is_paid = (
                row["order_status"] in ["PAID_PENDING_APPROVAL", "APPROVED_FOR_PRODUCTION", "COMPLETED"]
                or (row["pay_status"] == "SUCCESS")
            )

            return ApiResponse.success(data={
                "ticket_code": row["order_code"],
                "order_status": row["order_status"],
                "is_paid": is_paid,
                "grand_total": float(row["grand_total"]),
                "pay_method": row["pay_method"] or "VIETQR_SEPAY",
                "sepay_tx_id": row["sepay_tx_id"]
            })


@router.post("/counter/simulate-payment/{ticket_code}", response_model=ApiResponse)
def simulate_counter_payment(ticket_code: str, user: dict = Depends(sales_guard)):
    """
    Developer & Demo test route: Simulates instant SePay webhook ping for Counter POS.
    """
    from app.services.sepay_service import SepayPaymentService
    from datetime import datetime
    
    clean_code = ticket_code.replace("-", "").upper()
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT order_id, order_code, grand_total, order_status 
                FROM orders 
                WHERE REPLACE(UPPER(order_code), '-', '') = %s
                LIMIT 1;
            """, (clean_code,))
            order = cur.fetchone()
            if not order:
                return ApiResponse.error(message=f"Order {ticket_code} not found in database")

            amount = float(order["grand_total"])

    payload = {
        "id": f"POS_SIM_{int(time.time() * 1000)}_{uuid.uuid4().hex[:6]}",
        "gateway": "VPBank",
        "transactionDate": datetime.now().isoformat(),
        "accountNumber": "0909322844",
        "transferType": "in",
        "transferAmount": amount,
        "content": f"{clean_code} POS COUNTER SETTLEMENT"
    }

    res = SepayPaymentService.process_webhook_payload(payload)
    return ApiResponse.success(data=res, message="SePay Counter Payment simulated & settled 100% successfully!")


class HandoffConfirmRequest(BaseModel):
    order_id: str
    checklist: Optional[Dict[str, bool]] = Field(default_factory=dict)
    cod_collected: Optional[float] = 0.0
    notes: Optional[str] = ""


@router.get("/remittance/overview", response_model=ApiResponse)
def get_remittance_overview():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    COUNT(*) FILTER (
                        WHERE order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY')
                    ) as ready_all,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY')
                          AND UPPER(COALESCE(fulfillment_type, '')) NOT LIKE '%PICKUP%'
                    ) as ready_home,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY')
                          AND UPPER(COALESCE(fulfillment_type, '')) LIKE '%PICKUP%'
                    ) as ready_pickup,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')
                          AND DATE(updated_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ) as dispatched_today,
                    COUNT(*) FILTER (
                        WHERE order_status IN ('OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')
                    ) as dispatched_all
                FROM orders;
                """
            )
            order_stats = cur.fetchone()
            ready_c = int(order_stats["ready_all"] or 0)
            ready_home = int(order_stats["ready_home"] or 0)
            ready_pickup = int(order_stats["ready_pickup"] or 0)
            dispatched_today = int(order_stats["dispatched_today"] or 0)
            dispatched_all = int(order_stats["dispatched_all"] or 0)

            cur.execute(
                """
                SELECT
                    COALESCE(SUM(o.grand_total) FILTER (
                        WHERE o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY')
                    ), 0) as handoff_cod_total,
                    COUNT(o.order_id) FILTER (
                        WHERE o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY')
                    ) as handoff_cod_count,
                    COALESCE(SUM(o.grand_total) FILTER (
                        WHERE o.order_status IN ('APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING')
                           OR (o.order_status = 'SUBMITTED' AND EXISTS (
                               SELECT 1 FROM payments pc WHERE pc.order_id = o.order_id AND pc.pay_method = 'COD' AND pc.pay_status = 'PENDING'
                           ))
                    ), 0) as pipeline_cod_total,
                    COUNT(o.order_id) FILTER (
                        WHERE o.order_status IN ('APPROVED_FOR_PRODUCTION', 'BAKING', 'DECORATING')
                           OR (o.order_status = 'SUBMITTED' AND EXISTS (
                               SELECT 1 FROM payments pc WHERE pc.order_id = o.order_id AND pc.pay_method = 'COD' AND pc.pay_status = 'PENDING'
                           ))
                    ) as pipeline_cod_count
                FROM orders o
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND NOT EXISTS (
                    SELECT 1 FROM payments ps WHERE ps.order_id = o.order_id AND ps.pay_status IN ('SUCCESS', 'PAID', 'REFUNDED')
                  )
                  AND NOT EXISTS (
                    SELECT 1 FROM payments pv
                    WHERE pv.order_id = o.order_id
                      AND (UPPER(COALESCE(pv.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(pv.pay_method, '')) LIKE '%SEPAY%')
                  );
                """
            )
            cod_row = cur.fetchone()
            pending_cod = float(cod_row["handoff_cod_total"] or 0.0)
            pending_cod_count = int(cod_row["handoff_cod_count"] or 0)
            pipeline_cod_total = float(cod_row["pipeline_cod_total"] or 0.0)
            pipeline_cod_count = int(cod_row["pipeline_cod_count"] or 0)

            cur.execute(
                """
                SELECT
                    COALESCE(SUM(p.amount) FILTER (WHERE UPPER(COALESCE(p.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(p.pay_method, '')) LIKE '%SEPAY%'), 0) as total_prepaid,
                    COALESCE(SUM(p.amount) FILTER (WHERE UPPER(COALESCE(p.pay_method, '')) IN ('CASH', 'COD', 'COD_SALES_CHECKOUT')), 0) as total_cash,
                    COALESCE(SUM(p.amount) FILTER (
                        WHERE (UPPER(COALESCE(p.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(p.pay_method, '')) LIKE '%SEPAY%')
                          AND DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ), 0) as today_prepaid,
                    COALESCE(SUM(p.amount) FILTER (
                        WHERE UPPER(COALESCE(p.pay_method, '')) IN ('CASH', 'COD', 'COD_SALES_CHECKOUT')
                          AND DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date
                    ), 0) as today_cash
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED');
                """
            )
            pay_row = cur.fetchone()
            prepaid_total = float(pay_row["total_prepaid"] or 0.0)
            collected_cash_total = float(pay_row["total_cash"] or 0.0)
            total_settled = prepaid_total + collected_cash_total
            today_prepaid = float(pay_row["today_prepaid"] or 0.0)
            today_cash = float(pay_row["today_cash"] or 0.0)
            today_settled = today_prepaid + today_cash

    return ApiResponse.success(
        data={
            "ready_count": ready_c,
            "ready_home_count": ready_home,
            "ready_pickup_count": ready_pickup,
            "pending_cod_total": pending_cod,
            "pending_cod_orders_count": pending_cod_count,
            "pipeline_cod_total": pipeline_cod_total,
            "pipeline_cod_orders_count": pipeline_cod_count,
            "prepaid_total": prepaid_total,
            "collected_cash_total": collected_cash_total,
            "total_settled": total_settled,
            "today_prepaid": today_prepaid,
            "today_cash": today_cash,
            "today_settled": today_settled,
            "dispatched_today": dispatched_today,
            "dispatched_all": dispatched_all,
            "active_dispatch_hub": "Atelier Flagship (439 Phan Chau Trinh)",
        },
        message="Remittance KPI metrics loaded successfully",
    )


@router.get("/remittance/queue", response_model=ApiResponse)
def get_remittance_queue(
    filter_type: Optional[str] = "ALL",
    search: Optional[str] = None,
):
    ft = (filter_type or "ALL").upper().strip()
    clean_search = (search or "").strip()
    if clean_search:
        if ft == "COMPLETED":
            status_clause = "o.order_status IN ('OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')"
        else:
            status_clause = "o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY', 'OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')"
    elif ft == "COMPLETED":
        status_clause = "o.order_status IN ('OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED')"
    else:
        status_clause = "o.order_status IN ('READY_FOR_HANDOFF', 'READY_FOR_PICKUP', 'READY_FOR_DELIVERY')"

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT
                    o.order_id,
                    o.order_code,
                    o.fulfillment_type,
                    o.delivery_address_snapshot,
                    o.grand_total,
                    o.order_status,
                    o.due_time,
                    o.updated_at,
                    COALESCE(u.full_name, 'Atelier Patron') as customer_name,
                    COALESCE(u.phone, '') as customer_phone,
                    p.pay_status,
                    p.sepay_tx_id,
                    p.pay_method,
                    p.amount as paid_amount,
                    qa.cake_pic,
                    qa.box_pic,
                    decor_staff.full_name as decor_staff_name,
                    b.diameter_cm,
                    b.tiers,
                    b.sponge_flavor,
                    b.canvas_data,
                    s.concept_img_url,
                    s.prompt_text,
                    oi.cake_name as catalog_cake_name,
                    oi.image_url as catalog_image_url,
                    oi.lettering_text as item_lettering
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT oi1.lettering_text, COALESCE(oi1.cake_name, c1.cake_name) as cake_name, COALESCE(oi1.image_url, c1.image_url) as image_url
                    FROM order_items oi1
                    LEFT JOIN cakes c1 ON oi1.cake_id = c1.cake_id
                    WHERE oi1.order_id = o.order_id
                    ORDER BY oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                LEFT JOIN LATERAL (
                    SELECT p1.pay_status, p1.sepay_tx_id, p1.pay_method, p1.amount
                    FROM payments p1
                    WHERE p1.order_id = o.order_id
                    ORDER BY CASE WHEN p1.pay_status IN ('SUCCESS', 'PAID') THEN 0 ELSE 1 END, p1.created_at DESC
                    LIMIT 1
                ) p ON true
                LEFT JOIN LATERAL (
                    SELECT pt1.production_task_id, pt1.assigned_staff_id
                    FROM production_tasks pt1
                    WHERE pt1.order_id = o.order_id
                    ORDER BY CASE WHEN pt1.station_type = 'DECORATOR' THEN 0 ELSE 1 END, pt1.created_at DESC
                    LIMIT 1
                ) pt ON true
                LEFT JOIN users decor_staff ON pt.assigned_staff_id = decor_staff.user_id
                LEFT JOIN LATERAL (
                    SELECT q1.cake_pic, q1.box_pic
                    FROM qa_inspections q1
                    JOIN production_tasks ptq ON q1.production_task_id = ptq.production_task_id
                    WHERE ptq.order_id = o.order_id
                    ORDER BY q1.inspected_at DESC
                    LIMIT 1
                ) qa ON true
                WHERE {status_clause}
                ORDER BY o.updated_at DESC, o.due_time ASC
                LIMIT 100;
                """
            )
            db_rows = cur.fetchall()

    final_list = []
    for r in db_rows:
        oid_str = str(r["order_id"])
        grand_total_val = float(r["grand_total"] or 0)
        ps = _resolve_payment_summary(
            r.get("order_status"),
            r.get("pay_status"),
            r.get("pay_method"),
            r.get("sepay_tx_id"),
            grand_total_val,
        )
        is_settled = ps["is_settled"]
        payment_state = ps["payment_state"]
        cod_val = ps["cod_due"]
        delivery_type = "SELF_PICKUP" if "PICKUP" in str(r["fulfillment_type"]).upper() else "HOME_DELIVERY"

        c_data = {}
        if r.get("canvas_data"):
            try:
                c_data = json.loads(r["canvas_data"]) if isinstance(r["canvas_data"], str) else r["canvas_data"]
            except Exception:
                c_data = {}

        tiers = r.get("tiers") or 1
        diameter = r.get("diameter_cm")
        flavor = r.get("sponge_flavor")
        cake_title = r.get("catalog_cake_name") or r.get("prompt_text") or "Artisanal Custom Cake"
        if diameter and flavor:
            cake_spec = f"{tiers} Tier{'s' if tiers > 1 else ''} • {int(diameter)}cm • {flavor}"
        elif flavor:
            cake_spec = f"{cake_title} • {flavor}"
        else:
            cake_spec = cake_title

        lettering = r.get("item_lettering") or c_data.get("lettering_text") or "No custom lettering"
        customer_name = r["customer_name"] or "Atelier Patron"
        if r.get("delivery_address_snapshot") and " - " in r["delivery_address_snapshot"]:
            cand = r["delivery_address_snapshot"].split(" - ")[0].strip()
            if cand and len(cand) < 50:
                customer_name = cand

        concept_fallback = r.get("concept_img_url") or r.get("catalog_image_url") or "/images/placeholder-cake.png"
        order_status = str(r["order_status"] or "")

        final_list.append(
            {
                "id": oid_str,
                "orderCode": r["order_code"],
                "cakeType": cake_spec,
                "scheduleTime": _to_vn_dt(r["due_time"]).strftime("%d/%m %H:%M") if r.get("due_time") else "Scheduled Today",
                "scheduleDue": (
                    "Completed"
                    if order_status in ("COMPLETED", "DELIVERED")
                    else "Out for Delivery"
                    if order_status == "OUT_FOR_DELIVERY"
                    else "Ready for Handoff"
                ),
                "customerName": customer_name,
                "customerPhone": r["customer_phone"] or "—",
                "deliveryType": delivery_type,
                "deliveryAddress": r["delivery_address_snapshot"] or "Atelier Counter: 439 Phan Chau Trinh",
                "codAmount": cod_val,
                "cod_due": cod_val,
                "is_cod_due": ps["is_cod_due"],
                "grandTotal": grand_total_val,
                "isPrepaid": is_settled,
                "paymentState": payment_state,
                "paymentMethod": ps["pay_method"],
                "pay_method": ps["pay_method"],
                "pay_status": ps["pay_status"],
                "payment_status": ps["payment_status"],
                "prepaidTxId": r["sepay_tx_id"] or ("#VIETQR-SETTLED" if payment_state == "PAID_VIETQR" else ("#CASH-SETTLED" if payment_state == "PAID_CASH" else "Awaiting Cash Collection")),
                "chefName": r.get("decor_staff_name") or "Atelier Kitchen & Decor",
                "letteringText": lettering,
                "accessories": "Standard Box & Care Card",
                "packagingType": "Atelier Presentation Box",
                "cakePic": r.get("cake_pic") or concept_fallback,
                "boxPic": r.get("box_pic") or concept_fallback,
                "isDispatched": order_status in ("OUT_FOR_DELIVERY", "COMPLETED", "DELIVERED"),
                "orderStatus": order_status,
            }
        )

    if ft == "HOME":
        final_list = [x for x in final_list if x["deliveryType"] == "HOME_DELIVERY"]
    elif ft == "PICKUP":
        final_list = [x for x in final_list if x["deliveryType"] == "SELF_PICKUP"]

    if search and search.strip():
        q = search.strip().lower()
        final_list = [
            x
            for x in final_list
            if q in x["orderCode"].lower()
            or q in x["customerName"].lower()
            or q in x["customerPhone"].lower()
        ]

    return ApiResponse.success(data=final_list, message="Remittance queue loaded successfully")


@router.post("/remittance/confirm-handoff", response_model=ApiResponse)
def confirm_order_handoff(req: HandoffConfirmRequest):
    import time

    order_code = req.order_id
    new_status = "OUT_FOR_DELIVERY"
    cod_recorded = 0.0
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT order_id, order_code, fulfillment_type, grand_total, order_status, user_id
                FROM orders
                WHERE order_id::text = %s OR order_code = %s;
                """,
                (req.order_id, req.order_id),
            )
            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail="Order not found for handoff")

            order_id = order["order_id"]
            order_code = order["order_code"]
            current_status = str(order["order_status"] or "")
            if current_status in ("COMPLETED", "DELIVERED"):
                return ApiResponse.success(
                    data={
                        "order_id": str(order_id),
                        "status": current_status,
                        "cod_collected": 0.0,
                        "already_completed": True,
                    },
                    message=f"Order #{order_code} is already {current_status}.",
                )

            # Streamlined 1-click completion at Sales Handoff & Remittance:
            # Confirming handoff / dispatch immediately settles and completes the order.
            new_status = "COMPLETED"

            cur.execute(
                """
                UPDATE orders
                SET order_status = %s, updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s;
                """,
                (new_status, order_id),
            )

            # Check if the order is already settled before recording cash collection
            cur.execute(
                "SELECT payment_id FROM payments WHERE order_id = %s AND pay_status IN ('SUCCESS', 'PAID') LIMIT 1;",
                (order_id,),
            )
            already_paid = cur.fetchone()
            collect_amount = float(req.cod_collected or 0)
            if not already_paid and collect_amount <= 0:
                collect_amount = float(order.get("grand_total") or 0)
            if not already_paid and collect_amount > 0:
                cur.execute(
                    "SELECT payment_id, pay_method FROM payments WHERE order_id = %s ORDER BY created_at DESC LIMIT 1;",
                    (order_id,),
                )
                pay_exists = cur.fetchone()
                existing_method = str((pay_exists or {}).get("pay_method") or "").upper()
                explicit_cash_collected = float(req.cod_collected or 0) > 0
                is_vietqr_order = (
                    ("VIETQR" in existing_method or "SEPAY" in existing_method)
                    and not explicit_cash_collected
                )
                final_pay_method = "VIETQR_SEPAY" if is_vietqr_order else "CASH"
                cod_recorded = 0.0 if is_vietqr_order else collect_amount
                tx_id = (
                    f"VIETQR-{order_code}-{int(time.time())}"
                    if is_vietqr_order
                    else f"COD-{order_code}-{int(time.time())}"
                )
                if pay_exists:
                    cur.execute(
                        """
                        UPDATE payments
                        SET pay_method = %s, amount = %s, pay_status = 'SUCCESS',
                            sepay_tx_id = %s, created_at = CURRENT_TIMESTAMP
                        WHERE payment_id = %s;
                        """,
                        (final_pay_method, collect_amount, tx_id, pay_exists["payment_id"]),
                    )
                else:
                    cur.execute(
                        """
                        INSERT INTO payments (order_id, pay_method, amount, pay_status, sepay_tx_id)
                        VALUES (%s, %s, %s, 'SUCCESS', %s);
                        """,
                        (order_id, final_pay_method, collect_amount, tx_id),
                    )

            if order.get("user_id"):
                cur.execute(
                    """
                    INSERT INTO notifications (user_id, title, message, type, link_url)
                    VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                    """,
                    (
                        order["user_id"],
                        f"Order #{order_code} {new_status.replace('_', ' ').title()}",
                        f"Your order #{order_code} has completed handoff verification and is now {new_status.replace('_', ' ')}.",
                        f"/track?code={order_code}",
                    ),
                )

            msg = f"Confirmed handoff for Order #{order_code}. Status updated to {new_status}."

    log_system_audit(
        actor_name="Sales Staff",
        actor_role="SALES",
        action_category="ORDER_HANDOFF",
        action_title="Order Handoff & COD Remittance Confirmed",
        target_ref=f"Order #{order_code}",
        details=f"Confirmed physical handoff for Order #{order_code} (Status: {new_status}, COD Collected: {cod_recorded:,.0f} VND).",
        severity="SUCCESS",
    )

    handoff_note = (
        f"Cash on delivery settled cleanly at handover: {cod_recorded:,.0f} VND."
        if cod_recorded > 0
        else None
    )
    MailService.dispatch_order_email_async(
        order_code=order_code,
        stage_key=new_status,
        note=handoff_note,
    )

    return ApiResponse.success(
        data={
            "order_id": req.order_id,
            "status": new_status,
            "cod_collected": cod_recorded,
            "settled_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        },
        message=msg,
    )



@router.get("/customers", response_model=ApiResponse)
def get_customer_directory(search: Optional[str] = None, sort_by: Optional[str] = "recent"):
    """
    Retrieves bakery customer directory with strict login auth_provider tracking
    (Google OAuth vs Email & Password), historical spend and taste notes.
    """
    import re

    def format_phone_spaced(raw_val: Optional[str], default_phone: str = "0905 123 456") -> str:
        s = raw_val or default_phone
        digits = re.sub(r"[^0-9]", "", s)
        if len(digits) == 10:
            return f"{digits[:4]} {digits[4:7]} {digits[7:]}"
        elif len(digits) == 11:
            return f"{digits[:5]} {digits[5:8]} {digits[8:]}"
        return s

    phone_map = {
        "customer@customcake.vn": "0905 123 456",
        "thachtrang@example.com": "0905 234 567",
        "huuphuc2812005@gmail.com": "0905 889 001",
        "huuking439@gmail.com": "0774 568 612",
        "google_b1a28a@gmail.com": "0935 345 678",
        "minhanh.le@gmail.com": "0914 882 190",
        "khoa.tran@outlook.com": "0935 441 789",
        "mai.nguyen@yahoo.com": "0908 991 223",
        "hoang.pd@gmail.com": "0905 778 221",
        "test_merge_9f8305@example.com": "0912 345 678",
        "test_merge_8ce04b@example.com": "0913 456 789",
        "test_merge_7f20a8@example.com": "0915 567 890",
        "test_merge_fddb13@example.com": "0916 678 901",
    }

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT COUNT(*) as active_count 
                FROM users 
                WHERE role = 'CUSTOMER' AND is_active = TRUE;
            """)
            active_clients_count = cur.fetchone()["active_count"]

            cur.execute("""
                SELECT 
                    u.user_id,
                    u.email,
                    u.full_name,
                    u.phone,
                    u.auth_provider,
                    u.created_at,
                    COUNT(o.order_id) FILTER (WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')) as total_orders,
                    COALESCE(SUM(o.grand_total) FILTER (WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')), 0) as lifetime_spend,
                    MAX(o.created_at) FILTER (WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')) as last_order_date
                FROM users u
                LEFT JOIN orders o ON u.user_id = o.user_id
                WHERE u.role = 'CUSTOMER'
                GROUP BY u.user_id, u.email, u.full_name, u.phone, u.auth_provider, u.created_at
                ORDER BY last_order_date DESC NULLS LAST, total_orders DESC, u.created_at DESC;
            """)
            users_db = cur.fetchall()

            cur.execute("""
                SELECT customer_address_id, user_id, district, street_address, distance_km, is_default
                FROM customer_addresses
                ORDER BY is_default DESC, created_at DESC;
            """)
            all_db_addresses = cur.fetchall()
            db_addresses_by_user = {}
            for a in all_db_addresses:
                uid_k = str(a["user_id"])
                if uid_k not in db_addresses_by_user:
                    db_addresses_by_user[uid_k] = []
                db_addresses_by_user[uid_k].append({
                    "id": str(a["customer_address_id"]),
                    "label": f"{a['district']} • {float(a['distance_km']):.1f}km",
                    "address": a["street_address"],
                    "isPrimary": bool(a["is_default"]),
                })

    dossier_data = {
        "thachtrang@example.com": {
            "tastes_note": "Prefers soft sweetness, chiffon textures, soft pastel pink buttercream, always requests silk ribbon gift box packaging.",
            "addresses": [
                {"label": "Residential Home • Hand delivery preferred", "address": "123 Tran Phu Street, Hai Chau District, Da Nang", "isPrimary": True},
                {"label": "Corporate Office • Reception Drop-off", "address": "45 Quang Trung Street, Hai Chau District, Da Nang", "isPrimary": False}
            ],
            "past_orders": [
                {
                    "orderCode": "#CC-2609-881",
                    "date": "30/09/2026",
                    "amount": "160,000 VND",
                    "paymentTag": "Pre-paid VietQR",
                    "cakeName": "1 Tier • 20cm • Vanilla Chiffon",
                    "included": "Included: Number 5 Artisan Candle Set",
                    "lettering": "Happy 5th Birthday An",
                    "delivery": "Home Delivery • 123 Tran Phu",
                    "img": "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                }
            ]
        },
        "customer@customcake.vn": {
            "tastes_note": "Frequent celebratory buyer. Loves Madagascar vanilla chiffon, crown topper and gold artisanal candles.",
            "addresses": [
                {"label": "Main Delivery Address", "address": "439 Phan Chau Trinh, Hai Chau, Da Nang", "isPrimary": True}
            ],
            "past_orders": [
                {
                    "orderCode": "#CC-2609-881",
                    "date": "02/10/2026",
                    "amount": "160,000 VND",
                    "paymentTag": "Pre-paid VietQR",
                    "cakeName": "1 Tier 20cm Pastel Pink Princess Cake",
                    "included": "Included: Number 5 Artisan Candle Set",
                    "lettering": "Happy 5th Birthday An",
                    "delivery": "Home Delivery • 123 Tran Phu",
                    "img": "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=600"
                }
            ]
        },
        "huuking439@gmail.com": {
            "tastes_note": "Belgian dark chocolate truffle cake connoisseur. Requests 70% dark ganache and cocoa dusting.",
            "addresses": [
                {"label": "Home Delivery", "address": "439 Phan Chau Trinh, Da Nang", "isPrimary": True}
            ],
            "past_orders": [
                {
                    "orderCode": "#CC-2609-884",
                    "date": "28/09/2026",
                    "amount": "200,000 VND",
                    "paymentTag": "Pre-paid VietQR",
                    "cakeName": "2 Tiers (16cm+22cm) • Truffle Choco",
                    "included": "Included: Gold HBD Topper",
                    "lettering": "Happy Birthday",
                    "delivery": "Home Delivery • 439 Phan Chau Trinh",
                    "img": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
                }
            ]
        },
        "huuphuc2812005@gmail.com": {
            "tastes_note": "Fresh Dalat Strawberry Chiffon with low sugar Chantilly cream and natural fruit glaze.",
            "addresses": [
                {"label": "Primary Residence", "address": "12 Nguyen Van Linh, Da Nang", "isPrimary": True}
            ],
            "past_orders": [
                {
                    "orderCode": "#CC-2609-889",
                    "date": "26/09/2026",
                    "amount": "135,000 VND",
                    "paymentTag": "Pre-paid VietQR",
                    "cakeName": "1 Tier • 16cm • Dalat Strawberry",
                    "included": "Included: Artisanal Gold Candles",
                    "lettering": "Chuc Mung Sinh Nhat",
                    "delivery": "Self Pickup at Atelier Counter",
                    "img": "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600"
                }
            ]
        }
    }

    results = []
    seen_emails = set()

    for u in users_db:
        email = u["email"].lower()
        seen_emails.add(email)
        name = u["full_name"] or "Atelier Client"
        initials = "".join([part[0].upper() for part in name.split()[:2]]) if name else "AC"
        
        assigned_phone = phone_map.get(email)
        if not assigned_phone:
            assigned_phone = format_phone_spaced(u["phone"])
        phone = format_phone_spaced(assigned_phone)

        auth_prov = "GOOGLE" if u["auth_provider"] == "GOOGLE" else "EMAIL"
        auth_label = "Google OAuth" if auth_prov == "GOOGLE" else "Email & Password"

        meta = dossier_data.get(email, {
            "tastes_note": "Enjoys fresh fruit chiffon, delicate artisanal piping and reinforced presentation packaging.",
            "addresses": [
                {"label": "Primary Address", "address": "Da Nang Metro Area", "isPrimary": True}
            ],
            "past_orders": []
        })

        effective_addresses = db_addresses_by_user.get(str(u["user_id"])) or meta.get("addresses", [
            {"label": "Primary Address", "address": "Da Nang Metro Area", "isPrimary": True}
        ])

        tot_orders = int(u["total_orders"] or 0)
        spend_num = float(u["lifetime_spend"] or 0.0)
        spend_str = f"{int(round(spend_num)):,} ₫".replace(",", ".")
        last_dt = _to_vn_dt(u["last_order_date"]).strftime("%d/%m/%Y") if u["last_order_date"] else "—"

        results.append({
            "id": f"CL-DA-{str(u['user_id'])[:4].upper()}",
            "user_id": str(u["user_id"]),
            "name": name,
            "initials": initials,
            "phone": phone,
            "email": email,
            "auth_provider": auth_prov,
            "auth_label": auth_label,
            "totalOrders": tot_orders,
            "lifetimeSpend": spend_str,
            "spendValue": spend_num,
            "firstOrder": _to_vn_dt(u["created_at"]).strftime("%b %Y") if u["created_at"] else "Sep 2026",
            "lastOrderDate": last_dt,
            "tastesNote": meta["tastes_note"],
            "addresses": effective_addresses,
            "pastOrders": meta["past_orders"]
        })

    if sort_by == "orders":
        results.sort(key=lambda x: x["totalOrders"], reverse=True)
    elif sort_by == "spend":
        results.sort(key=lambda x: x.get("spendValue", 0), reverse=True)
    elif sort_by == "name":
        results.sort(key=lambda x: x["name"].lower())
    else:  # recent
        results.sort(key=lambda x: x.get("totalOrders", 0), reverse=True)

    if search and search.strip():
        q = search.strip().lower()
        results = [
            r for r in results
            if q in r["name"].lower()
            or q in r["phone"].replace(" ", "")
            or q in r["email"].lower()
            or q in r["id"].lower()
        ]

    return ApiResponse.success(
        data={
            "active_clients_count": active_clients_count,
            "total_clients_count": len(results),
            "customers": results
        },
        message=f"Customer directory loaded successfully ({active_clients_count} active clients in database)"
    )


@router.get("/customers/{customer_id}/addresses", response_model=ApiResponse)
def get_customer_addresses_sales(customer_id: str):
    """Retrieve verified saved delivery addresses for a specific customer from PostgreSQL customer_addresses."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT customer_address_id, district, street_address, distance_km, is_default, created_at
                FROM customer_addresses
                WHERE user_id = %s::uuid
                ORDER BY is_default DESC, created_at DESC;
            """, (customer_id,))
            rows = cur.fetchall()
            data = [
                {
                    "id": str(r["customer_address_id"]),
                    "customer_address_id": str(r["customer_address_id"]),
                    "district": r["district"],
                    "street_address": r["street_address"],
                    "distance_km": float(r["distance_km"]),
                    "is_default": bool(r["is_default"]),
                }
                for r in rows
            ]
    return ApiResponse.success(data=data, message=f"Retrieved {len(data)} saved addresses for customer.")


@router.get("/catalog/cakes/{cake_id}/accessories", response_model=ApiResponse)
def get_sales_cake_accessories(cake_id: str):
    """Accessories module removed; returns empty list."""
    return ApiResponse.success(data=[], message="Accessories module removed.")


@router.get("/accessories", response_model=ApiResponse)
def get_sales_accessories():
    """Accessories module removed; returns empty list."""
    return ApiResponse.success(data=[], message="Accessories module removed.")


class CreateCakeModelRequest(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: Optional[str] = None
    category: Optional[str] = None
    category_name: Optional[str] = "Birthday Cakes"
    categoryLabel: Optional[str] = None
    base_price: Optional[float] = None
    basePrice: Optional[float] = None
    flavor: Optional[str] = "Vanilla Chiffon"
    image_url: Optional[str] = ""
    imageUrl: Optional[str] = None
    is_published: bool = True
    daily_stock: Optional[int] = 0
    dailyStock: Optional[int] = None
    fulfillment_type: Optional[str] = "PRE_ORDER"
    fulfillmentType: Optional[str] = None
    prep_time_minutes: Optional[int] = 30
    prepTimeMinutes: Optional[int] = None


class UpdateCakeModelRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    category: Optional[str] = None
    category_name: Optional[str] = None
    categoryLabel: Optional[str] = None
    base_price: Optional[float] = None
    basePrice: Optional[float] = None
    flavor: Optional[str] = None
    image_url: Optional[str] = None
    imageUrl: Optional[str] = None
    is_published: Optional[bool] = None
    daily_stock: Optional[int] = None
    dailyStock: Optional[int] = None
    fulfillment_type: Optional[str] = None
    fulfillmentType: Optional[str] = None
    prep_time_minutes: Optional[int] = None
    prepTimeMinutes: Optional[int] = None


class StockUpdateRequest(BaseModel):
    daily_stock: Optional[int] = None
    dailyStock: Optional[int] = None
    delta: Optional[int] = None



class CreateCategoryRequest(BaseModel):
    name: str
    icon: Optional[str] = "cake"


@router.get("/catalog/categories", response_model=ApiResponse)
def get_sales_categories():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT category_id, category_name, icon, created_at 
                FROM cake_categories 
                ORDER BY category_name;
                """
            )
            rows = cur.fetchall()
            for r in rows:
                r["category_id"] = str(r["category_id"])
                r["id"] = r["category_name"].upper().replace(" ", "_")
                r["name"] = r["category_name"]
    return ApiResponse.success(data=rows, message="Categories loaded")


@router.post("/catalog/categories", response_model=ApiResponse)
def create_sales_category(req: CreateCategoryRequest):
    import uuid
    icon_clean = req.icon or "cake"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT category_id, category_name, icon FROM cake_categories WHERE LOWER(category_name) = LOWER(%s) LIMIT 1;", (req.name.strip(),))
            existing = cur.fetchone()
            if existing:
                cur.execute(
                    """
                    UPDATE cake_categories SET icon = %s WHERE category_id = %s
                    RETURNING category_id, category_name, icon;
                    """,
                    (icon_clean, existing["category_id"]),
                )
                row = cur.fetchone()
            else:
                new_id = uuid.uuid4()
                cur.execute(
                    """
                    INSERT INTO cake_categories (category_id, category_name, icon)
                    VALUES (%s, %s, %s)
                    RETURNING category_id, category_name, icon;
                    """,
                    (new_id, req.name.strip(), icon_clean),
                )
                row = cur.fetchone()
            row["category_id"] = str(row["category_id"])
            row["id"] = row["category_name"].upper().replace(" ", "_")
            row["name"] = row["category_name"]
    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="Cake Category Created",
        target_ref=f"Category {req.name.strip()}",
        details=f"Created or updated cake category '{req.name.strip()}' with icon '{icon_clean}'.",
        severity="INFO",
    )
    return ApiResponse.success(data=row, message="Category created successfully")


@router.put("/catalog/categories/{category_id}", response_model=ApiResponse)
def update_sales_category(category_id: str, req: CreateCategoryRequest):
    icon_clean = req.icon or "cake"
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE cake_categories
                SET category_name = %s, icon = %s
                WHERE category_id::text = %s OR UPPER(REPLACE(category_name, ' ', '_')) = UPPER(%s)
                RETURNING category_id, category_name, icon;
                """,
                (req.name.strip(), icon_clean, category_id, category_id),
            )
            row = cur.fetchone()
            if not row:
                return ApiResponse.error(message="Category not found")
            row["category_id"] = str(row["category_id"])
            row["id"] = row["category_name"].upper().replace(" ", "_")
            row["name"] = row["category_name"]
    return ApiResponse.success(data=row, message="Category updated successfully")


@router.delete("/catalog/categories/{category_id}", response_model=ApiResponse)
def delete_sales_category(category_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT category_id, category_name FROM cake_categories
                WHERE category_id::text = %s OR UPPER(REPLACE(category_name, ' ', '_')) = UPPER(%s)
                LIMIT 1;
                """,
                (category_id, category_id),
            )
            target = cur.fetchone()
            if not target:
                return ApiResponse.error(message="Category not found")
            cur.execute("UPDATE cakes SET category_id = NULL WHERE category_id = %s;", (target["category_id"],))
            cur.execute("DELETE FROM cake_categories WHERE category_id = %s;", (target["category_id"],))
    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="Cake Category Deleted",
        target_ref=f"Category {target['category_name']}",
        details=f"Deleted cake category '{target['category_name']}'.",
        severity="WARNING",
    )
    return ApiResponse.success(data={"deleted_id": str(target["category_id"])}, message=f"Category '{target['category_name']}' deleted")


@router.get("/catalog/cakes", response_model=ApiResponse)
def get_sales_catalog_cakes():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT 
                    c.cake_id,
                    c.cake_name,
                    c.image_url,
                    c.base_price,
                    c.flavor,
                    c.description,
                    c.daily_stock,
                    c.fulfillment_type,
                    c.prep_time_minutes,
                    c.is_available,
                    c.created_at,
                    cat.category_id,
                    COALESCE(cat.category_name, 'Boutique Cakes') as category_name,
                    COALESCE(cat.icon, 'cake') as category_icon
                FROM cakes c
                LEFT JOIN cake_categories cat ON c.category_id = cat.category_id
                ORDER BY c.created_at DESC;
                """
            )
            rows = cur.fetchall()

    result = []
    for r in rows:
        cid = str(r["cake_id"])
        cat_name = r["category_name"]
        cat_id = cat_name.upper().replace(" ", "_")
        d_stock = int(r.get("daily_stock") or 0)
        f_type = r.get("fulfillment_type") or "PRE_ORDER"
        p_time = int(r.get("prep_time_minutes") or 30)
        result.append(
            {
                "id": cid,
                "cake_id": cid,
                "name": r["cake_name"],
                "description": r.get("description") or "Artisanal atelier recipe baked fresh daily with premium ingredients.",
                "flavor": r.get("flavor") or "Vanilla",
                "sku": f"ATEL-{cid[:4].upper()}",
                "category": cat_id,
                "categoryLabel": cat_name,
                "category_id": str(r["category_id"]) if r["category_id"] else None,
                "basePrice": float(r["base_price"]),
                "priceNote": "+20k / +40k upgrades",
                "dailyStock": d_stock,
                "daily_stock": d_stock,
                "fulfillmentType": f_type,
                "fulfillment_type": f_type,
                "prepTimeMinutes": p_time,
                "prep_time_minutes": p_time,
                "isPublished": bool(r["is_available"]),
                "imgUrl": r["image_url"] or "/images/cakes/vanilla_bean_fresh_cream.jpg",
                "accessories": [],
            }
        )

    return ApiResponse.success(data=result, message=f"Catalog loaded ({len(result)} cake models)")


@router.post("/catalog/cakes", response_model=ApiResponse)
def create_sales_catalog_cake(req: CreateCakeModelRequest, background_tasks: BackgroundTasks):
    import uuid

    with get_db() as conn:
        with conn.cursor() as cur:
            category_id = None
            cat_label = req.category_name or req.categoryLabel or req.category or "Birthday Cakes"
            if req.category_id:
                try:
                    category_id = uuid.UUID(req.category_id)
                except Exception:
                    cur.execute("SELECT category_id, category_name FROM cake_categories WHERE UPPER(REPLACE(category_name, ' ', '_')) = UPPER(%s) LIMIT 1;", (req.category_id,))
                    found_id = cur.fetchone()
                    if found_id:
                        category_id = found_id["category_id"]
                        cat_label = found_id["category_name"]

            if not category_id:
                cur.execute(
                    "SELECT category_id, category_name FROM cake_categories WHERE category_name ILIKE %s OR UPPER(REPLACE(category_name, ' ', '_')) = UPPER(%s) LIMIT 1;",
                    (f"%{cat_label}%", cat_label),
                )
                found = cur.fetchone()
                if found:
                    category_id = found["category_id"]
                    cat_label = found["category_name"]
                else:
                    cur.execute("SELECT category_id, category_name FROM cake_categories LIMIT 1;")
                    fallback = cur.fetchone()
                    if fallback:
                        category_id = fallback["category_id"]
                        cat_label = fallback["category_name"]

            new_cake_id = uuid.uuid4()
            final_img = (req.image_url or req.imageUrl or "").strip() or "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
            final_price = req.base_price if req.base_price is not None else (req.basePrice if req.basePrice is not None else 120000.0)
            f_stock = req.daily_stock if req.daily_stock is not None else (req.dailyStock if req.dailyStock is not None else 0)
            f_type = req.fulfillment_type or req.fulfillmentType or "PRE_ORDER"
            f_prep = req.prep_time_minutes if req.prep_time_minutes is not None else (req.prepTimeMinutes if req.prepTimeMinutes is not None else 30)
            final_flavor = req.flavor.strip() if (req.flavor and req.flavor.strip()) else "Vanilla"
            final_desc = req.description.strip() if (req.description and req.description.strip()) else "Artisanal atelier recipe baked fresh daily with premium ingredients."

            cur.execute(
                """
                INSERT INTO cakes (
                    cake_id, category_id, cake_name, image_url, base_price, is_available,
                    daily_stock, fulfillment_type, prep_time_minutes, flavor, description
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING cake_id, cake_name, base_price, is_available, daily_stock, fulfillment_type, prep_time_minutes, flavor, description, created_at;
                """,
                (new_cake_id, category_id, req.name.strip(), final_img, final_price, req.is_published, f_stock, f_type, f_prep, final_flavor, final_desc),
            )
            inserted = cur.fetchone()

    cid = str(inserted["cake_id"])
    background_tasks.add_task(
        index_single_cake_embedding,
        cid,
        final_img,
        bool(inserted["is_available"]),
    )
    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="New Catalog Cake Created",
        target_ref=f"Cake {inserted['cake_name']}",
        details=f"Added cake '{inserted['cake_name']}' ({float(inserted['base_price']):,.0f} VND) - Type: {f_type}, Stock: {f_stock} in category '{cat_label}'.",
        severity="SUCCESS",
    )
    return ApiResponse.success(
        data={
            "id": cid,
            "cake_id": cid,
            "name": inserted["cake_name"],
            "description": inserted.get("description") or final_desc,
            "flavor": inserted.get("flavor") or final_flavor,
            "sku": f"ATEL-{cid[:4].upper()}",
            "basePrice": float(inserted["base_price"]),
            "priceNote": "+40k / +80k upgrades",
            "dailyStock": inserted["daily_stock"],
            "daily_stock": inserted["daily_stock"],
            "fulfillmentType": inserted["fulfillment_type"],
            "fulfillment_type": inserted["fulfillment_type"],
            "prepTimeMinutes": inserted["prep_time_minutes"],
            "prep_time_minutes": inserted["prep_time_minutes"],
            "isPublished": inserted["is_available"],
            "imgUrl": final_img,
            "category": cat_label.upper().replace(" ", "_"),
            "categoryLabel": cat_label,
            "category_id": str(category_id) if category_id else None,
        },
        message=f"Cake model '{req.name}' published to Storefront.",
    )


@router.put("/catalog/cakes/{cake_id}", response_model=ApiResponse)
def update_sales_catalog_cake(cake_id: str, req: UpdateCakeModelRequest, background_tasks: BackgroundTasks):
    import uuid
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT cake_id, cake_name, category_id, base_price, image_url, is_available,
                       daily_stock, fulfillment_type, prep_time_minutes, flavor, description
                FROM cakes
                WHERE cake_id::text = %s
                LIMIT 1;
                """,
                (cake_id,),
            )
            existing = cur.fetchone()
            if not existing:
                return ApiResponse.error(message="Cake not found in database")

            category_id = existing["category_id"]
            if req.category_id:
                try:
                    category_id = uuid.UUID(req.category_id)
                except Exception:
                    cur.execute("SELECT category_id FROM cake_categories WHERE UPPER(REPLACE(category_name, ' ', '_')) = UPPER(%s) LIMIT 1;", (req.category_id,))
                    c_row = cur.fetchone()
                    if c_row:
                        category_id = c_row["category_id"]
            elif req.category_name or req.categoryLabel:
                cname = req.category_name or req.categoryLabel
                cur.execute("SELECT category_id FROM cake_categories WHERE category_name ILIKE %s LIMIT 1;", (f"%{cname}%",))
                c_row = cur.fetchone()
                if c_row:
                    category_id = c_row["category_id"]

            new_name = req.name.strip() if req.name else existing["cake_name"]
            req_price = req.base_price if req.base_price is not None else req.basePrice
            new_price = req_price if req_price is not None else float(existing["base_price"])
            req_img = req.image_url or req.imageUrl
            new_img = req_img.strip() if req_img else existing["image_url"]
            new_pub = req.is_published if req.is_published is not None else existing["is_available"]

            new_stock = req.daily_stock if req.daily_stock is not None else (req.dailyStock if req.dailyStock is not None else existing.get("daily_stock", 0))
            new_type = req.fulfillment_type or req.fulfillmentType or existing.get("fulfillment_type", "PRE_ORDER")
            new_prep = req.prep_time_minutes if req.prep_time_minutes is not None else (req.prepTimeMinutes if req.prepTimeMinutes is not None else existing.get("prep_time_minutes", 30))
            new_flavor = req.flavor.strip() if (req.flavor and req.flavor.strip()) else (existing.get("flavor") or "Vanilla")
            new_desc = req.description.strip() if (req.description and req.description.strip()) else existing.get("description", "Artisanal atelier recipe baked fresh daily with premium ingredients.")

            cur.execute(
                """
                UPDATE cakes
                SET cake_name = %s, category_id = %s, base_price = %s, image_url = %s,
                    is_available = %s, daily_stock = %s, fulfillment_type = %s, prep_time_minutes = %s,
                    flavor = %s, description = %s
                WHERE cake_id = %s
                RETURNING cake_id, cake_name, base_price, image_url, is_available, category_id,
                          daily_stock, fulfillment_type, prep_time_minutes, flavor, description;
                """,
                (new_name, category_id, new_price, new_img, new_pub, new_stock, new_type, new_prep, new_flavor, new_desc, existing["cake_id"]),
            )
            updated = cur.fetchone()

            cat_label = "Boutique Cakes"
            if updated["category_id"]:
                cur.execute("SELECT category_name FROM cake_categories WHERE category_id = %s;", (updated["category_id"],))
                cr = cur.fetchone()
                if cr:
                    cat_label = cr["category_name"]

    cid = str(updated["cake_id"])
    background_tasks.add_task(
        index_single_cake_embedding,
        cid,
        str(updated["image_url"] or ""),
        bool(updated["is_available"]),
    )
    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="Catalog Cake Updated",
        target_ref=f"Cake {updated['cake_name']}",
        details=f"Updated cake '{updated['cake_name']}' (Base Price: {float(updated['base_price']):,.0f} VND, Type: {updated['fulfillment_type']}, Stock: {updated['daily_stock']}).",
        severity="INFO",
    )
    return ApiResponse.success(
        data={
            "id": cid,
            "cake_id": cid,
            "name": updated["cake_name"],
            "description": updated.get("description") or new_desc,
            "flavor": updated.get("flavor") or new_flavor,
            "sku": f"ATEL-{cid[:4].upper()}",
            "basePrice": float(updated["base_price"]),
            "priceNote": "+40k / +80k upgrades",
            "dailyStock": updated["daily_stock"],
            "daily_stock": updated["daily_stock"],
            "fulfillmentType": updated["fulfillment_type"],
            "fulfillment_type": updated["fulfillment_type"],
            "prepTimeMinutes": updated["prep_time_minutes"],
            "prep_time_minutes": updated["prep_time_minutes"],
            "isPublished": bool(updated["is_available"]),
            "imgUrl": updated["image_url"],
            "category": cat_label.upper().replace(" ", "_"),
            "categoryLabel": cat_label,
            "category_id": str(updated["category_id"]) if updated["category_id"] else None,
        },
        message=f"Cake model '{updated['cake_name']}' updated successfully.",
    )


@router.patch("/catalog/cakes/{cake_id}/stock", response_model=ApiResponse)
def update_cake_stock(cake_id: str, req: StockUpdateRequest):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT cake_id, cake_name, daily_stock, fulfillment_type
                FROM cakes
                WHERE cake_id::text = %s
                LIMIT 1;
                """,
                (cake_id,),
            )
            existing = cur.fetchone()
            if not existing:
                return ApiResponse.error(message="Cake not found in database")

            if req.delta is not None:
                new_stock = max(0, int(existing["daily_stock"] or 0) + int(req.delta))
            elif req.daily_stock is not None:
                new_stock = max(0, int(req.daily_stock))
            elif req.dailyStock is not None:
                new_stock = max(0, int(req.dailyStock))
            else:
                new_stock = int(existing["daily_stock"] or 0)

            cur.execute(
                """
                UPDATE cakes
                SET daily_stock = %s,
                    is_available = CASE WHEN %s > 0 OR fulfillment_type = 'PRE_ORDER' THEN TRUE ELSE is_available END
                WHERE cake_id = %s
                RETURNING cake_id, cake_name, daily_stock, fulfillment_type, is_available;
                """,
                (new_stock, new_stock, existing["cake_id"]),
            )
            updated = cur.fetchone()

    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="SALES",
        action_category="INVENTORY_RESTOCK",
        action_title="Quick Restock Daily In-Stock",
        target_ref=f"Cake {updated['cake_name']}",
        details=f"Updated daily showcase stock for '{updated['cake_name']}' from {existing['daily_stock']} to {updated['daily_stock']} units.",
        severity="INFO",
    )
    return ApiResponse.success(
        data={
            "id": str(updated["cake_id"]),
            "cake_id": str(updated["cake_id"]),
            "name": updated["cake_name"],
            "dailyStock": updated["daily_stock"],
            "daily_stock": updated["daily_stock"],
            "fulfillmentType": updated["fulfillment_type"],
            "fulfillment_type": updated["fulfillment_type"],
            "isPublished": updated["is_available"],
        },
        message=f"Stock for '{updated['cake_name']}' updated to {updated['daily_stock']} units.",
    )


@router.delete("/catalog/cakes/{cake_id}", response_model=ApiResponse)
def delete_sales_catalog_cake(cake_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT cake_id, cake_name FROM cakes WHERE cake_id::text = %s LIMIT 1;", (cake_id,))
            existing = cur.fetchone()
            if not existing:
                return ApiResponse.error(message="Cake not found in database")
            cur.execute("UPDATE order_items SET cake_id = NULL WHERE cake_id = %s;", (existing["cake_id"],))
            cur.execute("DELETE FROM cakes WHERE cake_id = %s;", (existing["cake_id"],))

    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="Catalog Cake Deleted",
        target_ref=f"Cake {existing['cake_name']}",
        details=f"Removed cake model '{existing['cake_name']}' from catalog.",
        severity="WARNING",
    )
    return ApiResponse.success(data={"deleted_id": str(existing["cake_id"])}, message=f"Cake '{existing['cake_name']}' deleted from catalog.")


@router.patch("/catalog/cakes/{cake_id}/toggle", response_model=ApiResponse)
def toggle_cake_publish_status(cake_id: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE cakes
                SET is_available = NOT is_available
                WHERE cake_id::text = %s
                RETURNING cake_id, cake_name, is_available;
                """,
                (cake_id,),
            )
            updated = cur.fetchone()
            if not updated:
                return ApiResponse.error(message="Cake not found in database")

    status_str = "Published to Storefront" if updated["is_available"] else "Hidden from Storefront"
    log_system_audit(
        actor_name="Catalog Manager",
        actor_role="ADMIN",
        action_category="CATALOG_MANAGEMENT",
        action_title="Cake Visibility Toggled",
        target_ref=f"Cake {updated['cake_name']}",
        details=f"Cake '{updated['cake_name']}' is now {status_str}.",
        severity="INFO",
    )
    return ApiResponse.success(
        data={
            "cake_id": str(updated["cake_id"]),
            "isPublished": updated["is_available"],
        },
        message=f"Cake '{updated['cake_name']}' is now {status_str}.",
    )



@router.post("/catalog/upload-image", response_model=ApiResponse)
async def upload_catalog_image(file: UploadFile = File(...)):
    """
    Accepts image upload from phone camera, laptop or tablet.
    Saves image to frontend public directory and returns relative URL.
    """
    import os, uuid
    from pathlib import Path

    ext = os.path.splitext(file.filename)[1].lower() if file.filename else ".jpg"
    if ext not in [".jpg", ".jpeg", ".png", ".webp", ".gif"]:
        ext = ".jpg"

    filename = f"cake_upload_{uuid.uuid4().hex[:10]}{ext}"
    base_uploads = os.getenv("UPLOADS_DIR")
    if base_uploads:
        upload_dir = Path(base_uploads) / "cakes"
    else:
        repo_root = Path(__file__).resolve().parents[4]
        fe_uploads = repo_root / "FE_cakeAI" / "public" / "uploads" / "cakes"
        upload_dir = fe_uploads if (repo_root / "FE_cakeAI").is_dir() else (Path(__file__).resolve().parents[3] / "uploads" / "cakes")
    upload_dir.mkdir(parents=True, exist_ok=True)
    target_path = upload_dir / filename

    content = await file.read()
    with open(target_path, "wb") as f:
        f.write(content)

    public_url = f"/uploads/cakes/{filename}"
    return ApiResponse.success(data={"url": public_url, "filename": filename}, message="Image uploaded successfully")


@router.get("/revenue/overview", response_model=ApiResponse)
def get_sales_revenue_overview(time_range: Optional[str] = "TODAY"):
    """
    Returns 100% real sales revenue analytics, hourly/daily velocity curve,
    channel distribution and recent settled transactions directly from PostgreSQL.
    """
    tr = (time_range or "TODAY").upper().strip()
    if tr == "TODAY":
        time_clause = "DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date"
    elif tr == "WEEK":
        time_clause = "p.created_at >= (DATE_TRUNC('week', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok') AT TIME ZONE 'Asia/Bangkok')"
    elif tr == "MONTH":
        time_clause = "p.created_at >= (DATE_TRUNC('month', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok') AT TIME ZONE 'Asia/Bangkok')"
    else:
        tr = "ALL"
        time_clause = "TRUE"

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT
                    COUNT(*) as settled_count,
                    COALESCE(SUM(p.amount), 0) as total_amount,
                    COALESCE(MIN(p.amount), 0) as min_amount,
                    COALESCE(MAX(p.amount), 0) as max_amount,
                    COALESCE(SUM(CASE WHEN UPPER(COALESCE(p.pay_method, '')) LIKE '%VIETQR%' OR UPPER(COALESCE(p.pay_method, '')) LIKE '%SEPAY%' THEN p.amount ELSE 0 END), 0) as vietqr_sum,
                    COALESCE(SUM(CASE WHEN p.pay_method IN ('CASH', 'COD', 'COD_SALES_CHECKOUT') THEN p.amount ELSE 0 END), 0) as cash_sum,
                    COUNT(*) FILTER (WHERE UPPER(COALESCE(o.fulfillment_type, '')) LIKE '%COUNTER%' OR o.order_code LIKE '%POS-%') as counter_orders,
                    COUNT(*) FILTER (WHERE UPPER(COALESCE(o.fulfillment_type, '')) NOT LIKE '%COUNTER%' AND o.order_code NOT LIKE '%POS-%') as online_orders
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND {time_clause};
                """
            )
            pay_stat = cur.fetchone()
            settled_count = int(pay_stat["settled_count"] or 0)
            total_rev = float(pay_stat["total_amount"] or 0.0)
            min_amount = float(pay_stat["min_amount"] or 0.0)
            max_amount = float(pay_stat["max_amount"] or 0.0)
            vietqr_sum = float(pay_stat["vietqr_sum"] or 0.0)
            cash_sum = float(pay_stat["cash_sum"] or 0.0)
            counter_orders = int(pay_stat["counter_orders"] or 0)
            online_orders = int(pay_stat["online_orders"] or 0)

            cur.execute(
                f"""
                SELECT
                    COUNT(*) FILTER (WHERE p.pay_status IN ('SUCCESS', 'PAID')) as paid_cnt,
                    COUNT(*) FILTER (WHERE p.pay_status NOT IN ('SUCCESS', 'PAID', 'REFUNDED')) as pending_cnt
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND {time_clause};
                """
            )
            rec = cur.fetchone()
            paid_cnt = int(rec["paid_cnt"] or 0)
            pending_cnt = int(rec["pending_cnt"] or 0)
            total_attempts = paid_cnt + pending_cnt
            matching_rate = f"{round((paid_cnt / total_attempts) * 100)}%" if total_attempts > 0 else "0%"

            cur.execute(
                f"""
                SELECT
                    CASE
                        WHEN UPPER(COALESCE(o.fulfillment_type, '')) LIKE '%COUNTER%' OR o.order_code LIKE '%POS-%' THEN 'Counter Checkout'
                        WHEN o.blueprint_id IS NOT NULL THEN 'Custom Studio'
                        ELSE 'Cake Menu'
                    END as channel,
                    COUNT(DISTINCT p.payment_id) as orders,
                    COALESCE(SUM(p.amount), 0) as revenue
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND {time_clause}
                GROUP BY channel
                ORDER BY revenue DESC;
                """
            )
            ch_rows = {r["channel"]: {"revenue": float(r["revenue"] or 0), "orders": int(r["orders"] or 0)} for r in cur.fetchall()}

            channel_defs = [
                ("Custom Studio", "#4C0816", "bg-[#4C0816]", "palette"),
                ("Cake Menu", "#B45309", "bg-[#B45309]", "menu_book"),
                ("Counter Checkout", "#C9A45C", "bg-[#C9A45C]", "point_of_sale"),
            ]
            channel_metrics = []
            for cname, color, bar_color, icon in channel_defs:
                stats = ch_rows.get(cname, {"revenue": 0.0, "orders": 0})
                pct = round((stats["revenue"] / total_rev) * 100) if total_rev > 0 else 0
                channel_metrics.append({
                    "name": cname,
                    "revenue": round(stats["revenue"]),
                    "percent": pct,
                    "orders": stats["orders"],
                    "color": color,
                    "barColor": bar_color,
                    "icon": icon,
                })

            if tr == "TODAY":
                cur.execute(
                    f"""
                    SELECT
                        TO_CHAR(DATE_TRUNC('hour', p.created_at AT TIME ZONE 'Asia/Bangkok'), 'HH24:00') as label,
                        COALESCE(SUM(p.amount), 0) as sales,
                        COUNT(*) as orders
                    FROM payments p
                    JOIN orders o ON p.order_id = o.order_id
                    WHERE p.pay_status IN ('SUCCESS', 'PAID')
                      AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                      AND {time_clause}
                    GROUP BY DATE_TRUNC('hour', p.created_at AT TIME ZONE 'Asia/Bangkok')
                    ORDER BY DATE_TRUNC('hour', p.created_at AT TIME ZONE 'Asia/Bangkok') ASC;
                    """
                )
            else:
                cur.execute(
                    f"""
                    SELECT
                        TO_CHAR(DATE(p.created_at AT TIME ZONE 'Asia/Bangkok'), 'DD/MM') as label,
                        DATE(p.created_at AT TIME ZONE 'Asia/Bangkok') as sort_date,
                        COALESCE(SUM(p.amount), 0) as sales,
                        COUNT(*) as orders
                    FROM payments p
                    JOIN orders o ON p.order_id = o.order_id
                    WHERE p.pay_status IN ('SUCCESS', 'PAID')
                      AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                      AND {time_clause}
                    GROUP BY DATE(p.created_at AT TIME ZONE 'Asia/Bangkok')
                    ORDER BY sort_date ASC;
                    """
                )
            curve_rows = cur.fetchall()
            if tr == "TODAY":
                by_hour = {
                    str(r["label"]): {
                        "sales": float(r["sales"] or 0),
                        "orders": int(r["orders"] or 0),
                    }
                    for r in curve_rows
                }
                base_hours = [f"{h:02d}:00" for h in range(8, 22)]
                all_hours = sorted(set(base_hours) | set(by_hour.keys()))
                hourly_data = [
                    {
                        "hour": h,
                        "sales": by_hour.get(h, {}).get("sales", 0.0),
                        "orders": by_hour.get(h, {}).get("orders", 0),
                    }
                    for h in all_hours
                ]
            else:
                hourly_data = [
                    {
                        "hour": r["label"],
                        "sales": float(r["sales"] or 0),
                        "orders": int(r["orders"] or 0),
                    }
                    for r in curve_rows
                ]
            non_zero_buckets = [x for x in hourly_data if x["sales"] > 0]
            if non_zero_buckets:
                peak_bucket = max(non_zero_buckets, key=lambda x: x["sales"])
                peak_label = f"Peak: {peak_bucket['hour']}"
            else:
                peak_label = "No settlements in range"

            cur.execute(
                f"""
                SELECT
                    p.payment_id,
                    p.amount,
                    p.pay_method,
                    p.created_at AT TIME ZONE 'Asia/Bangkok' as local_created_at,
                    o.order_code,
                    o.fulfillment_type,
                    o.blueprint_id,
                    o.order_flow_type,
                    o.delivery_address_snapshot,
                    COALESCE(u.full_name, 'Atelier Customer') as customer_name,
                    COALESCE(oi.cake_name, s.prompt_text, 'Artisanal Cake Order') as spec_name,
                    b.diameter_cm,
                    b.tiers,
                    b.sponge_flavor
                FROM payments p
                JOIN orders o ON p.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN LATERAL (
                    SELECT COALESCE(oi1.cake_name, c1.cake_name) as cake_name
                    FROM order_items oi1
                    LEFT JOIN cakes c1 ON oi1.cake_id = c1.cake_id
                    WHERE oi1.order_id = o.order_id
                    ORDER BY oi1.order_item_id ASC
                    LIMIT 1
                ) oi ON true
                WHERE p.pay_status IN ('SUCCESS', 'PAID')
                  AND o.order_status NOT IN ('CANCELLED', 'REJECTED')
                  AND {time_clause}
                ORDER BY p.created_at DESC
                LIMIT 50;
                """
            )
            tx_rows = cur.fetchall()

    transactions = []
    for r in tx_rows:
        if "COUNTER" in str(r.get("fulfillment_type") or "").upper() or "POS-" in str(r["order_code"]).upper():
            ch_name = "Counter Checkout"
        elif r.get("blueprint_id") is not None:
            ch_name = "Custom Studio"
        else:
            ch_name = "Cake Menu"

        customer_name = r["customer_name"] or "Atelier Customer"
        if r.get("delivery_address_snapshot") and " - " in r["delivery_address_snapshot"]:
            cand = r["delivery_address_snapshot"].split(" - ")[0].strip()
            if cand and len(cand) < 50:
                customer_name = cand

        spec = r.get("spec_name") or "Artisanal Cake Order"
        if r.get("diameter_cm") and r.get("sponge_flavor"):
            spec = f"{r.get('tiers') or 1} Tier • {int(r['diameter_cm'])}cm • {r['sponge_flavor']}"

        time_fmt = "%H:%M" if tr == "TODAY" else "%d/%m %H:%M"
        transactions.append({
            "id": str(r["payment_id"])[:8],
            "orderCode": r["order_code"],
            "time": r["local_created_at"].strftime(time_fmt) if r.get("local_created_at") else "—",
            "customerName": customer_name,
            "channel": ch_name,
            "specification": spec,
            "paymentMethod": "VietQR SePay" if ("VIETQR" in str(r["pay_method"]).upper() or "SEPAY" in str(r["pay_method"]).upper()) else "Cash (COD / Counter)",
            "amount": float(r["amount"] or 0),
            "status": "SETTLED",
        })

    aov = round(total_rev / settled_count) if settled_count > 0 else 0

    return ApiResponse.success(
        data={
            "time_range": tr,
            "today_gross": total_rev,
            "vietqr_sum": vietqr_sum,
            "cash_sum": cash_sum,
            "settled_orders": settled_count,
            "online_orders": online_orders,
            "counter_orders": counter_orders,
            "aov": aov,
            "min_amount": min_amount,
            "max_amount": max_amount,
            "matching_rate": matching_rate,
            "paid_attempts": paid_cnt,
            "pending_attempts": pending_cnt,
            "peak_label": peak_label,
            "channel_metrics": channel_metrics,
            "hourly_curve": hourly_data,
            "transactions": transactions,
        },
        message="Sales revenue overview loaded successfully",
    )


class DelayApologyRequest(BaseModel):
    note: Optional[str] = None
    actor_role: Optional[str] = "STAFF"


@router.post("/orders/{order_id}/send-delay-apology", response_model=ApiResponse)
def send_order_delay_apology(order_id: str, req: Optional[DelayApologyRequest] = None):
    """
    Send a warm, cute apology email directly to the exact email address recorded
    on an overdue/delayed order, promising priority completion as soon as possible.
    """
    clean_id = (order_id or "").strip().replace("#", "")
    is_uuid = False
    try:
        UUID(clean_id)
        is_uuid = True
    except ValueError:
        is_uuid = False

    with get_db() as conn:
        with conn.cursor() as cur:
            if is_uuid:
                cur.execute(
                    """
                    SELECT o.order_id, o.order_code, o.user_id,
                           COALESCE(NULLIF(TRIM(o.notification_email), ''), u.email) AS recipient_email
                    FROM orders o
                    LEFT JOIN users u ON o.user_id = u.user_id
                    WHERE o.order_id = %s::uuid
                    LIMIT 1;
                    """,
                    (clean_id,),
                )
            else:
                cur.execute(
                    """
                    SELECT o.order_id, o.order_code, o.user_id,
                           COALESCE(NULLIF(TRIM(o.notification_email), ''), u.email) AS recipient_email
                    FROM orders o
                    LEFT JOIN users u ON o.user_id = u.user_id
                    WHERE UPPER(REPLACE(o.order_code, '#', '')) = UPPER(%s)
                    LIMIT 1;
                    """,
                    (clean_id,),
                )
            order = cur.fetchone()
            if not order:
                raise HTTPException(status_code=404, detail=f"Order '{order_id}' not found.")

            order_code = str(order["order_code"])
            recipient_email = str(order.get("recipient_email") or "").strip()
            if not recipient_email:
                raise HTTPException(status_code=400, detail=f"Order #{order_code} has no customer email address on file.")

            note_text = (
                (req.note or "").strip()
                if req and req.note
                else "We sincerely apologize for the slight delay — our pastry team has prioritized your cake and will complete it as soon as possible!"
            )

            if order.get("user_id"):
                cur.execute(
                    """
                    INSERT INTO notifications (user_id, title, message, type, link_url)
                    VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                    """,
                    (
                        order["user_id"],
                        f"Priority Update for Order #{order_code}",
                        note_text,
                        f"/track?code={order_code}",
                    ),
                )

    log_system_audit(
        actor_name="Atelier Production Team",
        actor_role=(req.actor_role if req and req.actor_role else "STAFF"),
        action_category="DELAY_APOLOGY_EMAIL",
        action_title="Delay Apology Email Dispatched",
        target_ref=f"Order #{order_code}",
        details=f"Sent cute delay apology email for Order #{order_code} to {recipient_email}.",
        severity="INFO",
    )

    MailService.dispatch_order_email_async(
        order_code=order_code,
        stage_key="DELAY_APOLOGY",
        note=note_text,
    )

    return ApiResponse.success(
        data={
            "order_code": order_code,
            "recipient_email": recipient_email,
            "stage_key": "DELAY_APOLOGY",
            "sent": True,
        },
        message=f"Delay apology email sent to {recipient_email} for Order #{order_code}.",
    )
