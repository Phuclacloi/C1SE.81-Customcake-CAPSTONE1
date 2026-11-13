from typing import Optional, Dict, Any
import uuid
from fastapi import APIRouter, Depends, Header, HTTPException, status, Request
from app.core.database import get_db
from app.core.security import decode_token, require_role
from app.services.feasibility_service import FeasibilityRuleEngine
from app.services.mail_service import MailService
from app.schemas.response_envelope import ApiResponse
from app.schemas.task_schema import (
    FeasibilityValidateRequest,
    ProductionTaskClaimRequest,
    QaInspectionCreateRequest,
)

router = APIRouter()


def optional_staff_user(authorization: Optional[str] = Header(None)) -> Optional[Dict[str, Any]]:
    """Extracts staff payload from JWT Bearer token if provided, otherwise returns None."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split("Bearer ", 1)[1].strip()
    try:
        return decode_token(token)
    except Exception:
        return None


# ==============================================================================
# ENDPOINT 1: POST /feasibility/validate
# ==============================================================================
@router.post("/feasibility/validate", response_model=ApiResponse)
def validate_cake_feasibility(req: FeasibilityValidateRequest):
    """
    Feasibility Engine (Author: Thông - CustomCakeAI Lead Engineer - RQ3).
    Analyzes cake structure from 2D Canvas or raw specifications against 3 physical laws:
      1. Tỷ lệ đường kính & bước bậc tầng (Anti Top-Heavy, Delta >= 4-6cm).
      2. Độ chịu tải cốt bánh (Chiffon max 2 tiers vs Butter Cake 3-4 tiers).
      3. Tỉ lệ chiều cao / đường kính đế (Aspect Ratio <= 1.8).
    Returns feasibility decision, violations, warnings, and smart suggestions.
    """
    result = FeasibilityRuleEngine.check_integrity(
        diameter_cm=req.base_diameter_cm or req.diameter_cm,
        tiers=req.tiers or 1,
        sponge_flavor=req.sponge_flavor or "Butter Cake",
        frosting_color=req.frosting_color,
        total_height_cm=req.total_height_cm,
        tiers_info=req.tiers_info,
        canvas_data=req.canvas_data
    )

    msg = "Bản vẽ đạt tiêu chuẩn vật lý an toàn" if result["is_feasible"] else "Phát hiện nguy cơ sập kết cấu vật lý!"
    return ApiResponse.success(data=result, message=msg)


# ==============================================================================
# ENDPOINT 2: POST /production-tasks/{task_id}/claim
# ==============================================================================
@router.post("/production-tasks/{task_id}/claim", response_model=ApiResponse)
def claim_production_task(
    task_id: str,
    req: Optional[ProductionTaskClaimRequest] = None,
    user: Optional[Dict[str, Any]] = Depends(optional_staff_user)
):
    """
    Baker / Decorator claims and locks a production task ticket.
    Assigns assigned_staff_id, updates task_status to 'IN_PROGRESS',
    and updates order_status to 'BAKING' (Kitchen) or 'DECORATING' (Decorator).
    """
    staff_id = None
    if user and "sub" in user:
        staff_id = user["sub"]
    elif req and req.staff_id:
        staff_id = req.staff_id

    # Fallback to an active staff member in DB if token/staff_id omitted
    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Verify production task exists
            cur.execute("""
                SELECT production_task_id, order_id, station_type, task_status, assigned_staff_id
                FROM production_tasks
                WHERE production_task_id = %s;
            """, (task_id,))
            task = cur.fetchone()

            if not task:
                return ApiResponse.error(message=f"Không tìm thấy nhiệm vụ sản xuất với ID: {task_id}")

            station_type = task["station_type"]

            # If no staff_id provided, resolve from database by station_type
            if not staff_id:
                role_needed = "KITCHEN" if station_type == "KITCHEN" else "DECORATOR"
                cur.execute("SELECT user_id FROM users WHERE role = %s LIMIT 1;", (role_needed,))
                fallback_user = cur.fetchone()
                if fallback_user:
                    staff_id = str(fallback_user["user_id"])
                else:
                    staff_id = str(uuid.uuid4())

            # 2. Claim task
            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'IN_PROGRESS',
                    assigned_staff_id = %s
                WHERE production_task_id = %s
                RETURNING production_task_id, order_id, station_type, task_status, assigned_staff_id;
            """, (staff_id, task_id))
            updated_task = cur.fetchone()

            # 3. Synchronize Order Status
            next_order_status = "BAKING" if station_type == "KITCHEN" else "DECORATING"
            cur.execute("""
                UPDATE orders
                SET order_status = %s, updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s
                RETURNING order_code;
            """, (next_order_status, task["order_id"]))
            o_upd = cur.fetchone()

    if o_upd and o_upd.get("order_code"):
        MailService.dispatch_order_email_async(
            order_code=o_upd["order_code"],
            stage_key="BAKING" if station_type == "KITCHEN" else "DECORATING_STARTED",
        )

    updated_task["production_task_id"] = str(updated_task["production_task_id"])
    updated_task["order_id"] = str(updated_task["order_id"])
    updated_task["assigned_staff_id"] = str(updated_task["assigned_staff_id"]) if updated_task["assigned_staff_id"] else None

    station_label = "Bếp nướng" if station_type == "KITCHEN" else "Trang trí (Decor)"
    return ApiResponse.success(
        data=updated_task,
        message=f"Thợ đã nhận ca làm việc tại trạm {station_label} thành công!"
    )


