import uuid
from sqlalchemy import Column, String, Integer, Numeric, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Accessory(Base):
    __tablename__ = "accessories"

    accessory_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(150), nullable=False)
    image_url = Column(String(500), nullable=True)
    price = Column(Numeric(10, 2), nullable=False, default=0.0)
    stock_qty = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    cakes = relationship("Cake", secondary="cake_accessories", back_populates="accessories")

    def __repr__(self):
        return f"<Accessory {self.name} ({self.price:,.0f} VND, Stock: {self.stock_qty})>"
