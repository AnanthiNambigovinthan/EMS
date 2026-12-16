
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


# ==========================================
# DATABASE MODELS
# ==========================================

from app.models import Employee, Department, Attendance
from app.models.admin import Admin
from app.models.task_member import TaskMember


# ==========================================
# AUTHENTICATION AND EMPLOYEE ROUTERS
# ==========================================

from app.routers import auth, employee, admin_router


# ==========================================
# ADMIN EMPLOYEE MANAGEMENT ROUTER
# ==========================================

from app.routers.admin_employee_router import (
    router as admin_employee_router
)


# ==========================================
# ADMIN PROJECTS AND TASKS ROUTERS
# ==========================================

from app.routers.admin import (
    attendance_admin_router,
    departments_router,
    leaves_admin_router,
    performance_admin_router,
    announcements_admin_router,
    notifications_admin_router,
    reports_admin_router,
    settings_admin_router,
    dashboard_admin_router,
)
from app.routers.admin import projects, tasks


# ==========================================
# EMPLOYEE PANEL ROUTERS
# ==========================================

from app.routers.employee_attendance import (
    router as attendance_router
)

from app.routers.employee_leaves import (
    router as leave_router
)

from app.routers.employee_task import (
    router as employee_tasks_router
)

from app.routers.employee_profile import (
    router as employee_profile_router
)
from app.routers.employee_notifications import (
    notifications_router as employee_notifications_router,
    announcements_router as employee_announcements_router,
)


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="WorkSync EMS Backend",
    description="Employee Management System APIs",
    version="1.0.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# AUTHENTICATION AND EMPLOYEE APIs
# ==========================================

app.include_router(auth.router)
app.include_router(employee.router)


# ==========================================
# ADMIN APIs
# ==========================================

app.include_router(admin_router.router)
app.include_router(admin_employee_router)


# ==========================================
# PROJECTS AND TASKS APIs
# ==========================================

app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(departments_router)
app.include_router(attendance_admin_router)
app.include_router(leaves_admin_router)
app.include_router(performance_admin_router)
app.include_router(announcements_admin_router)
app.include_router(notifications_admin_router)
app.include_router(reports_admin_router)
app.include_router(settings_admin_router)
app.include_router(dashboard_admin_router)


# ==========================================
# EMPLOYEE PANEL APIs
# ==========================================

app.include_router(attendance_router)
app.include_router(leave_router)
app.include_router(employee_tasks_router)
app.include_router(employee_profile_router)
app.include_router(employee_notifications_router)
app.include_router(employee_announcements_router)


# ==========================================
# HOME ENDPOINT
# ==========================================

@app.get("/")
def home():
    return {
        "message": "WorkSync EMS Backend is running successfully!"
    }
