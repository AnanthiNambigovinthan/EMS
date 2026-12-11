from sqlalchemy import Table, inspect

from app.database.connection import Base, engine
from app.models.leave_type import LeaveType
from app.models.leave_balance import LeaveBalance


inspector = inspect(engine)

# Check required tables
required_tables = [
    "employees",
    "leave_types"
]

for table_name in required_tables:
    if not inspector.has_table(table_name):
        raise RuntimeError(
            f"Required table '{table_name}' does not exist"
        )


# Load existing employees table
if "employees" not in Base.metadata.tables:
    Table(
        "employees",
        Base.metadata,
        autoload_with=engine,
        resolve_fks=False
    )


# Create leave balances table
if inspector.has_table("leave_balances"):
    print("Leave balances table already exists")

else:
    LeaveBalance.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Leave balances table created successfully")