from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Database models
from app.models import Employee, Department
from app.models.admin import Admin

# Authentication and employee routers
from app.routers import auth, employee, admin_router

# Projects and tasks routers
from app.routers.admin import projects, tasks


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
app.include_router(admin_router.router)


# Projects and tasks APIs
app.include_router(projects.router)
app.include_router(tasks.router)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "WorkSync EMS Backend is running successfully!"
    }