from app.database.connection import SessionLocal
from app.models.leave_setting import LeaveSetting


db = SessionLocal()

try:
    existing = db.get(LeaveSetting, 1)

    if existing is None:

        settings = LeaveSetting(
            id=1,
            max_consecutive_days=15,
            advance_notice_days=2,
            allow_half_day=True,
            require_reason=True
        )

        db.add(settings)
        db.commit()

        print("Default leave settings saved successfully")

    else:
        print("Leave settings already exist")

except Exception as e:
    db.rollback()
    print("Error:", e)
    raise

finally:
    db.close()