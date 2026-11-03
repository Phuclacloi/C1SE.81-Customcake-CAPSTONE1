from sqlalchemy import Column, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.models.base import Base


class CakeAccessory(Base):
    """Associative entity resolving N:N between Cake and Accessory with strict Composite PK."""
    __tablename__ = "cake_accessories"

    cake_id = Column(UUID(as_uuid=True), ForeignKey("cakes.cake_id", ondelete="CASCADE"), primary_key=True)
    accessory_id = Column(UUID(as_uuid=True), ForeignKey("accessories.accessory_id", ondelete="CASCADE"), primary_key=True)

    def __repr__(self):
        return f"<CakeAccessory Cake: {self.cake_id} <-> Acc: {self.accessory_id}>"