# ==============================================================================
# ENDPOINT 3: POST /qa/inspections
# ==============================================================================
@router.post("/qa/inspections", response_model=ApiResponse)
def record_qa_inspection(
    req: QaInspectionCreateRequest,
    user: Optional[Dict[str, Any]] = Depends(optional_staff_user)
):
    """
    Head Chef / Decorator submits photographic QA evidence prior to dispatch.
    Saves product cake image (cake_pic) and packaged box image (box_pic) into qa_inspections,
    marks production_task as 'COMPLETED', and updates order to 'READY_FOR_HANDOFF'.
    """
    resolved_task_id = req.task_id or req.production_task_id
    cake_pic = req.cake_pic or req.cake_pic_url
    box_pic = req.box_pic or req.box_pic_url

    if not resolved_task_id:
        return ApiResponse.error(message="Thiếu thông tin task_id hoặc production_task_id")

    if not cake_pic or not box_pic:
        return ApiResponse.error(message="Bắt buộc phải có đủ 2 ảnh: ảnh bánh hoàn thiện (cake_pic) và ảnh bánh trong hộp (box_pic) trước khi xuất xưởng!")

    inspected_by_id = None
    if user and "sub" in user:
        inspected_by_id = user["sub"]

    with get_db() as conn:
        with conn.cursor() as cur:
            # 1. Check production task exists
            cur.execute("""
                SELECT production_task_id, order_id, station_type, task_status
                FROM production_tasks
                WHERE production_task_id = %s;
            """, (resolved_task_id,))
            task = cur.fetchone()

            if not task:
                return ApiResponse.error(message=f"Không tìm thấy nhiệm vụ sản xuất với ID: {resolved_task_id}")

            # Resolve inspector staff
            if not inspected_by_id:
                cur.execute("SELECT user_id FROM users WHERE role IN ('KITCHEN', 'DECORATOR', 'ADMIN') LIMIT 1;")
                staff_row = cur.fetchone()
                inspected_by_id = str(staff_row["user_id"]) if staff_row else str(uuid.uuid4())

            # 2. Insert into qa_inspections table
            cur.execute("""
                INSERT INTO qa_inspections (production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at)
                VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
                RETURNING inspection_id, production_task_id, inspected_by_id, cake_pic, box_pic, inspected_at;
            """, (resolved_task_id, inspected_by_id, cake_pic, box_pic))
            inspection_record = cur.fetchone()

            # 3. Mark production task as COMPLETED
            cur.execute("""
                UPDATE production_tasks
                SET task_status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP
                WHERE production_task_id = %s;
            """, (resolved_task_id,))

            # 4. Advance order to READY_FOR_HANDOFF
            cur.execute("""
                UPDATE orders
                SET order_status = 'READY_FOR_HANDOFF', updated_at = CURRENT_TIMESTAMP
                WHERE order_id = %s
                RETURNING order_code;
            """, (task["order_id"],))
            o_qa = cur.fetchone()

    if o_qa and o_qa.get("order_code"):
        MailService.dispatch_order_email_async(
            order_code=o_qa["order_code"],
            stage_key="READY_FOR_HANDOFF",
            extra_photos=[cake_pic, box_pic],
        )

    inspection_record["inspection_id"] = str(inspection_record["inspection_id"])
    inspection_record["production_task_id"] = str(inspection_record["production_task_id"])
    inspection_record["inspected_by_id"] = str(inspection_record["inspected_by_id"])
    inspection_record["inspected_at"] = inspection_record["inspected_at"].isoformat() if inspection_record["inspected_at"] else None

    return ApiResponse.success(
        data=inspection_record,
        message="Nghiệm thu chất lượng xuất xưởng thành công! Đã lưu 2 ảnh bằng chứng và sẵn sàng bàn giao vận chuyển."
    )
