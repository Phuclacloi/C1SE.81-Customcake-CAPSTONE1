import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Payment(Base):
    """Banking settlement entity with SePay Webhook idempotency keys."""
    __tablename__ = "payments"

    payment_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.order_id", ondelete="RESTRICT"), nullable=False, index=True)
    pay_method = Column(String(30), nullable=False, default="VIETQR_SEPAY")
    amount = Column(Numeric(12, 2), nullable=False)
    pay_status = Column(String(30), nullable=False, default="PENDING")
    sepay_tx_id = Column(String(100), unique=True, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    order = relationship("Order", back_populates="payments")

    def __repr__(self):
        return f"<Payment #{self.payment_id} Order: {self.order_id} ({self.amount:,.0f} VND - {self.pay_status})>"
