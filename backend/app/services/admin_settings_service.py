from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.admin import Admin
from app.models.company_setting import CompanySetting
from app.schemas.admin_schema import AdminProfileUpdate
from app.schemas.company_settings_schema import CompanySettingsUpdate
from app.services.security import create_access_token


_DEFAULT_COMPANY_SETTINGS = {
    "name": "",
    "email": None,
    "phone": None,
    "website": None,
    "industry": None,
    "registration_number": None,
    "established_date": None,
    "company_size": None,
    "address": None,
    "logo": None,
}


def _company_settings_payload(settings):
    if settings is None:
        return _DEFAULT_COMPANY_SETTINGS.copy()
    return {
        key: getattr(settings, key)
        for key in _DEFAULT_COMPANY_SETTINGS
    }


def get_company_settings(db: Session):
    settings = (
        db.query(CompanySetting)
        .filter(CompanySetting.id == 1)
        .first()
    )
    return _company_settings_payload(settings)


def update_company_settings(
    db: Session,
    payload: CompanySettingsUpdate,
):
    settings = (
        db.query(CompanySetting)
        .filter(CompanySetting.id == 1)
        .with_for_update()
        .first()
    )
    values = payload.model_dump(by_alias=False)
    try:
        if settings is None:
            settings = CompanySetting(id=1, **values)
            db.add(settings)
        else:
            for key, value in values.items():
                setattr(settings, key, value)
        db.commit()
        db.refresh(settings)
    except Exception:
        db.rollback()
        raise
    return _company_settings_payload(settings)


def admin_profile_payload(admin: Admin):
    return {
        "email": admin.email,
        "full_name": admin.full_name,
        "phone": admin.phone,
        "designation": admin.designation,
        "gender": admin.gender,
        "address": admin.address,
        "photo": admin.photo,
        "role": "admin",
    }


def update_admin_profile(
    db: Session,
    admin: Admin,
    payload: AdminProfileUpdate,
):
    values = payload.model_dump(exclude_unset=True, by_alias=False)
    email = values.get("email")
    if email is not None:
        email = str(email)
        duplicate = (
            db.query(Admin.id)
            .filter(
                func.lower(Admin.email) == email.casefold(),
                Admin.id != admin.id,
            )
            .first()
        )
        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="An administrator already uses this email.",
            )

    try:
        for field, value in values.items():
            if field == "email" and value is not None:
                value = email
            setattr(admin, field, value)
        db.commit()
        db.refresh(admin)
    except Exception:
        db.rollback()
        raise

    return {
        **admin_profile_payload(admin),
        "access_token": create_access_token({
            "sub": admin.email,
            "role": "admin",
        }),
    }
