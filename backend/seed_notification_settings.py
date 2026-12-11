from app.database.connection import SessionLocal
from app.models.notification_setting import NotificationSetting


db = SessionLocal()

try:

    existing_settings = db.get(
        NotificationSetting,
        1
    )

    if existing_settings:

        print("Notification settings already exist")

    else:

        settings = NotificationSetting(
            id=1,

            # Task Notifications
            new_task=True,
            task_status=True,
            task_deadline=True,

            # Leave Notifications
            new_leave_request=True,
            leave_status=True,

            # Attendance Notifications
            late_attendance=True,
            absent_employee=True,

            # General Notifications
            announcements=True,
            new_employee=True,
            project_status=True
        )

        db.add(settings)

        db.commit()

        print(
            "Default notification settings saved successfully"
        )

except Exception as error:

    db.rollback()

    print("Error:", error)

    raise

finally:

    db.close()