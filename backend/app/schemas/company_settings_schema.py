from datetime import date
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.admin_schema import validate_image_data_url


CompanySize = Literal[
    "1-10",
    "11-50",
    "51-200",
    "201-500",
    "501-1000",
    "1000+",
]


class CompanySettingsUpdate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    name: str = Field(min_length=1, max_length=150)
    email: EmailStr | None = Field(default=None, max_length=254)
    phone: str | None = Field(
        default=None,
        max_length=16,
        pattern=r"^\+?[0-9]{10,15}$",
    )
    website: str | None = Field(default=None, max_length=2048)
    industry: str | None = Field(default=None, max_length=100)
    registration_number: str | None = Field(
        default=None,
        alias="registrationNumber",
        max_length=50,
    )
    established_date: date | None = Field(
        default=None,
        alias="establishedDate",
    )
    company_size: CompanySize | None = Field(
        default=None,
        alias="companySize",
    )
    address: str | None = Field(default=None, max_length=500)
    logo: str | None = Field(default=None, max_length=1_400_000)

    @field_validator("email", "phone", "website", "logo", mode="before")
    @classmethod
    def normalize_empty_values(cls, value):
        return None if value == "" else value

    @field_validator("website")
    @classmethod
    def validate_website(cls, value):
        if value is None:
            return None
        parsed = urlsplit(value)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
        ):
            raise ValueError("Website must be a valid HTTP or HTTPS URL.")
        return value

    @field_validator("logo")
    @classmethod
    def validate_logo(cls, value):
        return validate_image_data_url(value, "Company logo")


class CompanySettingsResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: str
    email: EmailStr | None = None
    phone: str | None = None
    website: str | None = None
    industry: str | None = None
    registration_number: str | None = Field(
        default=None,
        alias="registrationNumber",
    )
    established_date: date | None = Field(
        default=None,
        alias="establishedDate",
    )
    company_size: CompanySize | None = Field(
        default=None,
        alias="companySize",
    )
    address: str | None = None
    logo: str | None = None
