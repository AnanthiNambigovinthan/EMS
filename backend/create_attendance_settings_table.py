from sqlalchemy import inspect

from app.database.connection import engine
from app.models.attendance_setting import AttendanceSetting


inspector = inspect(engine)


if inspector.has_table("attendance_settings"):

    print("Attendance settings table already exists")

else:

    AttendanceSetting.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Attendance settings table created successfully")