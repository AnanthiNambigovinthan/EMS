from datetime import time

from app.database.connection import SessionLocal
from app.models.attendance_setting import AttendanceSetting


db = SessionLocal()

try:

    existing_settings = db.get(AttendanceSetting, 1)

    if existing_settings:

        print("Attendance settings already exist")

    else:

        settings = AttendanceSetting(
            id=1,
            start_time=time(9, 0),
            end_time=time(18, 0),
            break_duration=60,
            grace_period=15,
            working_days=[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday"
            ]
        )

        db.add(settings)
        db.commit()

        print("Default attendance settings saved successfully")

except Exception as error:

    db.rollback()
    print("Error:", error)
    raise

finally:

    db.close()