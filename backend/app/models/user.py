# app/models/user.py

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class User(BaseModel):
    """
    Represents a system user in RiseUp AI.
    Can be a Student, Teacher, Counselor, or Admin.
    """
    id: Optional[str] = Field(None, description="Unique identifier for the user")
    username: str = Field(..., description="Unique username for login")
    email: EmailStr = Field(..., description="Email address of the user")
    role: str = Field(
        ..., 
        description="Role of the user (Admin, Teacher, Counselor, Student)"
    )
    hashed_password: Optional[str] = Field(None, description="Hashed password for authentication")
    is_active: bool = Field(default=True, description="Whether the user account is active")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="When the user was created")
    updated_at: datetime = Field(default_factory=datetime.utcnow, description="When the user was last updated")
