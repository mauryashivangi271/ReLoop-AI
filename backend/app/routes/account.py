from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.product import Product
from app.routes.orders import Order
from app.routes.workspace import Deal
from app.utils.dependencies import get_current_user
from app.utils.security import hash_password, verify_password

router = APIRouter(prefix="/account", tags=["Account"])

class ProfileEdit(BaseModel):
    name: str = Field(min_length=2, max_length=100)

class PasswordEdit(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

def public_profile(user):
    return {"id":user.id,"name":user.name,"email":user.email,"role":user.role,"created_at":user.created_at.isoformat() if user.created_at else None}

@router.get("/me")
def me(response:Response, user=Depends(get_current_user)):
    response.headers["Cache-Control"]="no-store"
    return public_profile(user)

@router.patch("/me")
def edit(data:ProfileEdit, db:Session=Depends(get_db), user=Depends(get_current_user)):
    name=data.name.strip()
    if len(name)<2: raise HTTPException(422,"Enter a valid name")
    user.name=name
    db.commit(); db.refresh(user)
    return public_profile(user)

@router.post("/password")
def password(data:PasswordEdit, db:Session=Depends(get_db), user=Depends(get_current_user)):
    if not verify_password(data.current_password,user.password_hash): raise HTTPException(400,"Current password is incorrect")
    if data.current_password==data.new_password: raise HTTPException(400,"Choose a different password")
    user.password_hash=hash_password(data.new_password)
    db.commit()
    return {"message":"Password changed. Existing tokens remain valid until expiration."}

@router.get("/activity")
def activity(response:Response, db:Session=Depends(get_db), user=Depends(get_current_user)):
    response.headers["Cache-Control"]="no-store"
    orders=db.query(Order).filter(or_(Order.buyer_id==user.id,Order.seller_id==user.id)).order_by(Order.id.desc()).limit(40).all()
    deals=db.query(Deal).filter(or_(Deal.requester_id==user.id,Deal.seller_id==user.id)).order_by(Deal.id.desc()).limit(40).all()
    events=[{"id":f"order-{o.id}","title":o.product_name,"kind":"Sale" if o.seller_id==user.id else "Purchase","status":o.status,"created_at":o.created_at.isoformat(),"link":"/orders","action_required":o.seller_id==user.id and o.status=="placed"} for o in orders]
    events += [{"id":f"request-{d.id}","title":d.product_name,"kind":d.kind.title()+(" received" if d.seller_id==user.id else " sent"),"status":d.status,"created_at":d.created_at.isoformat(),"link":"/workspace","action_required":d.seller_id==user.id and d.status=="pending"} for d in deals]
    events.sort(key=lambda x:x["created_at"],reverse=True)
    return {"events":events[:60],"action_required":sum(e["action_required"] for e in events),"limited":len(orders)==40 or len(deals)==40}
