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


class PricingCalculateRequest(BaseModel):
    diameter_cm: float = Field(16.0, ge=12.0, le=45.0, description="Đường kính bánh (cm)")
    tiers: int = Field(1, ge=1, le=4, description="Số tầng bánh (1 - 4 tầng)")
    sponge_flavor: str = Field("Vanille de Madagascar", description="Vị cốt bánh")
    frosting_color: str = Field("Champagne Gold", description="Màu kem nghệ thuật")
    accessory_ids: Optional[List[UUID]] = Field(default=[], description="Danh sách ID phụ kiện chọn thêm")
    voucher_code: Optional[str] = Field(None, description="Mã giảm giá voucher nếu có")
    delivery_address: Optional[str] = Field(None, description="Địa chỉ giao hàng của khách")
    dest_latitude: Optional[float] = Field(None, description="Vĩ độ giao hàng để tính OSRM")
    dest_longitude: Optional[float] = Field(None, description="Kinh độ giao hàng để tính OSRM")
    distance_km: Optional[float] = Field(None, ge=0.0, le=25.0, description="Khoảng cách km (nếu tính trước)")
    fulfillment_type: str = Field("DELIVERY", description="DELIVERY hoặc PICKUP")


class PricingBreakdownItem(BaseModel):
    item_name: str
    category: str
    unit_price: float
    quantity: int = 1
    total_amount: float
    notes: Optional[str] = None


class PricingCalculateResponse(BaseModel):
    base_cake_price: float
    tier_surcharge: float
    frosting_surcharge: float
    accessories_cost: float
    subtotal_cake_revenue: float
    discount_amount: float
    voucher_applied: Optional[str] = None
    distance_km: float
    shipping_fee: float
    grand_total: float
    is_deliverable: bool = True
    delivery_warning: Optional[str] = None
    line_items: List[PricingBreakdownItem]


class CapacityCheckResponse(BaseModel):
    date: str
    current_orders: int
    max_capacity: int
    available_slots: int
    is_available: bool
    status: str
    message: str


class OrderItemCreate(BaseModel):
    cake_id: Optional[Union[UUID, str]] = None
    cake_name: Optional[str] = None
    price: Optional[float] = None
    quantity: int = Field(1, ge=1)
    selected_size_cm: Optional[float] = 16.0
    frosting_color: Optional[str] = None
    lettering_text: Optional[str] = None


class OrderCreateRequest(BaseModel):
    blueprint_id: Optional[UUID] = None
    voucher_code: Optional[str] = None
    fulfillment_type: str = "HOME_DELIVERY"
    delivery_address: str
    due_time: datetime
    test_amount: Optional[float] = None
    total_amount: Optional[float] = None
    shipping_fee: Optional[float] = None
    payment_method: Optional[str] = "VIETQR"
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    recipient_name: Optional[str] = None
    recipient_phone: Optional[str] = None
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
