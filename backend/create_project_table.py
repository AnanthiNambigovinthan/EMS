from app.database.connection import engine
from app.models.project import Project

try:
    Project.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Projects table is ready!")

except Exception as e:
    print("Table creation failed!")
    print("Error:", e)
    raise