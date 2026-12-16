
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin

from app.services.security import (
    verify_password,
    hash_password,
    create_access_token
)
from app.services.auth_dependency import get_current_user
from app.schemas.admin_schema import (
    AdminLogin,
    AdminProfileResponse,
    AdminProfileUpdate,
    AdminProfileUpdateResponse,
    AdminPasswordUpdate
)
from app.services.admin_settings_service import (
    admin_profile_payload,
    update_admin_profile as save_admin_profile,
)
from app.services.auth_dependency import get_current_admin
router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)


# ADMIN LOGIN
@router.post("/login")
def admin_login(
    data: AdminLogin,
    db: Session = Depends(get_db)
):
    admin = db.query(Admin).filter(
        Admin.email == data.email
    ).first()

    if not admin:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(data.password, admin.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Admin account is inactive")

    token = create_access_token({
        "sub": admin.email,
        "role": "admin"
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": "admin",
        "email": admin.email
    }


# GET ADMIN PROFILE
@router.get("/profile", response_model=AdminProfileResponse)
def get_admin_profile(
    admin: Admin = Depends(get_current_admin),
):
    return admin_profile_payload(admin)


# UPDATE ADMIN PROFILE
@router.put(
    "/profile",
    response_model=AdminProfileUpdateResponse,
)
def update_admin_profile(
    data: AdminProfileUpdate,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    return save_admin_profile(db, admin, data)


# CHANGE ADMIN PASSWORD
@router.put("/change-password")
def change_admin_password(
    data: AdminPasswordUpdate,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if not verify_password(data.current_password, admin.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if data.current_password == data.new_password:
        raise HTTPException(status_code=400, detail="New password must be different")

    try:
        admin.hashed_password = hash_password(data.new_password)
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {"message": "Password updated successfully"}