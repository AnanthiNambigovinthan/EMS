from sqlalchemy import inspect

from app.database.connection import engine
from app.models.leave_setting import LeaveSetting


inspector = inspect(engine)

if inspector.has_table("leave_settings"):
    print("Leave settings table already exists")

else:
    LeaveSetting.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Leave settings table created successfully")