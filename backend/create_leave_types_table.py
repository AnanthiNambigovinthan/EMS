from sqlalchemy import inspect

from app.database.connection import engine
from app.models.leave_type import LeaveType


inspector = inspect(engine)

if inspector.has_table("leave_types"):
    print("Leave types table already exists")

else:
    LeaveType.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Leave types table created successfully")