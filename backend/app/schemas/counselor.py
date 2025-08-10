# app/schemas/counselor.py

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class CounselorResponse(BaseModel):
    id: str
    name: str
    email: str
    specialization: Optional[str] = None


class CaseDetails(BaseModel):
    case_id: str
    student_id: str
    counselor_id: str
    issue_description: str
    status: str = "Open"
    created_at: datetime = Field(default_factory=datetime.utcnow)


class InterventionPlan(BaseModel):
    case_id: str
    steps: List[str]
    goals: List[str]
    expected_outcome: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class CaseStatusUpdate(BaseModel):
    case_id: str
    new_status: str
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class CounselorDashboard(BaseModel):
    total_cases: int
    active_cases: int
    closed_cases: int
    upcoming_sessions: int


class SessionReport(BaseModel):
    session_id: str
    case_id: str
    counselor_id: str
    notes: str
    recommendations: Optional[str] = None
    session_date: datetime = Field(default_factory=datetime.utcnow)
