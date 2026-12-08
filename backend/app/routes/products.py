from typing import Literal
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, HttpUrl

from app.database import get_db
from app.models.product import Product
from app.utils.dependencies import get_current_user

router = APIRouter(
    prefix="/products",
    tags=["Marketplace"]
)

class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str = Field(max_length=3000)
    category: Literal[
        "Electronics", "Fashion", "Furniture",
        "Laptops", "Books", "Other"
    ]
    condition: Literal[
        "Like New", "Excellent", "Good", "Fair"
    ]
    original_price: Decimal = Field(
        gt=0, max_digits=12, decimal_places=2
    )
    selling_price: Decimal = Field(
        gt=0, max_digits=12, decimal_places=2
    )
    image: HttpUrl | None = None
    listing_type: Literal["sell", "rent", "exchange"] = "sell"


@router.post("/", status_code=201)
def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    values = data.model_dump(exclude={"image"})

    product = Product(
        **values,
        image=str(data.image) if data.image else None,
        seller_id=user.id,
        status="available"
    )

    db.add(product)
    db.commit()
    db.refresh(product)

    return {
        "message": "Product listed successfully",
        "product_id": product.id
    }


@router.get("/")
def get_products(db: Session = Depends(get_db)):
    return db.query(Product).filter(
        Product.status == "available"
    ).order_by(Product.id.desc()).all()


@router.get("/my-listings")
def my_listings(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    return db.query(Product).filter(
        Product.seller_id == user.id
    ).all()


@router.put("/{product_id}")
def update_product(
    product_id: int,
    data: ProductCreate,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.seller_id == user.id,
        Product.status == "available"
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    values = data.model_dump(exclude={"image"})

    for key, value in values.items():
        setattr(product, key, value)

    product.image = str(data.image) if data.image else None

    db.commit()
    db.refresh(product)

    return {"message": "Product updated successfully"}


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.seller_id == user.id,
        Product.status == "available"
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    product.status = "removed"
    db.commit()

    return {"message": "Product removed successfully"}
