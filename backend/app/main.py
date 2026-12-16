
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import database models
from app.models import Employee, Department, Attendance
from app.models.admin import Admin

# Import teammate routers
from app.routers import auth, employee, admin_router
from app.routers.admin import projects, tasks

# Import your employee routers
from app.routers.employee_attendance import router as attendance_router
from app.routers.employee_leaves import router as leave_router
from app.routers.employee_task import router as employee_tasks_router
from app.routers.employee_profile import router as employee_profile_router
from app.routers.employee_notification import router as employee_notifications_router


# FastAPI application
app = FastAPI(
    title="WorkSync EMS Backend",
    description="Employee Management System APIs",
    version="1.0.0"
)


# CORS configuration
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


# Authentication and employee APIs
app.include_router(auth.router)
app.include_router(employee.router)

# Admin APIs
app.include_router(admin_router.router)

# Projects and tasks APIs
app.include_router(projects.router)
app.include_router(tasks.router)

# Your employee APIs
app.include_router(attendance_router)
app.include_router(leave_router)
app.include_router(employee_tasks_router)
app.include_router(employee_profile_router)
app.include_router(employee_notifications_router)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "WorkSync EMS Backend is running successfully!"
    }
