from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import Table

from app.database.connection import Base, engine
from app.routers.admin import projects, tasks


# ==================================
# TEMPORARY EMPLOYEE TABLE REFERENCE
# ==================================

if "employees" not in Base.metadata.tables:
    Table(
        "employees",
        Base.metadata,
        autoload_with=engine,
        resolve_fks=False
    )


# ==================================
# FASTAPI APPLICATION
# ==================================

app = FastAPI(
    title="Employee Management System",
    description="EMS Backend API",
    version="1.0.0"
)


# ==================================
# CORS CONFIGURATION
# ==================================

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


# ==================================
# REGISTER API ROUTERS
# ==================================

app.include_router(projects.router)
app.include_router(tasks.router)


# ==================================
# HOME ENDPOINT
# ==================================

@app.get("/")
def home():
    return {
        "message": "EMS Backend is running successfully"
    }