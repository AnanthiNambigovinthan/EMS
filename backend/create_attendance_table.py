from sqlalchemy import Table, inspect

from app.database.connection import Base, engine
from app.models.attendance import Attendance


inspector = inspect(engine)

# Check employees table
if not inspector.has_table("employees"):
    raise RuntimeError("Employees table does not exist")

# Register existing employees table
if "employees" not in Base.metadata.tables:
    Table(
        "employees",
        Base.metadata,
        autoload_with=engine,
        resolve_fks=False
    )

# Create attendance table
if inspector.has_table("attendance"):
    print("Attendance table already exists")
else:
    Attendance.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Attendance table created successfully")