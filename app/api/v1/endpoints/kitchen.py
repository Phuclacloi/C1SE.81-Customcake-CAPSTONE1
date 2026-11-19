import uuid
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, Header
from app.core.database import get_db
from app.core.security import require_role, decode_token
from app.schemas import ApiResponse, TaskActionRequest
from app.services.mail_service import MailService
from app.services.pricing_service import log_system_audit

router = APIRouter()
kitchen_guard = require_role(["KITCHEN", "ADMIN"])


def optional_kitchen_guard(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        return decode_token(token)
    except Exception:
        return None


@router.get("/board/tasks", response_model=ApiResponse)
def get_kitchen_tasks(user: Optional[dict] = Depends(optional_kitchen_guard)):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status, 
                       pt.created_at, pt.assigned_staff_id,
                       o.order_code, o.due_time, o.fulfillment_type, o.grand_total, o.order_flow_type,
                       COALESCE(u.full_name, 'Valued Patron') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       COALESCE(b.diameter_cm, oi.selected_size_cm) as diameter_cm,
                       b.tiers, b.sponge_flavor,
                       COALESCE(b.frosting_color, oi.frosting_color) as frosting_color,
                       b.canvas_data,
                       oi.lettering_text as item_lettering,
                       COALESCE(oi.image_url, s.concept_img_url, c.image_url) as concept_img_url,
                       COALESCE(oi.cake_name, s.prompt_text, c.cake_name) as prompt_text,
                       COALESCE(oi.cake_name, c.cake_name) as catalog_cake_name
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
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
                WHERE pt.station_type = 'KITCHEN' AND pt.task_status != 'COMPLETED'
                ORDER BY COALESCE(pt.created_at, o.updated_at, o.created_at) DESC;
                """
            )
            rows = cur.fetchall()
            items_by_order = {}
            if rows:
                order_ids = [str(r["order_id"]) for r in rows]
                cur.execute(
                    """
                    SELECT oi.order_id::text as order_id, oi.quantity, oi.selected_size_cm,
                           oi.frosting_color, oi.lettering_text, oi.item_fulfillment_type,
                           COALESCE(oi.cake_name, s.prompt_text, c.cake_name, 'Artisan Cake') as cake_name,
                           COALESCE(oi.image_url, s.concept_img_url, c.image_url) as image_url,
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
                    WHERE oi.order_id = ANY(%s::uuid[])
                    ORDER BY CASE WHEN oi.item_fulfillment_type = 'PRE_ORDER' THEN 0 ELSE 1 END, oi.order_item_id ASC;
                    """,
                    (order_ids,),
                )
                for it in cur.fetchall():
                    oid_key = it["order_id"]
                    items_by_order.setdefault(oid_key, []).append({
                        "cake_name": it["cake_name"],
                        "quantity": int(it["quantity"] or 1),
                        "selected_size_cm": float(it["selected_size_cm"]) if it.get("selected_size_cm") is not None else None,
                        "frosting_color": it.get("frosting_color"),
                        "lettering_text": it.get("lettering_text"),
                        "item_fulfillment_type": it.get("item_fulfillment_type") or "PRE_ORDER",
                        "image_url": it.get("image_url"),
                        "is_custom": bool(it.get("is_custom")),
                    })
            for r in rows:
                r["production_task_id"] = str(r["production_task_id"])
                r["order_id"] = str(r["order_id"])
                if r.get("assigned_staff_id"):
                    r["assigned_staff_id"] = str(r["assigned_staff_id"])
                if r.get("grand_total"):
                    r["grand_total"] = float(r["grand_total"])
                if r.get("diameter_cm"):
                    r["diameter_cm"] = float(r["diameter_cm"])
                row_items = items_by_order.get(r["order_id"], [])
                r["order_items"] = row_items
                r["item_count"] = len(row_items)
                if len(row_items) > 1 and r.get("prompt_text"):
                    r["items_summary"] = ", ".join(
                        f"{it['quantity']}x {it['cake_name']}" for it in row_items
                    )
    return ApiResponse.success(data=rows, message="Kitchen baking task board retrieved")


@router.post("/board/start", response_model=ApiResponse)
def start_baking(req: TaskActionRequest, user: Optional[dict] = Depends(optional_kitchen_guard)):
    baker_id = user["sub"] if user and "sub" in user else None
    baker_name = "Le Van Hung"
    order_code = req.task_id
    with get_db() as conn:
        with conn.cursor() as cur:
            if not baker_id:
                cur.execute("SELECT user_id, full_name FROM users WHERE role IN ('KITCHEN', 'ADMIN') ORDER BY role DESC LIMIT 1;")
                staff_row = cur.fetchone()
                baker_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())
                if staff_row:
                    baker_name = staff_row["full_name"]
            else:
                cur.execute("SELECT full_name FROM users WHERE user_id = %s;", (baker_id,))
                s_row = cur.fetchone()
                if s_row:
                    baker_name = s_row["full_name"]

            cur.execute(
                """
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS', assigned_staff_id = %s
                WHERE production_task_id = %s
                RETURNING order_id;
                """,
                (baker_id, req.task_id),
            )
            t_row = cur.fetchone()
            if t_row:
                cur.execute(
                    """
                    UPDATE orders
                    SET order_status = 'BAKING', updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s
                    RETURNING order_code;
                    """,
                    (t_row["order_id"],),
                )
                o_row = cur.fetchone()
                if o_row:
                    order_code = o_row["order_code"]

    log_system_audit(
        actor_name=baker_name,
        actor_role="KITCHEN",
        action_category="PRODUCTION_KITCHEN",
        action_title="Sponge Baking Started",
        target_ref=f"Order #{order_code}",
        details=f"Kitchen staff {baker_name} claimed task {req.task_id} and started sponge baking for #{order_code}.",
        severity="INFO",
    )
    if t_row:
        MailService.dispatch_order_email_async(
            order_code=order_code,
            stage_key="BAKING",
            actor_name=baker_name,
        )
    return ApiResponse.success(message="Claimed task and started sponge baking")


@router.post("/board/complete-sponge", response_model=ApiResponse)
def complete_sponge(req: TaskActionRequest, user: Optional[dict] = Depends(optional_kitchen_guard)):
    baker_name = "Le Van Hung"
    order_code = req.task_id
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE production_tasks
                SET station_type = 'DECOR', task_status = 'PENDING', assigned_staff_id = NULL
                WHERE production_task_id = %s
                RETURNING order_id;
                """,
                (req.task_id,),
            )
            row = cur.fetchone()
            if row:
                cur.execute(
                    """
                    UPDATE orders
                    SET order_status = 'DECORATING', updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s
                    RETURNING order_code, user_id;
                    """,
                    (row["order_id"],),
                )
                o_row = cur.fetchone()
                if o_row:
                    order_code = o_row["order_code"]
                    if o_row.get("user_id"):
                        cur.execute(
                            """
                            INSERT INTO notifications (user_id, title, message, type, link_url)
                            VALUES (%s, %s, %s, 'ORDER_STATUS', %s);
                            """,
                            (
                                o_row["user_id"],
                                f"Sponge Baked — Order #{order_code} in Decoration",
                                f"Your cake sponge for #{order_code} has completed baking and cooling. It is now at the Cake Decoration Bench (NV-DECOR).",
                                f"/track?code={order_code}",
                            ),
                        )

    log_system_audit(
        actor_name=baker_name,
        actor_role="KITCHEN",
        action_category="PRODUCTION_KITCHEN",
        action_title="Sponge Completed & Handed Off to Decor",
        target_ref=f"Order #{order_code}",
        details=f"Completed sponge baking and structural cooling for #{order_code}. Transferred to Decorator Bench (NV-DECOR).",
        severity="SUCCESS",
    )
    if row:
        MailService.dispatch_order_email_async(
            order_code=order_code,
            stage_key="DECORATING",
            actor_name=baker_name,
        )
    return ApiResponse.success(message="Sponge baking complete. Order transferred to Decorator station.")
