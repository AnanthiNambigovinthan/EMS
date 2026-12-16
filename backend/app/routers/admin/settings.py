from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.company_settings_schema import (
    CompanySettingsResponse,
    CompanySettingsUpdate,
)
from app.services.admin_settings_service import (
    get_company_settings,
    update_company_settings,
)
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/settings/company",
    tags=["Admin Settings"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=CompanySettingsResponse)
def read_company_settings(db: Session = Depends(get_db)):
    return get_company_settings(db)


@router.put("", response_model=CompanySettingsResponse)
def save_company_settings(
    payload: CompanySettingsUpdate,
    db: Session = Depends(get_db),
):
    return update_company_settings(db, payload)
