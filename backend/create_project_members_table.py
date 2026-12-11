from sqlalchemy import Table, inspect

from app.database.connection import engine, Base
from app.models.project import Project
from app.models.project_member import ProjectMember


try:

    inspector = inspect(engine)

    # Check required tables
    if not inspector.has_table("employees"):
        raise RuntimeError("Employees table does not exist")

    if not inspector.has_table("projects"):
        raise RuntimeError("Projects table does not exist")

    # Load existing employee table structure
    if "employees" not in Base.metadata.tables:

        Table(
            "employees",
            Base.metadata,
            autoload_with=engine
        )

    # Create only the project_members table
    ProjectMember.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Project members table is ready!")

except Exception as e:

    print("Table creation failed!")
    print("Error:", e)
    raise