from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskStatusUpdate,
    TaskHistoryResponse
)

from app.services import task_service


router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)


# ========================================
# GET ALL TASKS
# ========================================

@router.get(
    "/",
    response_model=list[TaskResponse]
)
def get_all_tasks(
    db: Session = Depends(get_db)
):
    return task_service.get_all_tasks(db)


# ========================================
# CREATE TASK
# ========================================

@router.post(
    "/",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED
)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db)
):
    return task_service.create_task(
        db,
        task_data
    )


# ========================================
# GET EMPLOYEE TASKS
# ========================================

@router.get(
    "/employee/{employee_id}",
    response_model=list[TaskResponse]
)
def get_employee_tasks(
    employee_id: int,
    db: Session = Depends(get_db)
):
    return task_service.get_employee_tasks(
        db,
        employee_id
    )


# ========================================
# GET EMPLOYEE TASK HISTORY
# ========================================

@router.get(
    "/employee/{employee_id}/history",
    response_model=list[TaskHistoryResponse]
)
def get_employee_task_history(
    employee_id: int,
    db: Session = Depends(get_db)
):
    return task_service.get_employee_task_history(
        db,
        employee_id
    )


# ========================================
# GET SINGLE TASK
# ========================================

@router.get(
    "/{task_id}",
    response_model=TaskResponse
)
def get_task(
    task_id: int,
    db: Session = Depends(get_db)
):
    return task_service.get_task(
        db,
        task_id
    )


# ========================================
# UPDATE TASK
# ========================================

@router.put(
    "/{task_id}",
    response_model=TaskResponse
)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db)
):
    return task_service.update_task(
        db,
        task_id,
        task_data
    )


# ========================================
# UPDATE TASK STATUS
# ========================================

@router.patch(
    "/{task_id}/status",
    response_model=TaskResponse
)
def update_task_status(
    task_id: int,
    status_data: TaskStatusUpdate,
    db: Session = Depends(get_db)
):
    return task_service.update_task_status(
        db,
        task_id,
        status_data
    )


# ========================================
# GET TASK HISTORY
# ========================================

@router.get(
    "/{task_id}/history",
    response_model=list[TaskHistoryResponse]
)
def get_task_history(
    task_id: int,
    db: Session = Depends(get_db)
):
    return task_service.get_task_history(
        db,
        task_id
    )


# ========================================
# DELETE TASK
# ========================================

@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db)
):
    return task_service.delete_task(
        db,
        task_id
    )