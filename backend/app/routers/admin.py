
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
    AdminProfileUpdate,
    AdminPasswordUpdate
)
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
@router.get("/profile")
def get_admin_profile(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")

    admin = db.query(Admin).filter(
        Admin.email == current_user.get("sub")
    ).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    return {
        "email": admin.email,
        "full_name": admin.full_name,
        "phone": admin.phone,
        "designation": admin.designation,
        "gender": admin.gender,
        "address": admin.address,
        "photo": admin.photo
    }


# UPDATE ADMIN PROFILE
@router.put("/profile")
def update_admin_profile(
    data: AdminProfileUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")

    admin = db.query(Admin).filter(
        Admin.email == current_user.get("sub")
    ).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(admin, field, value)

    db.commit()
    db.refresh(admin)

    return {
        "message": "Admin profile updated successfully"
    }
# CHANGE ADMIN PASSWORD
@router.put("/change-password")
def change_admin_password(
    data: AdminPasswordUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access only")

    admin = db.query(Admin).filter(
        Admin.email == current_user.get("sub")
    ).first()

    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    if not verify_password(data.current_password, admin.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if data.current_password == data.new_password:
        raise HTTPException(status_code=400, detail="New password must be different")

    admin.hashed_password = hash_password(data.new_password)

    db.commit()

    return {"message": "Password updated successfully"}