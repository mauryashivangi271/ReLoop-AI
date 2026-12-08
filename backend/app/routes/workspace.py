from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, update, or_, func
from sqlalchemy.orm import Session
from app.database import Base, get_db
from app.models.user import User
from app.models.product import Product
from app.routes.orders import Order
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/workspace", tags=["Rental, Exchange and Administration"])

class Deal(Base):
    __tablename__ = "marketplace_deals"
    id = Column(Integer, primary_key=True)
    requester_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    offered_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    product_name = Column(String(150), nullable=False)
    offered_name = Column(String(150), nullable=True)
    kind = Column(String(20), nullable=False)
    days = Column(Integer, nullable=True)
    amount = Column(Numeric(12,2), nullable=True)
    note = Column(String(500), nullable=False)
    status = Column(String(20), nullable=False, default="pending")
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))

class RequestDeal(BaseModel):
    product_id: int = Field(gt=0)
    offered_id: int | None = Field(default=None, gt=0)
    days: int | None = Field(default=None, ge=1, le=30)
    note: str = Field(default="", max_length=500)

class Decision(BaseModel):
    action: Literal["accept", "decline", "cancel", "complete"]

def serialize(d, uid):
    return {"id":d.id,"product_name":d.product_name,"offered_name":d.offered_name,"kind":d.kind,"days":d.days,"amount":str(d.amount) if d.amount is not None else None,"note":d.note,"status":d.status,"created_at":d.created_at.isoformat(),"direction":"incoming" if d.seller_id==uid else "outgoing"}

@router.get("/access")
def access(user=Depends(get_current_user)):
    return {"is_admin":user.role=="admin"}

@router.get("/requests")
def requests(db:Session=Depends(get_db), user=Depends(get_current_user)):
    return [serialize(d,user.id) for d in db.query(Deal).filter(or_(Deal.requester_id==user.id,Deal.seller_id==user.id)).order_by(Deal.id.desc()).all()]

@router.post("/requests",status_code=201)
def create(data:RequestDeal, db:Session=Depends(get_db), user=Depends(get_current_user)):
    p=db.get(Product,data.product_id)
    if not p or p.status!="available" or p.listing_type not in ("rent","exchange"):
        raise HTTPException(409,"Listing is not available for rent or exchange")
    if p.seller_id==user.id: raise HTTPException(400,"You cannot request your own listing")
    if db.query(Deal).filter_by(requester_id=user.id,product_id=p.id,status="pending").first(): raise HTTPException(409,"You already have a pending request for this listing")
    offered=None; amount=None
    if p.listing_type=="rent":
        if not data.days or data.offered_id: raise HTTPException(400,"Choose a rental duration only")
        amount=p.selling_price*data.days
        if amount>Decimal("9999999999.99"): raise HTTPException(400,"Rental total is too large")
    else:
        offered=db.get(Product,data.offered_id) if data.offered_id else None
        if data.days or not offered or offered.id==p.id or offered.seller_id!=user.id or offered.status!="available" or offered.listing_type!="exchange":
            raise HTTPException(400,"Choose one of your own available exchange listings")
    d=Deal(requester_id=user.id,seller_id=p.seller_id,product_id=p.id,product_name=p.name,offered_id=offered.id if offered else None,offered_name=offered.name if offered else None,kind=p.listing_type,days=data.days,amount=amount,note=data.note.strip())
    db.add(d); db.commit(); db.refresh(d)
    return serialize(d,user.id)

@router.patch("/requests/{deal_id}")
def decide(deal_id:int, data:Decision, db:Session=Depends(get_db), user=Depends(get_current_user)):
    d=db.get(Deal,deal_id)
    if not d or user.id not in (d.seller_id,d.requester_id): raise HTTPException(404,"Request not found")
    action=data.action
    if action=="cancel":
        if user.id!=d.requester_id: raise HTTPException(403,"Requester only")
        old,new="pending","cancelled"
    elif action=="decline":
        if user.id!=d.seller_id: raise HTTPException(403,"Seller only")
        old,new="pending","declined"
    elif action=="accept":
        if user.id!=d.seller_id: raise HTTPException(403,"Seller only")
        old,new="pending","accepted"
    else:
        if user.id!=d.seller_id: raise HTTPException(403,"Seller only")
        old,new="accepted","completed"
    try:
        changed=db.execute(update(Deal).where(Deal.id==d.id,Deal.status==old).values(status=new))
        if changed.rowcount!=1: raise HTTPException(409,"Request status changed; refresh")
        if action in ("accept","complete"):
            targets=[(d.product_id,d.seller_id,d.kind)]
            if d.offered_id: targets.append((d.offered_id,d.requester_id,"exchange"))
            for pid,owner,kind in sorted(targets):
                filters=[Product.id==pid,Product.seller_id==owner,Product.listing_type==kind,Product.status==("available" if action=="accept" else "reserved")]
                if action=="accept" and kind=="rent": filters.append(Product.selling_price==d.amount/d.days)
                result=db.execute(update(Product).where(*filters).values(status="reserved" if action=="accept" else ("available" if kind=="rent" else "exchanged")))
                if result.rowcount!=1: raise HTTPException(409,"Listing or price changed; cannot proceed")
        db.commit()
        return {"status":new}
    except Exception:
        db.rollback(); raise

@router.get("/admin")
def admin(db:Session=Depends(get_db), user=Depends(get_current_user)):
    if user.role!="admin": raise HTTPException(403,"Administrator only")
    def groups(model,col):
        return [{"name":str(k),"count":v} for k,v in db.query(col,func.count(model.id)).group_by(col).all()]
    return {"users":db.query(User).count(),"listings":db.query(Product).count(),"orders":db.query(Order).count(),"requests":db.query(Deal).count(),"order_value":str(db.query(func.sum(Order.amount)).scalar() or 0),"listing_status":groups(Product,Product.status),"listing_types":groups(Product,Product.listing_type),"order_status":groups(Order,Order.status),"request_status":groups(Deal,Deal.status)}
