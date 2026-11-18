import uuid
from sqlalchemy import Column, String, Integer, Numeric, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class OrderItem(Base):
    """Line item for ready-made catalog cakes preserving historical price at purchase."""
    __tablename__ = "order_items"

    order_item_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.order_id", ondelete="CASCADE"), nullable=False, index=True)
    cake_id = Column(UUID(as_uuid=True), ForeignKey("cakes.cake_id", ondelete="RESTRICT"), nullable=False)
    cake_name = Column(String(255), nullable=True)
    image_url = Column(Text, nullable=True)
    quantity = Column(Integer, nullable=False, default=1)
    price_at_purchase = Column(Numeric(12, 2), nullable=False)
    selected_size_cm = Column(Numeric(4, 1), nullable=False)
    frosting_color = Column(String(50), nullable=True)
    lettering_text = Column(String(100), nullable=True)
    item_fulfillment_type = Column(String(30), nullable=False, default="PRE_ORDER")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    order = relationship("Order", back_populates="items")
    cake = relationship("Cake", back_populates="order_items")

    def __repr__(self):
        return f"<OrderItem #{self.order_item_id} Qty: {self.quantity} Price: {self.price_at_purchase}>"
