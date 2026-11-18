import uuid
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from sqlalchemy.types import UserDefinedType
from app.models.base import Base

EMBEDDING_DIM = 512


class PgVector(UserDefinedType):
    """Lightweight SQLAlchemy column type for pgvector ``vector(dim)``."""

    cache_ok = True

    def __init__(self, dim: int = EMBEDDING_DIM):
        self.dim = dim

    def get_col_spec(self, **kw) -> str:
        return f"vector({self.dim})"

    def bind_processor(self, dialect):
        def process(value):
            if value is None or isinstance(value, str):
                return value
            return "[" + ",".join(f"{float(x):.8f}" for x in value) + "]"

        return process

    def result_processor(self, dialect, coltype):
        def process(value):
            if value is None or isinstance(value, (list, tuple)):
                return [float(x) for x in value] if value is not None else None
            text = str(value).strip()
            if text.startswith("[") and text.endswith("]"):
                inner = text[1:-1].strip()
                return [float(x) for x in inner.split(",")] if inner else []
            return value

        return process


class CakeEmbedding(Base):
    """Stores per-model CLIP visual embeddings and provenance for catalog cakes."""

    __tablename__ = "cake_embeddings"

    embedding_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    cake_id = Column(
        UUID(as_uuid=True),
        ForeignKey("cakes.cake_id", ondelete="RESTRICT"),
        nullable=False,
    )
    provider = Column(Text, nullable=False)
    model_id = Column(Text, nullable=False)
    model_version = Column(Text, nullable=False)
    dim = Column(Integer, nullable=False)
    normalized = Column(Boolean, nullable=False, default=True)
    embedding = Column(PgVector(EMBEDDING_DIM), nullable=False)
    image_source = Column(Text, nullable=False, default="catalog")
    image_license = Column(Text, nullable=False, default="unspecified")
    approval_status = Column(Text, nullable=False, default="APPROVED")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    cake = relationship("Cake")

    __table_args__ = (
        UniqueConstraint("cake_id", "model_id", name="uq_cake_embeddings_cake_model"),
        Index("ix_cake_embeddings_cake", "cake_id"),
        CheckConstraint("dim > 0", name="cake_embeddings_dim_check"),
        CheckConstraint(
            "approval_status IN ('PENDING', 'APPROVED', 'REJECTED')",
            name="cake_embeddings_approval_status_check",
        ),
    )

    def __repr__(self) -> str:
        return f"<CakeEmbedding cake_id={self.cake_id} model_id={self.model_id} dim={self.dim}>"
