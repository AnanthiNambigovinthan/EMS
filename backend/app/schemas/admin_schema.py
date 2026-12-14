
from pydantic import BaseModel, EmailStr
from typing import Optional, Literal


class AdminCreate(BaseModel):
    email: EmailStr
    password: str


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class AdminProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    designation: Optional[str] = None
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    address: Optional[str] = None
    photo: Optional[str] = None
class AdminPasswordUpdate(BaseModel):
    current_password: str
    new_password: str