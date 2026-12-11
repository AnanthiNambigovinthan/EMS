from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    Enum,
    CheckConstraint,
    func,
)

from sqlalchemy.dialects.mysql import MEDIUMTEXT

from app.database.connection import Base


class CompanySetting(Base):

    __tablename__ = "company_settings"

    id = Column(
        Integer,
        primary_key=True,
        default=1,
        autoincrement=False
    )

    name = Column(
        String(150),
        nullable=False
    )

    email = Column(
        String(254),
        nullable=True
    )

    phone = Column(
        String(16),
        nullable=True
    )

    website = Column(
        String(2048),
        nullable=True
    )

    industry = Column(
        String(100),
        nullable=True
    )

    registration_number = Column(
        String(50),
        nullable=True
    )

    established_date = Column(
        Date,
        nullable=True
    )

    company_size = Column(
        Enum(
            "1-10",
            "11-50",
            "51-200",
            "201-500",
            "501-1000",
            "1000+"
        ),
        nullable=True
    )

    address = Column(
        String(500),
        nullable=True
    )

    logo = Column(
        MEDIUMTEXT,
        nullable=True
    )

    created_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now()
    )

    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    __table_args__ = (

        CheckConstraint(
            "id = 1",
            name="ck_company_settings_single_row"
        ),

        CheckConstraint(
            "CHAR_LENGTH(TRIM(name)) > 0",
            name="ck_company_settings_name"
        ),
    )