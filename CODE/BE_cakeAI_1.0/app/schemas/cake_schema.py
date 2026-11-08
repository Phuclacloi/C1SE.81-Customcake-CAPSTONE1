from typing import Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime
from uuid import UUID


class CakeCategoryResponse(BaseModel):
    category_id: UUID
    category_name: str
    icon: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CakeResponse(BaseModel):
    cake_id: UUID
    category_id: UUID
    cake_name: str
    image_url: str
    base_price: float
    is_available: bool = True
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AccessoryResponse(BaseModel):
    accessory_id: UUID
    name: str
    image_url: Optional[str] = None
    price: float
    stock_qty: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DesignBlueprintCreate(BaseModel):
    session_id: UUID
    diameter_cm: float
    tiers: int = 1
    sponge_flavor: str
    frosting_color: str
    canvas_data: Optional[Dict[str, Any]] = None


class DesignBlueprintResponse(BaseModel):
    blueprint_id: UUID
    session_id: UUID
    diameter_cm: float
    tiers: int
    sponge_flavor: str
    frosting_color: str
    canvas_data: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None


class ExtractSpecsRequest(BaseModel):
    prompt_text: Optional[str] = None
    text: Optional[str] = None


class FormConceptRequest(BaseModel):
    occasion: str = "Birthday"
    tiers: int = 1
    diameter_cm: float = 20.0
    sponge_flavor: str = "Vanille de Madagascar"
    frosting_color: str = "Butter Cream"
    lettering_text: Optional[str] = None
    prompt_text: Optional[str] = ""
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None

    class Config:
        from_attributes = True

