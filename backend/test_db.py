from sqlalchemy import text
from app.database.connection import engine

try:
    with engine.connect() as connection:
        result = connection.execute(
            text("SELECT DATABASE()")
        )

        database_name = result.scalar()

        print("Database connected successfully!")
        print("Database Name:", database_name)

except Exception as e:
    print("Database connection failed!")
    print("Error:", e)