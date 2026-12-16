from fastapi import HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.models.employee import Employee
from app.models.department import Department

from app.services.security import hash_password

from app.services.transaction_lock import (
    lock_employees,
    get_active_task_ids,
    get_active_project_ids
)

from app.schemas.admin_employee_schema import (
    AdminEmployeeCreate,
    AdminEmployeeUpdate,
    AdminEmployeeResponse
)


# ========================================
# FORMAT EMPLOYEE RESPONSE
# ========================================

def format_employee(employee: Employee):

    response = AdminEmployeeResponse.model_validate(
        employee
    )

    response.department_name = (
        employee.department.department_name
        if employee.department
        else None
    )

    return response


# ========================================
# GET ALL EMPLOYEES
# ========================================

def get_all_employees(db: Session):

    employees = (
        db.query(Employee)
        .options(joinedload(Employee.department))
        .order_by(Employee.id.desc())
        .all()
    )

    return [
        format_employee(employee)
        for employee in employees
    ]


# ========================================
# FIND EMPLOYEE
# ========================================

def find_employee(
    db: Session,
    employee_id: int,
    lock: bool = False
):

    query = db.query(Employee).filter(
        Employee.id == employee_id
    )

    if lock:

        lock_employees(
            db,
            [employee_id]
        )

        query = (
            query
            .populate_existing()
            .with_for_update()
        )

    else:

        query = query.options(
            joinedload(Employee.department)
        )

    employee = query.first()

    if not employee:

        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return employee


# ========================================
# GET SINGLE EMPLOYEE
# ========================================

def get_employee(
    db: Session,
    employee_id: int
):

    employee = find_employee(
        db,
        employee_id
    )

    return format_employee(employee)


# ========================================
# VALIDATE DEPARTMENT
# ========================================

def validate_department(
    db: Session,
    department_id: int
):

    department = (
        db.query(Department)
        .filter(
            Department.id == department_id,
            Department.is_active.is_(True)
        )
        .first()
    )

    if not department:

        raise HTTPException(
            status_code=400,
            detail="Invalid or inactive department"
        )

    return department


# ========================================
# CHECK DUPLICATE EMPLOYEE DETAILS
# ========================================

def validate_unique_employee(
    db: Session,
    data,
    exclude_id=None
):

    query = db.query(Employee)

    if exclude_id is not None:

        query = query.filter(
            Employee.id != exclude_id
        )

    # CHECK EMPLOYEE ID

    if query.filter(
        Employee.employee_id == data.employee_id
    ).first():

        raise HTTPException(
            status_code=409,
            detail="Employee ID already exists"
        )

    # CHECK EMAIL

    if query.filter(
        or_(
            Employee.email == data.email,
            Employee.username == data.email
        )
    ).first():

        raise HTTPException(
            status_code=409,
            detail="Email is already in use"
        )

    # CHECK USERNAME

    if query.filter(
        or_(
            Employee.username == data.username,
            Employee.email == data.username
        )
    ).first():

        raise HTTPException(
            status_code=409,
            detail="Username is already in use"
        )


# ========================================
# CREATE EMPLOYEE
# ========================================

def create_employee(
    db: Session,
    data: AdminEmployeeCreate
):

    try:

        validate_department(
            db,
            data.department_id
        )

        validate_unique_employee(
            db,
            data
        )

        employee = Employee(
            **data.model_dump(
                exclude={"password"}
            ),
            hashed_password=hash_password(
                data.password
            )
        )

        db.add(employee)

        db.commit()

        db.refresh(employee)

        return format_employee(employee)

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Employee details conflict "
                "with existing records"
            )
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create employee"
        )


# ========================================
# VALIDATE EMPLOYEE DEACTIVATION
# SUPPORT MULTIPLE TASK ASSIGNMENTS
# ========================================

def validate_employee_deactivation(
    db: Session,
    employee_id: int
):

    # CHECK ACTIVE TASKS USING LOCKING READ

    active_task_ids = get_active_task_ids(
        db,
        employee_id
    )

    active_tasks = len(active_task_ids)

    if active_tasks > 0:

        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot deactivate employee. "
                f"Employee has {active_tasks} "
                "active task(s). "
                "Complete or reassign the tasks first."
            )
        )

    # CHECK ACTIVE PROJECTS USING LOCKING READ

    active_project_ids = get_active_project_ids(
        db,
        employee_id
    )

    active_projects = len(active_project_ids)

    if active_projects > 0:

        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot deactivate employee. "
                f"Employee belongs to {active_projects} "
                "active project(s). "
                "Remove the project assignments first."
            )
        )


# ========================================
# UPDATE EMPLOYEE
# ========================================

def update_employee(
    db: Session,
    employee_id: int,
    data: AdminEmployeeUpdate
):

    try:

        # LOCK EMPLOYEE BEFORE UPDATE

        employee = find_employee(
            db,
            employee_id,
            lock=True
        )

        # VALIDATE DEPARTMENT

        validate_department(
            db,
            data.department_id
        )

        # CHECK DUPLICATE DETAILS

        validate_unique_employee(
            db,
            data,
            exclude_id=employee_id
        )

        # VALIDATE BEFORE DEACTIVATION

        if not data.is_active:

            validate_employee_deactivation(
                db,
                employee_id
            )

        if (
            employee.department_id != data.department_id
            or not data.is_active
        ):
            db.query(Department).filter(
                Department.head_employee_id == employee_id
            ).update(
                {Department.head_employee_id: None},
                synchronize_session=False
            )

        # UPDATE EMPLOYEE DETAILS

        for field, value in data.model_dump().items():

            setattr(
                employee,
                field,
                value
            )

        # SAVE AND RELEASE LOCKS

        db.commit()

        db.refresh(employee)

        return format_employee(employee)

    except HTTPException:

        db.rollback()

        raise

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Employee details conflict "
                "with existing records"
            )
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to update employee"
        )


# ========================================
# DEACTIVATE EMPLOYEE
# SOFT DELETE
# ========================================

def delete_employee(
    db: Session,
    employee_id: int
):

    try:

        # LOCK EMPLOYEE RECORD

        employee = find_employee(
            db,
            employee_id,
            lock=True
        )

        # CHECK ACTIVE TASKS AND PROJECTS

        validate_employee_deactivation(
            db,
            employee_id
        )

        db.query(Department).filter(
            Department.head_employee_id == employee_id
        ).update(
            {Department.head_employee_id: None},
            synchronize_session=False
        )

        # SOFT DELETE

        employee.is_active = False

        # SAVE AND RELEASE LOCKS

        db.commit()

        return {
            "message": (
                "Employee deactivated successfully"
            ),
            "id": employee_id
        }

    except HTTPException:

        db.rollback()

        raise

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to deactivate employee"
        )


# ========================================
# GET EMPLOYEE STATISTICS
# ========================================

def get_employee_stats(db: Session):

    total_employees = db.query(
        Employee
    ).count()

    active_employees = db.query(
        Employee
    ).filter(
        Employee.is_active.is_(True)
    ).count()

    inactive_employees = (
        total_employees - active_employees
    )

    total_departments = db.query(
        Department
    ).filter(
        Department.is_active.is_(True)
    ).count()

    return {
        "total_employees": total_employees,
        "active_employees": active_employees,
        "inactive_employees": inactive_employees,
        "total_departments": total_departments
    }


# ========================================
# GET ACTIVE DEPARTMENTS
# ========================================

def get_departments(db: Session):

    return (
        db.query(Department)
        .filter(
            Department.is_active.is_(True)
        )
        .order_by(
            Department.department_name.asc()
        )
        .all()
    )