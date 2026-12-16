from app.database.connection import engine

try:
    with engine.connect() as connection:
        print("Successfully connected to MySQL!")
        print("Database:", connection.engine.url.database)

except Exception as e:
    print("Database connection failed:")
    print(e)