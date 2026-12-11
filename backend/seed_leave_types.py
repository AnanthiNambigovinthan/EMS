from sqlalchemy import select

from app.database.connection import SessionLocal
from app.models.leave_type import LeaveType


default_leave_types = [
    {
        "name": "Casual Leave",
        "annual_limit": 12,
        "paid": True,
        "enabled": True
    },
    {
        "name": "Sick Leave",
        "annual_limit": 12,
        "paid": True,
        "enabled": True
    },
    {
        "name": "Earned Leave",
        "annual_limit": 15,
        "paid": True,
        "enabled": True
    },
    {
        "name": "Emergency Leave",
        "annual_limit": 3,
        "paid": True,
        "enabled": True
    },
    {
        "name": "Unpaid Leave",
        "annual_limit": None,
        "paid": False,
        "enabled": True
    }
]


db = SessionLocal()

try:
    for leave_data in default_leave_types:

        existing = db.execute(
            select(LeaveType).where(
                LeaveType.name == leave_data["name"]
            )
        ).scalar_one_or_none()

        if existing is None:
            leave_type = LeaveType(**leave_data)
            db.add(leave_type)

            print(f"Adding: {leave_data['name']}")

        else:
            print(f"Already exists: {leave_data['name']}")

    db.commit()

    print("Default leave types saved successfully")

except Exception as e:
    db.rollback()
    print("Error:", e)
    raise

finally:
    db.close()