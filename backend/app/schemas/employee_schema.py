
from pydantic import BaseModel
from datetime import date


class EmployeeCreate(BaseModel):
    employee_id: str
    full_name: str
    email: str
    username: str
    password: str
    phone: str
    department: str
    designation: str
    joining_date: date
    employment_type: str
    status: str
