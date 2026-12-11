from sqlalchemy import Table, inspect

from app.database.connection import Base, engine
from app.models.leave_type import LeaveType
from app.models.leave import Leave


inspector = inspect(engine)

# Check required tables
required_tables = [
    "employees",
    "admins",
    "leave_types"
]

for table_name in required_tables:
    if not inspector.has_table(table_name):
        raise RuntimeError(
            f"Required table '{table_name}' does not exist"
        )


# Load existing tables into SQLAlchemy metadata
for table_name in ["employees", "admins"]:
    if table_name not in Base.metadata.tables:
        Table(
            table_name,
            Base.metadata,
            autoload_with=engine,
            resolve_fks=False
        )


# Create leaves table
if inspector.has_table("leaves"):
    print("Leaves table already exists")

else:
    Leave.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Leaves table created successfully")