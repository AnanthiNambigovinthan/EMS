from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session


# ========================================
# LOCK EMPLOYEE ROWS
# ========================================

def lock_employees(
    db: Session,
    employee_ids: list[int]
):

    employees = []

    for employee_id in sorted(set(employee_ids)):

        employee = db.execute(
            text("""
                SELECT id, is_active
                FROM employees
                WHERE id = :employee_id
                FOR UPDATE
            """),
            {"employee_id": employee_id}
        ).mappings().first()

        if not employee:

            raise HTTPException(
                status_code=404,
                detail=f"Employee {employee_id} not found"
            )

        employees.append(dict(employee))

    return employees


# ========================================
# LOCK PROJECT ROWS
# ========================================

def lock_projects(
    db: Session,
    project_ids: list[int]
):

    projects = []

    for project_id in sorted(set(project_ids)):

        project = db.execute(
            text("""
                SELECT id, status
                FROM projects
                WHERE id = :project_id
                FOR UPDATE
            """),
            {"project_id": project_id}
        ).mappings().first()

        if not project:

            raise HTTPException(
                status_code=404,
                detail=f"Project {project_id} not found"
            )

        projects.append(dict(project))

    return projects


# ========================================
# VALIDATE LOCKED EMPLOYEES
# ========================================

def validate_active_employees(
    db: Session,
    employee_ids: list[int]
):

    employees = lock_employees(
        db,
        employee_ids
    )

    inactive_ids = [
        employee["id"]
        for employee in employees
        if not employee["is_active"]
    ]

    if inactive_ids:

        raise HTTPException(
            status_code=400,
            detail=(
                f"Inactive employees: {inactive_ids}"
            )
        )

    return employees


# ========================================
# GET ACTIVE TASK DEPENDENCIES
# ========================================

def get_active_task_ids(
    db: Session,
    employee_id: int,
    project_id: int | None = None
):

    query = """
        SELECT t.id
        FROM tasks t
        WHERE t.is_deleted = 0
        AND t.status IN ('Pending', 'In Progress')
        AND (
            t.employee_id = :employee_id
            OR EXISTS (
                SELECT 1
                FROM task_members tm
                WHERE tm.task_id = t.id
                AND tm.employee_id = :employee_id
                FOR UPDATE
            )
        )
    """

    params = {
        "employee_id": employee_id
    }

    if project_id is not None:

        query += """
            AND t.project_id = :project_id
        """

        params["project_id"] = project_id

    query += """
        ORDER BY t.id
        FOR UPDATE
    """

    return db.execute(
        text(query),
        params
    ).scalars().all()


# ========================================
# GET ACTIVE PROJECT DEPENDENCIES
# ========================================

def get_active_project_ids(
    db: Session,
    employee_id: int
):

    query = text("""
        SELECT p.id
        FROM project_members pm
        INNER JOIN projects p
            ON p.id = pm.project_id
        WHERE pm.employee_id = :employee_id
        AND p.status IN ('Pending', 'In Progress')
        ORDER BY p.id
        FOR UPDATE
    """)

    return db.execute(
        query,
        {"employee_id": employee_id}
    ).scalars().all()