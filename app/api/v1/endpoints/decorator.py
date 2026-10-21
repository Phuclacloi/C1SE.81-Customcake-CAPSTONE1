from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import require_role
from app.schemas.response_envelope import ApiResponse

router = APIRouter()
decor_guard = require_role(["DECORATOR", "ADMIN"])


class DecorActionRequest(BaseModel):
    task_id: str


class QaInspectionRequest(BaseModel):
    task_id: str
    cake_pic_url: str
    box_pic_url: str


@router.get("/board/tasks", response_model=ApiResponse)
def get_decorator_tasks(user: dict = Depends(decor_guard)):
    """Retrieve decoration tickets assigned to Decorator station."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status, 
                       pt.created_at, o.order_code, o.due_time,
                       s.concept_img_url, b.diameter_cm, b.tiers, b.frosting_color
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                WHERE pt.station_type = 'DECOR' AND pt.task_status != 'COMPLETED'
                ORDER BY o.due_time ASC;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["production_task_id"] = str(r["production_task_id"])
                r["order_id"] = str(r["order_id"])
    return ApiResponse.success(data=rows, message="Bảng nhiệm vụ trạm Trang trí Bánh")


@router.post("/board/start", response_model=ApiResponse)
def start_decorating(req: DecorActionRequest, user: dict = Depends(decor_guard)):
    """Decorator claims and starts decorating the cake."""
    decorator_id = user["sub"]
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS', assigned_staff_id = %s
                WHERE production_task_id = %s;
            """, (decorator_id, req.task_id))

            cur.execute("""
                UPDATE orders
                SET order_status = 'DECORATING', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = (SELECT order_id FROM production_tasks WHERE production_task_id = %s);
            """, (req.task_id,))

    return ApiResponse.success(message="Đã nhận ca và bắt đầu trang trí bánh")


@router.post("/board/submit-qa", response_model=ApiResponse)
def submit_qa_inspection(req: QaInspectionRequest, user: dict = Depends(decor_guard)):
    """Decorator submits photographic inspection evidence (cake_pic and box_pic) prior to dispatch."""
    decorator_id = user["sub"]
    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Insert QA record
            cur.execute("""
                INSERT INTO qa_inspections (production_task_id, inspected_by_id, cake_pic, box_pic)
                VALUES (%s, %s, %s, %s)
                RETURNING inspection_id;
            """, (req.task_id, decorator_id, req.cake_pic_url, req.box_pic_url))

            # 2. Mark task as completed
            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
                WHERE production_task_id = %s;
            """, (req.task_id,))

            # 3. Mark order as COMPLETED_QA -> READY_FOR_HANDOFF
            cur.execute("""
                UPDATE orders
                SET order_status = 'READY_FOR_HANDOFF', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = (SELECT order_id FROM production_tasks WHERE production_task_id = %s);
            """, (req.task_id,))

    return ApiResponse.success(message="Nghiệm thu ảnh chụp bánh và đóng hộp thành công! Bánh đã sẵn sàng giao.")
