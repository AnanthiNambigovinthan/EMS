from sqlalchemy import Table, inspect

from app.database.connection import engine, Base
from app.models.project import Project
from app.models.task import Task


try:

    inspector = inspect(engine)

    if not inspector.has_table("employees"):
        raise RuntimeError(
            "Employees table does not exist"
        )

    if not inspector.has_table("projects"):
        raise RuntimeError(
            "Projects table does not exist"
        )

    if inspector.has_table("tasks"):
        raise RuntimeError(
            "Tasks table already exists. Verify its structure first."
        )

    # Load existing employee table structure

    if "employees" not in Base.metadata.tables:

        Table(
            "employees",
            Base.metadata,
            autoload_with=engine
        )

    # Create only the tasks table

    Task.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Tasks table created successfully!")

except Exception as e:

    print("Table creation failed!")
    print("Error:", e)
    raise