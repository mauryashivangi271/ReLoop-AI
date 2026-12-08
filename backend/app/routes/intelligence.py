from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.product import Product
from app.routes.orders import Order
from app.utils.dependencies import get_current_user
from app.services.resale_ml import estimate

router = APIRouter(tags=["Intelligence and Analytics"])

@router.get("/intelligence/price")
def price(category: Literal["Electronics","Fashion","Furniture","Laptops","Books","Other"],
          condition: Literal["Like New","Excellent","Good","Fair"],
          age: int = Query(ge=0, le=60), original: float = Query(ge=100, le=250000)):
    return estimate(category, condition, age, original)

@router.get("/analytics/seller")
def seller_analytics(days: Literal["30","90","all"] = "all", db: Session = Depends(get_db), user=Depends(get_current_user)):
    listings = db.query(Product).filter(Product.seller_id == user.id).all()
    query = db.query(Order).filter(Order.seller_id == user.id)
    if days != "all":
        cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=int(days))
        query = query.filter(Order.created_at >= cutoff)
    orders = query.all()
    categories = {p.id:p.category for p in listings}
    monthly = defaultdict(lambda: {"orders":0,"order_value":Decimal(0)})
    by_category = defaultdict(lambda: {"orders":0,"order_value":Decimal(0)})
    states = Counter(o.status for o in orders)
    inventory = Counter(p.status for p in listings)
    total = sum((o.amount for o in orders), Decimal(0))
    for o in orders:
        for bucket, key in ((monthly,o.created_at.strftime("%Y-%m")), (by_category,categories.get(o.product_id,"Unknown"))):
            bucket[key]["orders"] += 1
            bucket[key]["order_value"] += o.amount
    def pack(bucket):
        return [{"name":k,"orders":v["orders"],"order_value":float(v["order_value"])} for k,v in sorted(bucket.items())]
    return {"days":days,"order_count":len(orders),"order_value":float(total),
            "average_order_value":float(total/len(orders)) if orders else 0,
            "delivered":states["delivered"],"delivery_rate":round(100*states["delivered"]/len(orders),1) if orders else None,
            "active_listings":inventory["available"],"sold_listings":inventory["sold"],
            "monthly":pack(monthly),"categories":pack(by_category),
            "statuses":[{"name":k,"value":states[k]} for k in ("placed","shipped","delivered")],
            "inventory":[{"name":k,"value":inventory[k]} for k in ("available","sold","removed","reserved","exchanged")]}
