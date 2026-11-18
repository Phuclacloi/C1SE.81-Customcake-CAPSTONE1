import uuid
from sqlalchemy import Column, String, Boolean, Numeric, DateTime, ForeignKey, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class Cake(Base):
    __tablename__ = "cakes"

    cake_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    category_id = Column(UUID(as_uuid=True), ForeignKey("cake_categories.category_id", ondelete="RESTRICT"), nullable=False, index=True)
    cake_name = Column(String(200), nullable=False)
    image_url = Column(String(500), nullable=False)
    base_price = Column(Numeric(12, 2), nullable=False, default=0.0)
    daily_stock = Column(Integer, nullable=False, default=0)
    fulfillment_type = Column(String(30), nullable=False, default="PRE_ORDER")
    prep_time_minutes = Column(Integer, nullable=False, default=30)
    flavor = Column(String(200), nullable=True, default="Artisanal Sponge & Chiffon")
    description = Column(String, nullable=True, default="Artisanal atelier recipe baked fresh daily with premium ingredients.")
    is_available = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    category = relationship("CakeCategory", back_populates="cakes")
    order_items = relationship("OrderItem", back_populates="cake")
    accessories = relationship("Accessory", secondary="cake_accessories", back_populates="cakes")

    def __repr__(self):
        return f"<Cake {self.cake_name} ({self.base_price:,.0f} VND)>"
