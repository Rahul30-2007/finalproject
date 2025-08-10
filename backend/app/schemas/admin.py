# app/schemas/admin.py

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class UserManagement(BaseModel):
    id: Optional[str] = Field(None, description="User ID in database")
    username: str = Field(..., description="Unique username for login")
    email: str = Field(..., description="Email address of the user")
    role: str = Field(..., description="Role assigned to the user (Admin, Teacher, Counselor, Student)")
    is_active: bool = Field(default=True, description="Whether the user account is active")


class SystemSettings(BaseModel):
    max_login_attempts: int = Field(..., description="Number of allowed login attempts before lockout")
    session_timeout_minutes: int = Field(..., description="Auto logout time in minutes")
    enable_two_factor: bool = Field(default=False, description="Enable 2FA for users")
    maintenance_mode: bool = Field(default=False, description="Enable maintenance mode for the system")


class AuditLog(BaseModel):
    id: Optional[str] = Field(None, description="Audit log ID")
    action: str = Field(..., description="Action performed in the system")
    performed_by: str = Field(..., description="Username or ID of the performer")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Time of the action")
    details: Optional[str] = Field(None, description="Additional details about the action")


class BackupStatus(BaseModel):
    last_backup: Optional[datetime] = Field(None, description="Date and time of last backup")
    status: str = Field(..., description="Current status of backup (Success, Failed, In Progress)")
    backup_file: Optional[str] = Field(None, description="Name or path of the backup file")


class ImportResult(BaseModel):
    total_records: int = Field(..., description="Total records processed")
    successful_imports: int = Field(..., description="Number of records successfully imported")
    failed_imports: int = Field(..., description="Number of records that failed import")
    errors: Optional[List[str]] = Field(default_factory=list, description="List of error messages")
