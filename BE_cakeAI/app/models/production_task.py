import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class ProductionTask(Base):
    """Workshop Station lifecycle entity (Strict 1:1 with Orders per Single Work Order rule)."""
    __tablename__ = "production_tasks"

    production_task_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.order_id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    assigned_staff_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True, index=True)
    station_type = Column(String(30), nullable=False, default="KITCHEN")
    task_status = Column(String(30), nullable=False, default="PENDING")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    order = relationship("Order", back_populates="production_task")
    assigned_staff = relationship("User", back_populates="assigned_tasks")
    inspections = relationship("QaInspection", back_populates="production_task", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<ProductionTask #{self.production_task_id} Station: {self.station_type} Status: {self.task_status}>"
