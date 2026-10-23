from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime
from uuid import UUID


class PriceEstimateRequest(BaseModel):
    diameter_cm: float = Field(..., ge=12.0, le=45.0)
    tiers: int = Field(1, ge=1, le=4)
    flavor: str = "Vanille de Madagascar"
    frosting_color: str = "Champagne Gold"
    distance_km: float = Field(0.0, ge=0.0, le=15.0)
    fulfillment_type: str = "HOME_DELIVERY"


class PriceEstimateResponse(BaseModel):
    cake_revenue: float
    discount_amount: float
    shipping_fee: float
    grand_total: float
    breakdown: Dict[str, Any]


class OrderItemCreate(BaseModel):
    cake_id: UUID
    quantity: int = Field(1, ge=1)
    selected_size_cm: float
    frosting_color: Optional[str] = None
    lettering_text: Optional[str] = None


class OrderCreateRequest(BaseModel):
    blueprint_id: Optional[UUID] = None
    voucher_code: Optional[str] = None
    fulfillment_type: str = "HOME_DELIVERY"
    delivery_address: str
    due_time: datetime
    test_amount: Optional[float] = None
    items: Optional[List[OrderItemCreate]] = []


class OrderResponse(BaseModel):
    order_id: UUID
    order_code: str
    user_id: UUID
    blueprint_id: Optional[UUID] = None
    fulfillment_type: str
    delivery_address_snapshot: str
    cake_revenue: float
    shipping_fee: float
    discount_amount: float
    grand_total: float
    due_time: datetime
    order_status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OrderTrackResponse(BaseModel):
    order_id: UUID
    order_code: str
    order_status: str
    grand_total: float
    due_time: datetime
    fulfillment_type: str
    created_at: Optional[datetime] = None


class OrderApprovalRequest(BaseModel):
    order_id: str
    approved: bool
    rejection_reason: Optional[str] = None
