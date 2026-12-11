from sqlalchemy import inspect

from app.database.connection import engine
from app.models.company_setting import CompanySetting


inspector = inspect(engine)


if inspector.has_table("company_settings"):

    print("Company settings table already exists")

else:

    CompanySetting.__table__.create(
        bind=engine,
        checkfirst=True
    )

    print("Company settings table created successfully")