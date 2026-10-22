import uuid
from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class AiDesignSession(Base):
    __tablename__ = "ai_design_sessions"

    session_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True, index=True)
    prompt_text = Column(Text, nullable=True)
    voice_stt = Column(Text, nullable=True)
    concept_img_url = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="design_sessions")
    blueprint = relationship("DesignBlueprint", back_populates="session", uselist=False, cascade="all, delete-orphan")

    def __repr__(self):
        return f"<AiDesignSession {self.session_id}>"
