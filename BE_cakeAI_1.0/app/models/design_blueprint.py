import uuid
from sqlalchemy import Column, String, Integer, Numeric, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class DesignBlueprint(Base):
    __tablename__ = "design_blueprints"

    blueprint_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("ai_design_sessions.session_id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    diameter_cm = Column(Numeric(4, 1), nullable=False, default=18.0)
    tiers = Column(Integer, nullable=False, default=1)
    sponge_flavor = Column(String(100), nullable=False)
    frosting_color = Column(String(50), nullable=False)
    canvas_data = Column(JSONB, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    session = relationship("AiDesignSession", back_populates="blueprint")
    order = relationship("Order", back_populates="blueprint", uselist=False)

    def __repr__(self):
        return f"<DesignBlueprint {self.blueprint_id} ({self.diameter_cm}cm, {self.tiers} tiers)>"
