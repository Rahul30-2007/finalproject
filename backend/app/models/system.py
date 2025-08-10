# app/models/system.py

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class SystemLog(BaseModel):
    """
    Represents a system log entry for tracking important events.
    """
    id: Optional[str] = Field(None, description="Unique identifier for the log entry")
    level: str = Field(..., description="Log level (INFO, WARNING, ERROR)")
    message: str = Field(..., description="Details of the log event")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Timestamp of the log entry")


class AuditTrail(BaseModel):
    """
    Represents an audit record for tracking user actions in the system.
    """
    id: Optional[str] = Field(None, description="Unique identifier for the audit record")
    user_id: str = Field(..., description="ID of the user who performed the action")
    action: str = Field(..., description="Action performed (e.g., 'Updated settings', 'Deleted user')")
    module: Optional[str] = Field(None, description="Module or section where the action occurred")
    ip_address: Optional[str] = Field(None, description="IP address of the user")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="When the action was performed")
