from sqlalchemy import inspect

from app.database.connection import engine
from app.models.notification_setting import NotificationSetting


inspector = inspect(engine)


if inspector.has_table("notification_settings"):

    print("Notification settings table already exists")

else:

    NotificationSetting.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Notification settings table created successfully")