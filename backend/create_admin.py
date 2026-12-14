from getpass import getpass
from app.database.connection import SessionLocal
from app.models.admin import Admin
from app.services.security import hash_password

db = SessionLocal()

try:
    email = input("Admin email: ").strip().lower()
    password = getpass("Admin password: ")
    confirm = getpass("Confirm password: ")

    if not email or len(password) < 8:
        print("Email is required and password must be at least 8 characters.")
    elif password != confirm:
        print("Passwords do not match.")
    else:
        existing = db.query(Admin).filter(Admin.email == email).first()

        if existing:
            print("Admin already exists.")
        else:
            admin = Admin(
                email=email,
                hashed_password=hash_password(password)
            )
            db.add(admin)
            db.commit()
            print("Admin account created successfully!")

finally:
    db.close()