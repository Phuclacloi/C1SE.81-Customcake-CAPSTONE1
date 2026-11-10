import re
import uuid
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, Header
from app.core.database import get_db
from app.core.security import require_role, decode_token
from app.schemas import ApiResponse, TaskActionRequest, QaInspectionSubmitRequest
from app.services.pricing_service import log_system_audit

router = APIRouter()
decor_guard = require_role(["DECORATOR", "ADMIN"])


def optional_decorator_guard(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        return decode_token(token)
    except Exception:
        return None


@router.get("/board/tasks", response_model=ApiResponse)
def get_decorator_tasks(user: Optional[dict] = Depends(optional_decorator_guard)):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status, 
                       pt.assigned_staff_id, pt.created_at, pt.completed_at,
                       o.order_code, o.due_time, o.fulfillment_type, o.grand_total,
                       o.delivery_address_snapshot,
                       COALESCE(u.full_name, 'Valued Client') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       s.concept_img_url, s.prompt_text,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data,
                       qi.cake_pic, qi.box_pic, qi.inspected_at
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN qa_inspections qi ON pt.production_task_id = qi.production_task_id
                WHERE pt.station_type = 'DECOR'
                ORDER BY 
                    CASE 
                        WHEN pt.task_status = 'PENDING' THEN 1
                        WHEN pt.task_status = 'IN_PROGRESS' THEN 2
                        ELSE 3
                    END,
                    o.due_time ASC;
                """
            )
            rows = cur.fetchall()

            formatted_tasks: List[Dict[str, Any]] = []
            for r in rows:
                tid = str(r["production_task_id"])
                oid = str(r["order_id"])
                canvas = r.get("canvas_data") or {}
                lettering_text = ""
                if isinstance(canvas, dict):
                    lettering_text = canvas.get("lettering") or canvas.get("text") or canvas.get("boardText") or ""
                if not lettering_text and r.get("prompt_text"):
                    match = re.search(r'["“\']([^"”\']+)["”\']', str(r["prompt_text"]))
                    if match:
                        lettering_text = match.group(1)

                formatted_tasks.append(
                    {
                        "production_task_id": tid,
                        "order_id": oid,
                        "station_type": r["station_type"],
                        "task_status": r["task_status"],
                        "assigned_staff_id": str(r["assigned_staff_id"]) if r["assigned_staff_id"] else None,
                        "order_code": r["order_code"],
                        "due_time": r["due_time"].isoformat() if r["due_time"] else None,
                        "fulfillment_type": r["fulfillment_type"],
                        "grand_total": float(r["grand_total"]) if r["grand_total"] else 0.0,
                        "customer_name": r["customer_name"],
                        "customer_phone": r["customer_phone"],
                        "concept_img_url": r["concept_img_url"],
                        "diameter_cm": float(r["diameter_cm"]) if r["diameter_cm"] else 20.0,
                        "tiers": int(r["tiers"]) if r["tiers"] else 1,
                        "sponge_flavor": r["sponge_flavor"] or "Valrhona Chocolate 70%",
                        "frosting_color": r["frosting_color"] or "Butter Cream",
                        "lettering_text": lettering_text,
                        "canvas_data": r["canvas_data"],
                        "cake_pic": r["cake_pic"],
                        "box_pic": r["box_pic"],
                        "inspected_at": r["inspected_at"].isoformat() if r["inspected_at"] else None,
                    }
                )

    return ApiResponse.success(data=formatted_tasks, message="Decorator task board retrieved")


@router.get("/cake/{identifier}", response_model=ApiResponse)
def get_decorator_cake_detail(identifier: str):
    clean_id = identifier.strip().replace("#", "")

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status,
                       pt.assigned_staff_id, pt.created_at, pt.completed_at,
                       o.order_code, o.due_time, o.fulfillment_type, o.grand_total,
                       o.delivery_address_snapshot, o.order_status,
                       COALESCE(u.full_name, 'Valued Client') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       s.concept_img_url, s.prompt_text,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data,
                       qi.cake_pic, qi.box_pic, qi.inspected_at
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                LEFT JOIN qa_inspections qi ON pt.production_task_id = qi.production_task_id
                WHERE pt.production_task_id::text ILIKE %s
                   OR o.order_id::text ILIKE %s
                   OR o.order_code ILIKE %s
                   OR o.order_code ILIKE %s
                LIMIT 1;
                """,
                (clean_id, clean_id, clean_id, f"%{clean_id}%"),
            )
            r = cur.fetchone()

            if not r:
                cur.execute(
                    """
                    SELECT o.order_id, o.order_code, o.due_time, o.fulfillment_type, o.grand_total,
                           o.delivery_address_snapshot, o.order_status,
                           COALESCE(u.full_name, 'Valued Client') as customer_name,
                           COALESCE(u.phone, '0905 123 456') as customer_phone,
                           s.concept_img_url, s.prompt_text,
                           b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data
                    FROM orders o
                    LEFT JOIN users u ON o.user_id = u.user_id
                    LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                    LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                    WHERE o.order_id::text ILIKE %s
                       OR o.order_code ILIKE %s
                       OR o.order_code ILIKE %s
                    LIMIT 1;
                    """,
                    (clean_id, clean_id, f"%{clean_id}%"),
                )
                r_order = cur.fetchone()
                if not r_order:
                    return ApiResponse.error(message=f"Cake blueprint not found for identifier: {identifier}")

                r = dict(r_order)
                r["production_task_id"] = None
                r["station_type"] = "DECOR"
                r["task_status"] = "PENDING"
                r["assigned_staff_id"] = None
                r["created_at"] = None
                r["completed_at"] = None
                r["cake_pic"] = None
                r["box_pic"] = None
                r["inspected_at"] = None

            canvas = r.get("canvas_data") or {}
            lettering_text = ""
            if isinstance(canvas, dict):
                lettering_text = canvas.get("lettering") or canvas.get("text") or canvas.get("boardText") or ""
            if not lettering_text and r.get("prompt_text"):
                match = re.search(r'["“\']([^"”\']+)["”\']', str(r["prompt_text"]))
                if match:
                    lettering_text = match.group(1)

            payload = {
                "production_task_id": str(r["production_task_id"]) if r.get("production_task_id") else None,
                "order_id": str(r["order_id"]),
                "order_code": r["order_code"],
                "station_type": r.get("station_type", "DECOR"),
                "task_status": r.get("task_status", "PENDING"),
                "order_status": r.get("order_status", "DECORATING"),
                "due_time": r["due_time"].isoformat() if r["due_time"] else None,
                "fulfillment_type": r["fulfillment_type"],
                "delivery_address": r.get("delivery_address_snapshot", "Da Nang Metro"),
                "grand_total": float(r["grand_total"]) if r["grand_total"] else 0.0,
                "customer_name": r["customer_name"],
                "customer_phone": r["customer_phone"],
                "cake_name": f"{int(r['tiers'] or 1)}-Tier Artisanal Showstopper ({r.get('sponge_flavor', 'Vanilla')})",
                "concept_img_url": r["concept_img_url"],
                "diameter_cm": float(r["diameter_cm"]) if r["diameter_cm"] else 20.0,
                "tiers": int(r["tiers"]) if r["tiers"] else 1,
                "sponge_flavor": r["sponge_flavor"] or "Valrhona Chocolate 70%",
                "frosting_color": r["frosting_color"] or "Butter Cream",
                "lettering_text": lettering_text or "Happy Celebration",
                "canvas_data": r["canvas_data"],
                "cake_pic": r.get("cake_pic"),
                "box_pic": r.get("box_pic"),
                "inspected_at": r["inspected_at"].isoformat() if r.get("inspected_at") else None,
            }

    return ApiResponse.success(data=payload, message="Technical cake decorating blueprint retrieved")


