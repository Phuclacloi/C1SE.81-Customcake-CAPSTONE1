import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class QaInspection(Base):
    """Photographic quality assurance inspection entity prior to customer dispatch."""
    __tablename__ = "qa_inspections"

    inspection_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    production_task_id = Column(UUID(as_uuid=True), ForeignKey("production_tasks.production_task_id", ondelete="CASCADE"), nullable=False, index=True)
    inspected_by_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False)
    cake_pic = Column(String(500), nullable=False)
    box_pic = Column(String(500), nullable=False)
    inspected_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    production_task = relationship("ProductionTask", back_populates="inspections")
    inspector = relationship("User", back_populates="inspections")

    def __repr__(self):
        return f"<QaInspection #{self.inspection_id} Task: {self.production_task_id}>"
