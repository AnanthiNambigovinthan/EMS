from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.services.security import verify_access_token


security = HTTPBearer()


# ========================================
# GET CURRENT AUTHENTICATED USER
# ========================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    payload = verify_access_token(token)

    if not payload:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    return payload


# ========================================
# GET CURRENT AUTHENTICATED ADMIN
# ========================================

def get_current_admin(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # Check admin role
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access only"
        )

    # Get admin email from JWT token
    email = current_user.get("sub")

    if not email:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    # Verify admin account in database
    admin = db.query(Admin).filter(
        Admin.email == email
    ).first()

    if not admin:
        raise HTTPException(
            status_code=401,
            detail="Admin account not found"
        )

    # Check account status
    if not admin.is_active:
        raise HTTPException(
            status_code=403,
            detail="Admin account is inactive"
        )

    return admin