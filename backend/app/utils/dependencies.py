
import jwt

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.utils.security import SECRET_KEY, ALGORITHM

security = HTTPBearer(auto_error=False)

def get_current_user(
    credentials=Depends(security),
    db: Session = Depends(get_db)
):
    if not credentials:
        raise HTTPException(401, "Please login first")

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise HTTPException(401, "Invalid or expired token")

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(401, "User not found")

    return user