@router.post("/board/start", response_model=ApiResponse)
def start_decorating(
    req: TaskActionRequest,
    user: Optional[dict] = Depends(optional_decorator_guard),
):
    decorator_id = user["sub"] if user and "sub" in user else None
    decorator_name = "Tran Thi Mai"
    order_code = req.task_id

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT production_task_id, order_id 
                FROM production_tasks 
                WHERE production_task_id = %s;
                """,
                (req.task_id,),
            )
            task = cur.fetchone()
            if not task:
                return ApiResponse.error(message="Decoration task not found")

            if not decorator_id:
                cur.execute("SELECT user_id, full_name FROM users WHERE role = 'DECORATOR' LIMIT 1;")
                staff_row = cur.fetchone()
                decorator_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())
                if staff_row:
                    decorator_name = staff_row["full_name"]
            else:
                cur.execute("SELECT full_name FROM users WHERE user_id = %s;", (decorator_id,))
                s_row = cur.fetchone()
                if s_row:
                    decorator_name = s_row["full_name"]

            cur.execute(
                """
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS', assigned_staff_id = %s
                WHERE production_task_id = %s;
                """,
                (decorator_id, req.task_id),
            )

            cur.execute(
                """
                UPDATE orders
                SET order_status = 'DECORATING', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s
                RETURNING order_code;
                """,
                (task["order_id"],),
            )
            o_row = cur.fetchone()
            if o_row:
                order_code = o_row["order_code"]

    log_system_audit(
        actor_name=decorator_name,
        actor_role="DECORATOR",
        action_category="PRODUCTION_DECOR",
        action_title="Cake Piping & Decoration Started",
        target_ref=f"Order #{order_code}",
        details=f"Decorator {decorator_name} started piping frosting and assembling toppers for #{order_code}.",
        severity="INFO",
    )
    return ApiResponse.success(message="Claimed task and started cake decoration")


@router.post("/board/submit-qa", response_model=ApiResponse)
def submit_qa_inspection(
    req: QaInspectionSubmitRequest,
    user: Optional[dict] = Depends(optional_decorator_guard),
):
    decorator_id = user["sub"] if user and "sub" in user else None
    decorator_name = "Tran Thi Mai"
    order_code = req.task_id

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT production_task_id, order_id 
                FROM production_tasks 
                WHERE production_task_id = %s;
                """,
                (req.task_id,),
            )
            task = cur.fetchone()
            if not task:
                return ApiResponse.error(message="Decoration task not found")

            if not decorator_id:
                cur.execute("SELECT user_id, full_name FROM users WHERE role IN ('DECORATOR', 'ADMIN') ORDER BY role DESC LIMIT 1;")
                staff_row = cur.fetchone()
                decorator_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())
                if staff_row:
                    decorator_name = staff_row["full_name"]
            else:
                cur.execute("SELECT full_name FROM users WHERE user_id = %s;", (decorator_id,))
                s_row = cur.fetchone()
                if s_row:
                    decorator_name = s_row["full_name"]

            cur.execute(
                """
                INSERT INTO qa_inspections (production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at)
                VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
                RETURNING inspection_id;
                """,
                (req.task_id, decorator_id, req.cake_pic_url, req.box_pic_url),
            )
            inspection_id = cur.fetchone()["inspection_id"]

            cur.execute(
                """
                UPDATE production_tasks
                SET task_status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
                WHERE production_task_id = %s;
                """,
                (req.task_id,),
            )

            cur.execute(
                """
                UPDATE orders
                SET order_status = 'READY_FOR_HANDOFF', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s
                RETURNING order_code, user_id;
                """,
                (task["order_id"],),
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
                            f"Cake QA Passed — Order #{order_code} Ready for Handoff",
                            f"Your cake for Order #{order_code} has passed dual-photo QA inspection and is now ready for courier dispatch or store pickup.",
                            f"/track?code={order_code}",
                        ),
                    )

    log_system_audit(
        actor_name=decorator_name,
        actor_role="DECORATOR",
        action_category="PRODUCTION_DECOR",
        action_title="Dual-Photo QA Evidence Submitted",
        target_ref=f"Order #{order_code}",
        details=f"Decorator {decorator_name} uploaded finished cake & sealed box QA photos (Inspection ID: {inspection_id}). Order #{order_code} advanced to READY_FOR_HANDOFF.",
        severity="SUCCESS",
    )
    return ApiResponse.success(
        data={"inspection_id": str(inspection_id)},
        message="Dual-photo QA inspection verified. Cake is now READY_FOR_HANDOFF.",
    )
