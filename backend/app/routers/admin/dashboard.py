from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.admin import Admin
from app.schemas.admin_dashboard_schema import AdminDashboardResponse
from app.services.admin_dashboard_service import get_admin_dashboard
from app.services.auth_dependency import get_current_admin


router = APIRouter(
    prefix="/admin/dashboard",
    tags=["Admin Dashboard"],
    dependencies=[Depends(get_current_admin)],
)


@router.get("", response_model=AdminDashboardResponse)
def read_admin_dashboard(
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return get_admin_dashboard(db, admin.id)
