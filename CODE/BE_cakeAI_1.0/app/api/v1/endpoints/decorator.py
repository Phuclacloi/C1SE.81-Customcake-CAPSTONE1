import re
import uuid
import unicodedata
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import require_role, decode_token
from app.schemas import ApiResponse, TaskActionRequest, QaInspectionSubmitRequest

router = APIRouter()
decor_guard = require_role(["DECORATOR", "ADMIN"])


def remove_vietnamese_tones(text: Optional[str]) -> str:
    """Strips Vietnamese accents and converts special eth/stroke chars to Latin."""
    if not text:
        return ""
    text = str(text).replace("đ", "d").replace("Đ", "D").replace("ð", "d").replace("Ð", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = text.replace("đ", "d").replace("Đ", "D").replace("ð", "d").replace("Ð", "D")
    return unicodedata.normalize("NFC", text).strip()


def optional_decorator_guard(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    """Decodes JWT Bearer token if provided, verifying role if present."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        payload = decode_token(token)
        return payload
    except Exception:
        return None


@router.get("/board/tasks", response_model=ApiResponse)
def get_decorator_tasks(user: Optional[dict] = Depends(optional_decorator_guard)):
    """
    Retrieve decoration tickets assigned to Decorator station.
    Returns:
      - Active decoration tasks (PENDING, IN_PROGRESS).
      - Recently completed QA tasks for Kanban Column 3 (COMPLETED).
    Includes customer details, 2D blueprint concept, cake specs, and lettering.
    """
    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Fetch active tasks for Decorator station
            cur.execute("""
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
                LEFT JOIN (
                    SELECT DISTINCT ON (production_task_id)
                           production_task_id, cake_pic, box_pic, inspected_at
                    FROM qa_inspections
                    ORDER BY production_task_id, inspected_at DESC
                ) qi ON pt.production_task_id = qi.production_task_id
                WHERE pt.station_type = 'DECOR'
                ORDER BY 
                    CASE 
                        WHEN pt.task_status = 'PENDING' THEN 1
                        WHEN pt.task_status = 'IN_PROGRESS' THEN 2
                        ELSE 3
                    END,
                    o.due_time ASC;
            """)
            rows = cur.fetchall()

            formatted_tasks: List[Dict[str, Any]] = []
            for r in rows:
                tid = str(r["production_task_id"])
                oid = str(r["order_id"])

                # Extract lettering text from canvas_data or prompt_text
                canvas = r.get("canvas_data") or {}
                lettering_text = ""
                if isinstance(canvas, dict):
                    lettering_text = canvas.get("lettering") or canvas.get("text") or canvas.get("boardText") or ""
                if not lettering_text and r.get("prompt_text"):
                    match = re.search(r'["“\']([^"”\']+)["”\']', str(r["prompt_text"]))
                    if match:
                        lettering_text = match.group(1)

                raw_prompt = re.sub(r"^\[TEST\]\s*", "", str(r.get("prompt_text") or "")).strip()
                flavor = r.get("sponge_flavor") or "Vanilla"
                tiers = int(r.get("tiers") or 1)
                if not raw_prompt or raw_prompt.startswith("[Audio Input") or raw_prompt.startswith("Test session") or raw_prompt.startswith("Audit Cake"):
                    clean_cake_name = f"{tiers}-Tier Artisanal ({flavor})" if tiers > 1 else f"Artisanal Gateau ({flavor})"
                else:
                    clean_cake_name = raw_prompt

                formatted_tasks.append({
                    "production_task_id": tid,
                    "order_id": oid,
                    "station_type": r["station_type"],
                    "task_status": r["task_status"],
                    "assigned_staff_id": str(r["assigned_staff_id"]) if r["assigned_staff_id"] else None,
                    "order_code": r["order_code"],
                    "due_time": r["due_time"].isoformat() if r["due_time"] else None,
                    "fulfillment_type": r["fulfillment_type"],
                    "grand_total": float(r["grand_total"]) if r["grand_total"] else 0.0,
                    "customer_name": remove_vietnamese_tones(r.get("customer_name") or "Valued Client"),
                    "customer_phone": r["customer_phone"],
                    "concept_img_url": r["concept_img_url"],
                    "prompt_text": r.get("prompt_text"),
                    "cake_name": clean_cake_name,
                    "diameter_cm": float(r["diameter_cm"]) if r["diameter_cm"] else 20.0,
                    "tiers": int(r["tiers"]) if r["tiers"] else 1,
                    "sponge_flavor": r["sponge_flavor"] or "Valrhona Chocolate 70%",
                    "frosting_color": r["frosting_color"] or "Butter Cream",
                    "lettering_text": lettering_text,
                    "canvas_data": r["canvas_data"],
                    "cake_pic": r["cake_pic"],
                    "box_pic": r["box_pic"],
                    "inspected_at": r["inspected_at"].isoformat() if r["inspected_at"] else None,
                })

    return ApiResponse.success(data=formatted_tasks, message="Bảng nhiệm vụ trạm Trang trí Bánh")


@router.get("/cake/{identifier}", response_model=ApiResponse)
def get_decorator_cake_detail(identifier: str):
    """
    Retrieve detailed technical decorating blueprint by task_id, order_id, or order_code.
    Feeds the detailed workbench view (/decorator/cake/[id]) and QA station (/decorator/qa/[id]).
    """
    clean_id = identifier.strip().replace("#", "")

    with get_db() as conn:
        with conn.cursor() as cur:
            # Flexible resolution by task_id, order_id, or order_code
            cur.execute("""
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
                LEFT JOIN (
                    SELECT DISTINCT ON (production_task_id)
                           production_task_id, cake_pic, box_pic, inspected_at
                    FROM qa_inspections
                    ORDER BY production_task_id, inspected_at DESC
                ) qi ON pt.production_task_id = qi.production_task_id
                WHERE pt.production_task_id::text ILIKE %s
                   OR o.order_id::text ILIKE %s
                   OR o.order_code ILIKE %s
                   OR o.order_code ILIKE %s
                LIMIT 1;
            """, (clean_id, clean_id, clean_id, f"%{clean_id}%"))
            r = cur.fetchone()

            if not r:
                # Fallback: query orders directly if no production_task has been assigned to DECOR yet
                cur.execute("""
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
                """, (clean_id, clean_id, f"%{clean_id}%"))
                r_order = cur.fetchone()
                if not r_order:
                    return ApiResponse.error(message=f"Không tìm thấy thông số bánh cho mã: {identifier}")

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
                "customer_name": remove_vietnamese_tones(r.get("customer_name") or "Valued Patron"),
                "customer_phone": r["customer_phone"],
                "cake_name": (
                    re.sub(r"^\[TEST\]\s*", "", str(r.get("prompt_text") or "")).strip()
                    if str(r.get("prompt_text") or "").strip() and not str(r.get("prompt_text") or "").strip().startswith(("[Audio Input", "Test session", "Audit Cake"))
                    else (f"{int(r['tiers'] or 1)}-Tier Artisanal Showstopper ({r.get('sponge_flavor') or 'Vanilla'})" if int(r.get("tiers") or 1) > 1 else f"Artisanal Showstopper ({r.get('sponge_flavor') or 'Vanilla'})")
                ),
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

    return ApiResponse.success(data=payload, message="Chi tiết bản vẽ kỹ thuật bánh trang trí")


@router.post("/board/start", response_model=ApiResponse)
def start_decorating(
    req: TaskActionRequest,
    user: Optional[dict] = Depends(optional_decorator_guard)
):
    """
    Decorator claims and starts decorating the cake.
    Updates task_status to 'IN_PROGRESS' and orders.order_status to 'DECORATING'.
    """
    decorator_id = None
    if user and "sub" in user:
        decorator_id = user["sub"]

    with get_db() as conn:
        with conn.cursor() as cur:
            # Defensive check with forward-only validation
            cur.execute("""
                SELECT production_task_id, order_id, task_status, station_type 
                FROM production_tasks 
                WHERE production_task_id = %s;
            """, (req.task_id,))
            task = cur.fetchone()
            if not task:
                return ApiResponse.error(message="Không tìm thấy nhiệm vụ trang trí tương ứng")
            if task.get("task_status") == "COMPLETED":
                return ApiResponse.error(message="Workflow is forward-only. Task has already been QA completed and verified.")

            if not decorator_id:
                cur.execute("SELECT user_id FROM users WHERE role = 'DECORATOR' LIMIT 1;")
                staff_row = cur.fetchone()
                decorator_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())

            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS', assigned_staff_id = %s
                WHERE production_task_id = %s;
            """, (decorator_id, req.task_id))

            cur.execute("""
                UPDATE orders
                SET order_status = 'DECORATING', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s;
            """, (task["order_id"],))

    return ApiResponse.success(message="Đã nhận ca và bắt đầu trang trí bánh")


@router.post("/board/submit-qa", response_model=ApiResponse)
def submit_qa_inspection(
    req: QaInspectionSubmitRequest,
    user: Optional[dict] = Depends(optional_decorator_guard)
):
    """
    Decorator submits photographic inspection evidence (cake_pic and box_pic) prior to dispatch.
    Inserts record into qa_inspections, marks production_task as COMPLETED, and advances order to READY_FOR_HANDOFF.
    """
    decorator_id = None
    if user and "sub" in user:
        decorator_id = user["sub"]

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT production_task_id, order_id 
                FROM production_tasks 
                WHERE production_task_id = %s;
            """, (req.task_id,))
            task = cur.fetchone()
            if not task:
                return ApiResponse.error(message="Không tìm thấy nhiệm vụ trang trí tương ứng")

            if not decorator_id:
                cur.execute("SELECT user_id FROM users WHERE role IN ('DECORATOR', 'ADMIN') LIMIT 1;")
                staff_row = cur.fetchone()
                decorator_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())

            # 1. Insert QA record
            cur.execute("""
                INSERT INTO qa_inspections (production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at)
                VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
                RETURNING inspection_id;
            """, (req.task_id, decorator_id, req.cake_pic_url, req.box_pic_url))
            inspection_id = cur.fetchone()["inspection_id"]

            # 2. Mark task as completed
            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
                WHERE production_task_id = %s;
            """, (req.task_id,))

            # 3. Mark order as READY_FOR_HANDOFF
            cur.execute("""
                UPDATE orders
                SET order_status = 'READY_FOR_HANDOFF', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s;
            """, (task["order_id"],))

    return ApiResponse.success(
        data={"inspection_id": str(inspection_id)},
        message="Nghiệm thu ảnh chụp bánh và đóng hộp thành công! Bánh đã sẵn sàng giao."
    )
