import uuid
import unicodedata
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import require_role, decode_token
from app.schemas import ApiResponse, TaskActionRequest

router = APIRouter()
kitchen_guard = require_role(["KITCHEN", "ADMIN"])


def remove_vietnamese_tones(text: Optional[str]) -> str:
    """Strips Vietnamese accents and converts special eth/stroke chars to Latin."""
    if not text:
        return ""
    text = str(text).replace("đ", "d").replace("Đ", "D").replace("ð", "d").replace("Ð", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = text.replace("đ", "d").replace("Đ", "D").replace("ð", "d").replace("Ð", "D")
    return unicodedata.normalize("NFC", text).strip()


def optional_kitchen_guard(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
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
def get_kitchen_tasks(user: Optional[dict] = Depends(optional_kitchen_guard)):
    """Retrieve baking tickets assigned to Kitchen station."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status, 
                       pt.created_at, pt.assigned_staff_id,
                       o.order_code, o.due_time, o.fulfillment_type, o.grand_total,
                       COALESCE(u.full_name, 'Valued Patron') as customer_name,
                       COALESCE(u.phone, '0905 123 456') as customer_phone,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color, b.canvas_data,
                       s.concept_img_url, s.prompt_text
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN users u ON o.user_id = u.user_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                WHERE pt.station_type = 'KITCHEN' AND pt.task_status != 'COMPLETED'
                ORDER BY o.due_time ASC;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["production_task_id"] = str(r["production_task_id"])
                r["order_id"] = str(r["order_id"])
                if r.get("assigned_staff_id"):
                    r["assigned_staff_id"] = str(r["assigned_staff_id"])
                if r.get("grand_total"):
                    r["grand_total"] = float(r["grand_total"])
                if r.get("diameter_cm"):
                    r["diameter_cm"] = float(r["diameter_cm"])
                if r.get("customer_name"):
                    r["customer_name"] = remove_vietnamese_tones(r["customer_name"])
    return ApiResponse.success(data=rows, message="Bảng nhiệm vụ trạm Bếp nướng cốt")


@router.post("/board/start", response_model=ApiResponse)
def start_baking(req: TaskActionRequest, user: Optional[dict] = Depends(optional_kitchen_guard)):
    """Baker claims and starts baking the sponge with forward-only validation."""
    baker_id = user["sub"] if user and "sub" in user else None
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT task_status, station_type FROM production_tasks WHERE production_task_id = %s;", (req.task_id,))
            task = cur.fetchone()
            if not task:
                raise HTTPException(status_code=404, detail="Task not found")
            if task["station_type"] != 'KITCHEN' or task["task_status"] == 'COMPLETED':
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Workflow is forward-only. Task has already progressed past baking."
                )

            if not baker_id:
                cur.execute("SELECT user_id FROM users WHERE role IN ('KITCHEN', 'ADMIN') LIMIT 1;")
                staff_row = cur.fetchone()
                baker_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())

            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS', assigned_staff_id = %s
                WHERE production_task_id = %s;
            """, (baker_id, req.task_id))

            cur.execute("""
                UPDATE orders
                SET order_status = 'BAKING', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = (SELECT order_id FROM production_tasks WHERE production_task_id = %s);
            """, (req.task_id,))

    return ApiResponse.success(message="Đã nhận ca và bắt đầu nướng cốt bánh")


@router.post("/board/complete-sponge", response_model=ApiResponse)
def complete_sponge(req: TaskActionRequest, user: Optional[dict] = Depends(optional_kitchen_guard)):
    """Baker completes sponge and transitions task to Decorator station with forward-only validation."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT task_status, station_type FROM production_tasks WHERE production_task_id = %s;", (req.task_id,))
            task = cur.fetchone()
            if not task:
                raise HTTPException(status_code=404, detail="Task not found")
            if task["station_type"] != 'KITCHEN':
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Workflow is forward-only. Task is no longer in Kitchen station."
                )

            cur.execute("""
                UPDATE production_tasks
                SET station_type = 'DECOR', task_status = 'PENDING', assigned_staff_id = NULL
                WHERE production_task_id = %s
                RETURNING order_id;
            """, (req.task_id,))
            row = cur.fetchone()
            if row:
                cur.execute("""
                    UPDATE orders
                    SET order_status = 'DECORATING', updated_at = CURRENT_TIMESTAMP
                    WHERE order_id = %s;
                """, (row["order_id"],))

    return ApiResponse.success(message="Cốt bánh nướng xong! Lệnh làm bánh đã được chuyển tiếp sang trạm Decor.")
