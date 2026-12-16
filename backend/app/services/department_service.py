from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.department import Department
from app.models.employee import Employee
from app.schemas.department_schema import (
    DepartmentCreate,
    DepartmentUpdate,
)


def _find_department(
    db: Session,
    department_id: int,
    lock: bool = False,
) -> Department:
    query = db.query(Department).filter(
        Department.id == department_id
    )

    if lock:
        query = query.populate_existing().with_for_update()

    department = query.first()
    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found",
        )

    return department


def _validate_unique_name(
    db: Session,
    department_name: str,
    exclude_id: int | None = None,
) -> None:
    query = db.query(Department).filter(
        func.lower(Department.department_name)
        == department_name.lower()
    )

    if exclude_id is not None:
        query = query.filter(Department.id != exclude_id)

    if query.first():
        raise HTTPException(
            status_code=409,
            detail="Department name already exists",
        )


def _validate_department_head(
    db: Session,
    department_id: int,
    employee_id: int | None,
) -> None:
    if employee_id is None:
        return

    employee = (
        db.query(Employee)
        .filter(
            Employee.id == employee_id,
            Employee.department_id == department_id,
            Employee.is_active.is_(True),
        )
        .populate_existing()
        .with_for_update()
        .first()
    )

    if not employee:
        raise HTTPException(
            status_code=400,
            detail=(
                "Department head must be an active employee "
                "assigned to this department."
            ),
        )


def _to_response(
    department: Department,
    include_employees: bool = False,
) -> dict:
    employees = list(department.employees)
    head = department.department_head
    valid_head = (
        head
        if head
        and head.is_active
        and head.department_id == department.id
        else None
    )

    response = {
        "id": department.id,
        "department_name": department.department_name,
        "description": department.description,
        "location": department.location,
        "established_date": department.established_date,
        "head_employee_id": (
            valid_head.id if valid_head else None
        ),
        "head_employee_name": (
            valid_head.full_name if valid_head else None
        ),
        "employee_count": len(employees),
        "created_at": department.created_at,
    }

    if include_employees:
        response["employees"] = [
            {
                "id": employee.id,
                "employee_id": employee.employee_id,
                "full_name": employee.full_name,
                "designation": employee.designation,
                "is_active": employee.is_active,
            }
            for employee in sorted(
                employees,
                key=lambda item: (
                    (item.full_name or "").casefold(),
                    item.id,
                ),
            )
        ]

    return response


def get_all_departments(db: Session) -> list[dict]:
    departments = (
        db.query(Department)
        .options(
            selectinload(Department.employees),
            joinedload(Department.department_head),
        )
        .order_by(func.lower(Department.department_name))
        .all()
    )

    return [_to_response(department) for department in departments]


def get_department(
    db: Session,
    department_id: int,
) -> dict:
    department = (
        db.query(Department)
        .options(
            selectinload(Department.employees),
            joinedload(Department.department_head),
        )
        .filter(Department.id == department_id)
        .first()
    )

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found",
        )

    return _to_response(department, include_employees=True)


def create_department(
    db: Session,
    data: DepartmentCreate,
) -> dict:
    try:
        _validate_unique_name(db, data.department_name)

        department = Department(
            department_name=data.department_name,
            description=data.description,
            location=data.location,
            established_date=data.established_date,
        )
        db.add(department)
        db.flush()

        _validate_department_head(
            db,
            department.id,
            data.head_employee_id,
        )
        department.head_employee_id = data.head_employee_id

        db.commit()
        db.refresh(department)
        db.expire(department, ["employees", "department_head"])

        return _to_response(department)

    except HTTPException:
        db.rollback()
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department name or head conflicts with existing records",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create department",
        )


def update_department(
    db: Session,
    department_id: int,
    data: DepartmentUpdate,
) -> dict:
    try:
        department = _find_department(
            db,
            department_id,
            lock=True,
        )
        _validate_unique_name(
            db,
            data.department_name,
            exclude_id=department_id,
        )
        _validate_department_head(
            db,
            department_id,
            data.head_employee_id,
        )

        department.department_name = data.department_name
        department.description = data.description
        department.location = data.location
        department.established_date = data.established_date
        department.head_employee_id = data.head_employee_id

        db.commit()
        db.refresh(department)
        db.expire(department, ["employees", "department_head"])

        return _to_response(department)

    except HTTPException:
        db.rollback()
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department name or head conflicts with existing records",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update department",
        )


def delete_department(
    db: Session,
    department_id: int,
) -> dict:
    try:
        department = _find_department(
            db,
            department_id,
            lock=True,
        )

        employee_count = (
            db.query(Employee.id)
            .filter(Employee.department_id == department_id)
            .count()
        )
        if employee_count:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Cannot delete department. "
                    f"{employee_count} employee(s) are assigned."
                ),
            )

        db.delete(department)
        db.commit()

        return {
            "message": "Department deleted successfully",
            "id": department_id,
        }

    except HTTPException:
        db.rollback()
        raise
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department has related records and cannot be deleted",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete department",
        )
