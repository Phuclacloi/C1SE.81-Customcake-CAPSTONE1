from typing import Optional, List, Dict, Any, Union
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field


class PriceEstimateRequest(BaseModel):
    diameter_cm: float = Field(20.0, ge=12.0, le=45.0)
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
    cake_id: Optional[Union[UUID, str]] = None
    cake_name: Optional[str] = None
    image_url: Optional[str] = None
    quantity: int = Field(1, ge=1)
    selected_size_cm: Optional[float] = 16.0
    tiers: Optional[int] = Field(1, ge=1, le=2)
    sponge_flavor: Optional[str] = None
    frosting_color: Optional[str] = None
    lettering_text: Optional[str] = None
    blueprint_id: Optional[Union[UUID, str]] = None


class OrderCreateRequest(BaseModel):
    blueprint_id: Optional[UUID] = None
    voucher_code: Optional[str] = None
    fulfillment_type: str = "HOME_DELIVERY"
    order_flow_type: Optional[str] = None
    delivery_address: str = "439 Phan Chau Trinh, Hai Chau, Da Nang"
    distance_km: Optional[float] = None
    due_time: Optional[datetime] = None
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
    recipient_email: Optional[str] = None
    send_email_updates: bool = True
    payment_method: Optional[str] = "VIETQR"
    test_amount: Optional[float] = Field(None, ge=1.0, le=50000.0)
    items: Optional[List[OrderItemCreate]] = []


class OrderResponse(BaseModel):
    order_id: UUID
    order_code: str
    user_id: UUID
    blueprint_id: Optional[UUID] = None
    fulfillment_type: str
    order_flow_type: Optional[str] = "BESPOKE_PREORDER"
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
    order_flow_type: Optional[str] = "BESPOKE_PREORDER"
    grand_total: float
    due_time: datetime
    fulfillment_type: str
    created_at: Optional[datetime] = None


class OrderApprovalRequest(BaseModel):
    order_id: str
    approved: bool
    rejection_reason: Optional[str] = None


class OrderTrackQueryRequest(BaseModel):
    order_code: str
    phone: str
