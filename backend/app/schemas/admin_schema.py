
import base64
import binascii
import re
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class AdminCreate(BaseModel):
    email: EmailStr
    password: str


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class AdminProfileUpdate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        populate_by_name=True,
        str_strip_whitespace=True,
    )

    email: EmailStr | None = Field(default=None, max_length=150)
    full_name: str | None = Field(
        default=None,
        alias="fullName",
        min_length=1,
        max_length=100,
    )
    phone: str | None = Field(
        default=None,
        max_length=16,
        pattern=r"^\+?[0-9]{10,15}$",
    )
    designation: str | None = Field(default=None, max_length=100)
    gender: Literal["Male", "Female", "Other"] | None = None
    address: str | None = Field(default=None, max_length=500)
    photo: str | None = Field(default=None, max_length=1_400_000)

    @field_validator("email")
    @classmethod
    def require_email_when_supplied(cls, value):
        if value is None:
            raise ValueError("Email is required.")
        return value

    @field_validator("email", "phone", "photo", mode="before")
    @classmethod
    def normalize_empty_values(cls, value):
        return None if value == "" else value

    @field_validator("photo")
    @classmethod
    def validate_photo(cls, value):
        return validate_image_data_url(value, "Admin profile photo")


class AdminProfileResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    email: EmailStr
    full_name: str | None = Field(default=None, alias="fullName")
    phone: str | None = None
    designation: str | None = None
    gender: Literal["Male", "Female", "Other"] | None = None
    address: str | None = None
    photo: str | None = None
    role: Literal["admin"] = "admin"


class AdminProfileUpdateResponse(AdminProfileResponse):
    access_token: str = Field(alias="accessToken")


class AdminPasswordUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("New password must not exceed 72 bytes.")
        if not re.fullmatch(
            r"(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,72}",
            value,
        ):
            raise ValueError(
                "New password must contain uppercase, lowercase, a number, "
                "a special character, and no spaces."
            )
        return value


def validate_image_data_url(value, label):
    if value is None:
        return None

    match = re.fullmatch(
        r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})",
        value,
    )
    if not match:
        raise ValueError(
            f"{label} must be a JPEG, PNG, or WEBP image."
        )

    mime_type, encoded = match.groups()
    try:
        image_bytes = base64.b64decode(encoded, validate=True)
    except binascii.Error as error:
        raise ValueError(f"{label} contains invalid image data.") from error

    if not image_bytes or len(image_bytes) > 1024 * 1024:
        raise ValueError(f"{label} must not exceed 1 MB.")

    signatures = {
        "image/jpeg": image_bytes.startswith(b"\xff\xd8\xff"),
        "image/png": image_bytes.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/webp": (
            image_bytes.startswith(b"RIFF")
            and image_bytes[8:12] == b"WEBP"
        ),
    }
    if not signatures[mime_type]:
        raise ValueError(f"{label} does not match its declared image type.")
    return value