from app.routers.admin.departments import router as departments_router
from app.routers.admin.attendance import router as attendance_admin_router
from app.routers.admin.leaves import router as leaves_admin_router
from app.routers.admin.performance import router as performance_admin_router
from app.routers.admin.announcements import router as announcements_admin_router
from app.routers.admin.notifications import router as notifications_admin_router
from app.routers.admin.reports import router as reports_admin_router
from app.routers.admin.settings import router as settings_admin_router
from app.routers.admin.dashboard import router as dashboard_admin_router

__all__ = [
    "departments_router",
    "attendance_admin_router",
    "leaves_admin_router",
    "performance_admin_router",
    "announcements_admin_router",
    "notifications_admin_router",
    "reports_admin_router",
    "settings_admin_router",
    "dashboard_admin_router",
]