from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime
from uuid import UUID


class BroadcastNotificationRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    message: str = Field(..., min_length=2)
    type: str = Field("PROMOTION", max_length=50)
    link_url: Optional[str] = None


class NotificationResponse(BaseModel):
    notification_id: UUID
    user_id: Optional[UUID] = None
    title: str
    message: str
    type: str
    link_url: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
