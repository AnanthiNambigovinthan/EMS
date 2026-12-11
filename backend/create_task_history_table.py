from sqlalchemy import Table, inspect

from app.database.connection import engine, Base

from app.models.project import Project
from app.models.task import Task
from app.models.task_history import TaskHistory


try:

    inspector = inspect(engine)

    # Check required tables

    if not inspector.has_table("employees"):
        raise RuntimeError(
            "Employees table does not exist"
        )

    if not inspector.has_table("tasks"):
        raise RuntimeError(
            "Tasks table does not exist"
        )

    if inspector.has_table("task_history"):
        raise RuntimeError(
            "Task history table already exists. "
            "Verify its structure first."
        )

    # Load existing employee table structure

    if "employees" not in Base.metadata.tables:

        Table(
            "employees",
            Base.metadata,
            autoload_with=engine
        )

    # Create only the task_history table

    TaskHistory.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Task history table created successfully!")

except Exception as e:

    print("Table creation failed!")
    print("Error:", e)
    raise