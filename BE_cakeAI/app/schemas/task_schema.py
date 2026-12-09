from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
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


class ProductionTaskClaimRequest(BaseModel):
    staff_id: Optional[str] = None
    notes: Optional[str] = None


class QaInspectionSubmitRequest(BaseModel):
    task_id: str
    cake_pic_url: str
    box_pic_url: str


class QaInspectionCreateRequest(BaseModel):
    task_id: Optional[str] = None
    production_task_id: Optional[str] = None
    order_id: Optional[str] = None
    cake_pic: Optional[str] = None
    box_pic: Optional[str] = None
    cake_pic_url: Optional[str] = None
    box_pic_url: Optional[str] = None
    notes: Optional[str] = None


class QaInspectionResponse(BaseModel):
    inspection_id: UUID
    production_task_id: UUID
    inspected_by_id: UUID
    cake_pic: str
    box_pic: str
    inspected_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class FeasibilityValidateRequest(BaseModel):
    tiers: Optional[int] = Field(default=1, description="Number of tiers")
    base_diameter_cm: Optional[float] = Field(default=None, description="Base tier diameter in cm")
    diameter_cm: Optional[float] = Field(default=None, description="Alias for base_diameter_cm")
    sponge_flavor: Optional[str] = Field(default="Butter Cake", description="Sponge flavor and density class")
    frosting_color: Optional[str] = Field(default="Butter Cream", description="Frosting finish color")
    total_height_cm: Optional[float] = Field(default=None, description="Total cake height in cm")
    tiers_info: Optional[List[Dict[str, Any]]] = Field(default=None, description="Detailed list of tiers from bottom to top")
    canvas_data: Optional[Dict[str, Any]] = Field(default=None, description="2D Canvas JSON representation (Konva.js/Fabric.js)")
