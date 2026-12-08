
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from pydantic import BaseModel, EmailStr, Field

from app.database import get_db
from app.models.user import User
from app.utils.security import (
    hash_password,
    verify_password,
    create_access_token
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

class RegisterSchema(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

class LoginSchema(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)

@router.post("/register", status_code=201)
def register(data: RegisterSchema, db: Session = Depends(get_db)):

    email = data.email.lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(409, "Email already registered")

    user = User(
        name=data.name,
        email=email,
        password_hash=hash_password(data.password),
        role="user"
    )

    db.add(user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered")

    db.refresh(user)

    return {
        "message": "Registration successful",
        "user_id": user.id
    }

@router.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):

    user = db.query(User).filter(
        User.email == data.email.lower()
    ).first()

    if not user or not verify_password(
        data.password, user.password_hash
    ):
        raise HTTPException(401, "Invalid credentials")

    return {
        "message": "Login successful",
        "access_token": create_access_token(user.id),
        "token_type": "bearer"
    }
