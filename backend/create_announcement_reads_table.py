from sqlalchemy import Table, inspect

from app.database.connection import Base, engine
from app.models.announcement import Announcement
from app.models.announcement_read import AnnouncementRead


inspector = inspect(engine)

# Check required tables
required_tables = [
    "admins",
    "employees",
    "announcements"
]

for table_name in required_tables:
    if not inspector.has_table(table_name):
        raise RuntimeError(
            f"{table_name} table does not exist"
        )


# Load existing tables
for table_name in ["admins", "employees"]:
    if table_name not in Base.metadata.tables:
        Table(
            table_name,
            Base.metadata,
            autoload_with=engine,
            resolve_fks=False
        )


# Create announcement_reads table
if inspector.has_table("announcement_reads"):
    print("Announcement reads table already exists")

else:
    AnnouncementRead.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print(
        "Announcement reads table created successfully"
    )