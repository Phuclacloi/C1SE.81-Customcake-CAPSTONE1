from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime
from uuid import UUID


class VoucherCreateRequest(BaseModel):
    code: str = Field(..., min_length=3, max_length=50)
    discount_pct: float = Field(..., gt=0.0, le=100.0)
    valid_until: datetime


class VoucherResponse(BaseModel):
    voucher_id: UUID
    code: str
    discount_pct: float
    valid_until: datetime
    is_active: bool = True
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VoucherVerifyRequest(BaseModel):
    code: str
