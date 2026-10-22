import uuid
from sqlalchemy import Column, String, Boolean, Numeric, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.models.base import Base


class CustomerAddress(Base):
    __tablename__ = "customer_addresses"

    customer_address_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    district = Column(String(100), nullable=False)
    street_address = Column(String(255), nullable=False)
    distance_km = Column(Numeric(5, 2), nullable=False, default=0.0)
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationship
    user = relationship("User", back_populates="addresses")

    def __repr__(self):
        return f"<CustomerAddress {self.street_address}, {self.district}>"
