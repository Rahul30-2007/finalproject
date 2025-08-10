# app/schemas/teacher.py

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


class TeacherCreate(BaseModel):
    name: str
    email: EmailStr
    subject: str
    department: Optional[str] = None
    password: str


class TeacherResponse(BaseModel):
    id: str
    name: str
    email: EmailStr
    subject: str
    department: Optional[str] = None
    is_active: bool


class TeacherDashboard(BaseModel):
    total_classes: int
    total_students: int
    upcoming_classes: int
    completed_classes: int


class ClassReport(BaseModel):
    class_id: str
    date: datetime
    topic: str
    attendance_percentage: float
    remarks: Optional[str] = None


class AvailabilitySlot(BaseModel):
    teacher_id: str
    day_of_week: str  # e.g., "Monday", "Tuesday"
    start_time: str   # e.g., "09:00"
    end_time: str     # e.g., "10:30"
