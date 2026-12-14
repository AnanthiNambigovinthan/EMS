
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum
from sqlalchemy.sql import func

from app.database.connection import Base


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)

    email = Column(String(150), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)

    full_name = Column(String(100), nullable=True)
    phone = Column(String(16), nullable=True)
    designation = Column(String(100), nullable=True)

    gender = Column(
        Enum("Male", "Female", "Other"),
        nullable=True
    )

    address = Column(String(500), nullable=True)
    photo = Column(String().with_variant(String(16777215), "mysql"), nullable=True)

    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
