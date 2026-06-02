from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, ConfigDict


class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Token(BaseSchema):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseSchema):
    user_id: int
    role: str
    department_id: Optional[int]
    program_id: Optional[int]


class UserCreate(BaseSchema):
    email: EmailStr
    password: str
    full_name: Optional[str]
    role: str
    department_id: Optional[int]
    program_id: Optional[int]


class UserRead(BaseSchema):
    id: int
    email: EmailStr
    full_name: Optional[str]
    role: str
    department_id: Optional[int]
    program_id: Optional[int]


class StudentCreate(BaseSchema):
    email: EmailStr
    password: str
    full_name: str
    roll_number: str
    department_id: int
    program_id: int
    cgpa: Optional[float]


class StudentUpdate(BaseSchema):
    full_name: Optional[str]
    phone: Optional[str]
    cgpa: Optional[float]
    date_of_birth: Optional[str]
    tenth_percentage: Optional[float]
    twelfth_percentage: Optional[float]
    semester: Optional[int]
    backlogs: Optional[int]
    skills: Optional[str]
    projects: Optional[str]


class DriveCreate(BaseSchema):
    company_name: str
    job_role: str
    salary_package: Optional[str]
    min_cgpa: Optional[float]
    eligible_department_ids: List[int]
    program_ids: Optional[List[int]]
    last_date: Optional[str]
    application_link: Optional[str] = None


class ApplicationCreate(BaseSchema):
    drive_id: int


class StudentRead(BaseSchema):
    id: int
    user_id: int
    roll_number: Optional[str]
    cgpa: Optional[float]
    phone: Optional[str]
    date_of_birth: Optional[str]
    tenth_percentage: Optional[float]
    twelfth_percentage: Optional[float]
    semester: Optional[int]
    backlogs: Optional[int]
    skills: Optional[str]
    projects: Optional[str]
    photo_path: Optional[str]
    photo_url: Optional[str]
    resume_path: Optional[str]
    resume_url: Optional[str]
    department_id: Optional[int]
    program_id: Optional[int]
    email: Optional[EmailStr]
    full_name: Optional[str]
    is_alumni: Optional[bool]


class DriveRead(BaseSchema):
    id: int
    company_name: str
    job_role: str
    salary_package: Optional[str]
    min_cgpa: Optional[float]
    program_ids: Optional[List[int]]
    eligible_department_ids: List[int]
    last_date: Optional[datetime]
    application_link: Optional[str] = None
    status: str


class ApplicationRead(BaseSchema):
    id: int
    student_id: int
    drive_id: int
    applied_at: datetime
    status: str
    student_name: Optional[str]
    drive_company: Optional[str]
    drive_role: Optional[str]


class DepartmentRead(BaseSchema):
    id: int
    name: str
    program_id: Optional[int]


class NotificationRead(BaseSchema):
    id: int
    title: str
    message: str
    date: str
    type: str
    unread: Optional[bool]


class ProgramRead(BaseSchema):
    id: int
    name: str


class PushSubscriptionKeys(BaseModel):
    p256dh: str
    auth: str

class PushSubscriptionCreate(BaseModel):
    endpoint: str
    expirationTime: Optional[str] = None
    keys: PushSubscriptionKeys
