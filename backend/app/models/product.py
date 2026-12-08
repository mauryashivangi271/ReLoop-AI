
from sqlalchemy import Column, Integer, String, Numeric, Text, ForeignKey
from app.database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(150), nullable=False)
    description = Column(Text)
    category = Column(String(100), nullable=False)
    condition = Column(String(50), nullable=False)
    original_price = Column(Numeric(12, 2))
    selling_price = Column(Numeric(12, 2), nullable=False)
    image = Column(String(500))
    listing_type = Column(String(20), default="sell")
    status = Column(String(20), default="available")
