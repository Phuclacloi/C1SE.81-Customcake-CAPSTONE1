import uuid
from sqlalchemy import Column, String, Text, Numeric, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Order(Base):
    """Master Order entity preserving Historical Accounting Snapshots and Station Lifecycle."""
    __tablename__ = "orders"

    order_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    approved_by_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True)
    voucher_id = Column(UUID(as_uuid=True), ForeignKey("vouchers.voucher_id", ondelete="SET NULL"), nullable=True)
    blueprint_id = Column(UUID(as_uuid=True), ForeignKey("design_blueprints.blueprint_id", ondelete="RESTRICT"), unique=True, nullable=True)
    order_code = Column(String(32), unique=True, nullable=False, index=True)
    fulfillment_type = Column(String(30), nullable=False, default="DELIVERY")
    order_flow_type = Column(String(30), nullable=False, default="BESPOKE_PREORDER")
    
    # Immutable Accounting Snapshots
    delivery_address_snapshot = Column(Text, nullable=False)
    cake_revenue = Column(Numeric(12, 2), nullable=False, default=0.0)
    shipping_fee = Column(Numeric(10, 2), nullable=False, default=0.0)
    discount_amount = Column(Numeric(10, 2), nullable=False, default=0.0)
    grand_total = Column(Numeric(12, 2), nullable=False, default=0.0)
    
    due_time = Column(DateTime(timezone=True), nullable=False)
    order_status = Column(String(40), nullable=False, default="SUBMITTED", index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    customer = relationship("User", foreign_keys=[user_id], back_populates="orders")
    approver = relationship("User", foreign_keys=[approved_by_id], back_populates="approved_orders")
    voucher = relationship("Voucher", back_populates="orders")
    blueprint = relationship("DesignBlueprint", back_populates="order")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order")
    production_task = relationship("ProductionTask", back_populates="order", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Order #{self.order_code} - {self.order_status} ({self.grand_total:,.0f} VND)>"
