from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, update
from sqlalchemy.orm import Session
from app.database import Base, engine, get_db
from app.models.product import Product
from app.models.user import User
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/orders", tags=["Orders"])

class Order(Base):
    __tablename__ = "marketplace_orders"
    id = Column(Integer, primary_key=True)
    reference = Column(String(40), unique=True, nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), unique=True, nullable=False)
    product_name = Column(String(150), nullable=False)
    amount = Column(Numeric(12,2), nullable=False)
    recipient = Column(String(100), nullable=False)
    address = Column(String(400), nullable=False)
    phone = Column(String(20), nullable=False)
    status = Column(String(20), default="placed", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

class Checkout(BaseModel):
    product_ids: list[int] = Field(min_length=1, max_length=30)
    recipient: str = Field(min_length=2, max_length=100)
    address: str = Field(min_length=10, max_length=400)
    phone: str = Field(pattern=r"^[0-9+ -]{7,20}$")

class StatusChange(BaseModel):
    status: Literal["shipped", "delivered"]

def serialize(o):
    return {"id": o.id, "reference": o.reference, "product_name": o.product_name,
            "amount": str(o.amount), "status": o.status, "recipient": o.recipient,
            "address": o.address, "phone": o.phone, "created_at": o.created_at.isoformat(),
            "payment_method": "COD", "payment_status": "not verified"}

@router.post("/checkout", status_code=201)
def checkout(data: Checkout, db: Session = Depends(get_db), user=Depends(get_current_user)):
    ids = sorted(set(data.product_ids))
    if len(ids) != len(data.product_ids): raise HTTPException(400, "Duplicate items")
    created = []
    try:
        for pid in ids:
            p = db.get(Product, pid)
            if not p or p.status != "available" or p.listing_type != "sell":
                raise HTTPException(409, "An item is no longer available. Refresh your cart.")
            if p.seller_id == user.id: raise HTTPException(400, "You cannot buy your own listing.")
            result = db.execute(update(Product).where(Product.id == pid, Product.status == "available", Product.listing_type == "sell", Product.seller_id == p.seller_id, Product.selling_price == p.selling_price).values(status="sold"))
            if result.rowcount != 1: raise HTTPException(409, "Listing changed. Refresh your cart.")
            order = Order(reference="RL-" + uuid4().hex.upper(), buyer_id=user.id, seller_id=p.seller_id,
                          product_id=pid, product_name=p.name, amount=p.selling_price,
                          recipient=data.recipient.strip(), address=data.address.strip(), phone=data.phone.strip())
            if len(order.recipient) < 2 or len(order.address) < 10: raise HTTPException(400, "Enter valid delivery details")
            db.add(order)
            created.append(order)
        db.flush()
        response = [serialize(o) for o in created]
        db.commit()
        return response
    except Exception:
        db.rollback()
        raise

@router.get("/mine")
def mine(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return [serialize(o) for o in db.query(Order).filter(Order.buyer_id == user.id).order_by(Order.id.desc()).all()]

@router.get("/sales")
def sales(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return [serialize(o) for o in db.query(Order).filter(Order.seller_id == user.id).order_by(Order.id.desc()).all()]

@router.patch("/{order_id}/status")
def change_status(order_id: int, data: StatusChange, db: Session = Depends(get_db), user=Depends(get_current_user)):
    previous = {"shipped":"placed", "delivered":"shipped"}[data.status]
    result = db.execute(update(Order).where(Order.id == order_id, Order.seller_id == user.id, Order.status == previous).values(status=data.status))
    if result.rowcount != 1:
        db.rollback()
        raise HTTPException(409, "Order unavailable or invalid status transition")
    db.commit()
    return {"status": data.status}
