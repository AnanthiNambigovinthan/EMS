from sqlalchemy import Table, inspect

from app.database.connection import Base, engine
from app.models.announcement import Announcement


inspector = inspect(engine)

# Check whether admins table exists
if not inspector.has_table("admins"):
    raise RuntimeError("Admins table does not exist")


# Load existing admins table
if "admins" not in Base.metadata.tables:
    Table(
        "admins",
        Base.metadata,
        autoload_with=engine,
        resolve_fks=False
    )


# Create announcements table
if inspector.has_table("announcements"):
    print("Announcements table already exists")

else:
    Announcement.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Announcements table created successfully")