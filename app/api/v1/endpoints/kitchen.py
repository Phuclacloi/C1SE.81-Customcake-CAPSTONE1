from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.core.database import get_db
from app.core.security import require_role
from app.schemas.response_envelope import ApiResponse

router = APIRouter()
kitchen_guard = require_role(["KITCHEN", "ADMIN"])


class TaskActionRequest(BaseModel):
    task_id: str


@router.get("/board/tasks", response_model=ApiResponse)
def get_kitchen_tasks(user: dict = Depends(kitchen_guard)):
    """Retrieve baking tickets assigned to Kitchen station."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT pt.production_task_id, pt.order_id, pt.station_type, pt.task_status, 
                       pt.created_at, o.order_code, o.due_time,
                       b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color
                FROM production_tasks pt
                JOIN orders o ON pt.order_id = o.order_id
                LEFT JOIN design_blueprints b ON o.blueprint_id = b.blueprint_id
                WHERE pt.station_type = 'KITCHEN' AND pt.task_status != 'COMPLETED'
                ORDER BY o.due_time ASC;
            """)
            rows = cur.fetchall()
            for r in rows:
                r["production_task_id"] = str(r["production_task_id"])
                r["order_id"] = str(r["order_id"])
    return ApiResponse.success(data=rows, message="Bảng nhiệm vụ trạm Bếp nướng cốt")


@router.post("/board/start", response_model=ApiResponse)
def start_baking(req: TaskActionRequest, user: dict = Depends(kitchen_guard)):
    """Baker claims and starts baking the sponge."""
    baker_id = user["sub"]
    with get_db() as conn:
        with conn.cursor() as cur:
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
def complete_sponge(req: TaskActionRequest, user: dict = Depends(kitchen_guard)):
    """Baker completes sponge and transitions task to Decorator station."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                UPDATE production_tasks
                SET station_type = 'DECOR', task_status = 'PENDING', assigned_staff_id = NULL
                WHERE production_task_id = %s;
            """, (req.task_id,))

    return ApiResponse.success(message="Cốt bánh nướng xong! Lệnh làm bánh đã được chuyển tiếp sang trạm Decor.")
