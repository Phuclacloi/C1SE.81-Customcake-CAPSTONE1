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
    flavor: Optional[str] = None
    description: Optional[str] = None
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
    creation_mode: Optional[str] = None
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None

    class Config:
        from_attributes = True


class SketchConceptRequest(BaseModel):
    tiers: int = 1
    shape: str = "round"
    bottom_diameter_cm: float = 24.0
    top_diameter_cm: Optional[float] = None
    sponge_flavor: str = "Vanille de Madagascar"
    frosting_color: str = "Blush Pink"
    lettering_text: Optional[str] = ""
    sketch_image_b64: Optional[str] = None
    sketch_data_url: Optional[str] = None
    sketch_prompt: Optional[str] = ""
    view_mode: str = "oblique"
    variation: int = 1
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None

    class Config:
        from_attributes = True

