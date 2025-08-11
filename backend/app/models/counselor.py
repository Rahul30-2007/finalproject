from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean, ForeignKey, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from ..database import Base

class SeverityLevel(enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"

class InterventionStatus(enum.Enum):
    open = "open"
    active = "active"
    pending = "pending"
    followup = "followup"
    closed = "closed"

class Counselor(Base):
    _tablename_ = "counselors"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False)
    specialization = Column(String(100), nullable=True)
    license_number = Column(String(100), nullable=True)
    years_experience = Column(Integer, default=0)
    max_caseload = Column(Integer, default=50)
    
    # Contact information
    office_location = Column(String(100), nullable=True)
    phone_extension = Column(String(10), nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True)
    hire_date = Column(DateTime, default=datetime.utcnow)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User")
    interventions = relationship("Intervention", back_populates="counselor")
    case_notes = relationship("CaseNote", foreign_keys="[CaseNote.author_id]", back_populates="author")
    sessions = relationship("SessionLog", back_populates="counselor")

class Intervention(Base):
    _tablename_ = "interventions"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    counselor_id = Column(Integer, ForeignKey("counselors.id"), nullable=False)
    
    # Case details
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(50), nullable=True)  # academic, personal, financial, etc.
    severity = Column(Enum(SeverityLevel), default=SeverityLevel.medium)
    status = Column(Enum(InterventionStatus), default=InterventionStatus.open)
    
    # Timeline
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    target_completion_date = Column(DateTime, nullable=True)
    actual_completion_date = Column(DateTime, nullable=True)
    last_session = Column(DateTime, nullable=True)
    
    # Outcome tracking
    success_indicators = Column(Text, nullable=True)
    outcome_notes = Column(Text, nullable=True)
    follow_up_required = Column(Boolean, default=True)
    
    # AI-generated fields
    suggested_actions = relationship("SuggestedAction", back_populates="intervention")
    
    # Relationships
    student = relationship("Student", back_populates="interventions")
    counselor = relationship("Counselor", back_populates="interventions")
    case_notes = relationship("CaseNote", back_populates="intervention")
    session_logs = relationship("SessionLog", back_populates="intervention")

class CaseNote(Base):
    _tablename_ = "case_notes"
    
    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(Integer, ForeignKey("interventions.id"), nullable=False)
    author_id = Column(Integer, ForeignKey("counselors.id"), nullable=False)
    
    content = Column(Text, nullable=False)
    is_private = Column(Boolean, default=False)
    note_type = Column(String(50), default="general")  # assessment, progress, contact, etc.
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    intervention = relationship("Intervention", back_populates="case_notes")
    author = relationship("Counselor", back_populates="case_notes")

class SessionLog(Base):
    _tablename_ = "session_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    counselor_id = Column(Integer, ForeignKey("counselors.id"), nullable=False)
    intervention_id = Column(Integer, ForeignKey("interventions.id"), nullable=True)
    
    # Session details
    session_type = Column(String(50), default="individual")  # individual, group, crisis
    duration = Column(Integer, nullable=False)  # in minutes
    session_date = Column(DateTime, default=datetime.utcnow)
    location = Column(String(100), default="office")
    
    # Session content
    notes = Column(Text, nullable=False)
    objectives = Column(Text, nullable=True)
    interventions_used = Column(Text, nullable=True)
    homework_assigned = Column(Text, nullable=True)
    
    # Assessment
    emotional_state = Column(String(50), nullable=True)
    progress_rating = Column(Integer, nullable=True)  # 1-10 scale
    follow_up_required = Column(Boolean, default=False)
    next_session_date = Column(DateTime, nullable=True)
    
    # Privacy
    private_notes = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    student = relationship("Student", back_populates="sessions")
    counselor = relationship("Counselor", back_populates="sessions")
    intervention = relationship("Intervention", back_populates="session_logs")

class SuggestedAction(Base):
    _tablename_ = "suggested_actions"
    
    id = Column(Integer, primary_key=True, index=True)
    intervention_id = Column(Integer, ForeignKey("interventions.id"), nullable=False)
    
    action = Column(String(200), nullable=False)
    priority = Column(String(20), default="medium")  # low, medium, high, urgent
    rationale = Column(Text, nullable=True)
    estimated_impact = Column(String(20), nullable=True)  # low, medium, high
    
    is_implemented = Column(Boolean, default=False)
    implementation_date = Column(DateTime, nullable=True)
    implementation_notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    intervention = relationship("Intervention", back_populates="suggested_actions")