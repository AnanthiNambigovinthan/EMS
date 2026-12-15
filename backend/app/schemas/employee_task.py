
from datetime import date, datetime
from pydantic import BaseModel, ConfigDict


class EmployeeTaskResponse(BaseModel):
    id: int
    project_id: int | None = None
    title: str
    description: str
    deadline: date
    priority: str
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EmployeeTaskStatusUpdate(BaseModel):
    status: str
