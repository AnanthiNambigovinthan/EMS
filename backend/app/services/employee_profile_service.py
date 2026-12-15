
from sqlalchemy.orm import Session
from sqlalchemy import text
from fastapi import HTTPException


def get_employee_profile(db: Session, employee_id: int):
    query = text("""
        SELECT
            e.employee_id,
            e.full_name,
            e.email,
            e.phone,
            e.designation,
            e.joining_date,
            e.employment_type,
            e.is_active,
            e.date_of_birth,
            e.gender,
            e.address,
            d.department_name
        FROM employees e
        LEFT JOIN departments d
            ON e.department_id = d.id
        WHERE e.id = :employee_id
    """)

    result = db.execute(
        query, {"employee_id": employee_id}
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Employee not found"
        )

    return dict(result)


def update_employee_profile(
    db: Session,
    employee_id: int,
    profile_data
):
    query = text("""
        UPDATE employees
        SET
            full_name = :full_name,
            phone = :phone,
            date_of_birth = :date_of_birth,
            gender = :gender,
            address = :address
        WHERE id = :employee_id
    """)

    try:
        db.execute(query, {
            "employee_id": employee_id,
            "full_name": profile_data.full_name.strip(),
            "phone": profile_data.phone,
            "date_of_birth": profile_data.date_of_birth,
            "gender": profile_data.gender,
            "address": profile_data.address
        })

        db.commit()

    except Exception:
        db.rollback()
        raise

    return get_employee_profile(db, employee_id)
