from typing import Optional
from pydantic import BaseModel
from datetime import datetime
from uuid import UUID


class ProductionTaskResponse(BaseModel):
    production_task_id: UUID
    order_id: UUID
    assigned_staff_id: Optional[UUID] = None
    station_type: str
    task_status: str
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TaskActionRequest(BaseModel):
    task_id: str


class QaInspectionSubmitRequest(BaseModel):
    task_id: str
    cake_pic_url: str
    box_pic_url: str


class QaInspectionResponse(BaseModel):
    inspection_id: UUID
    production_task_id: UUID
    inspected_by_id: UUID
    cake_pic: str
    box_pic: str
    inspected_at: Optional[datetime] = None

    class Config:
        from_attributes = True
