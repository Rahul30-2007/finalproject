from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base

class HOD(Base):
    _tablename_ = "hods"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False)
    department = Column(String(100), nullable=False)
    years_experience = Column(Integer, default=0)
    
    # Contact information
    office_location = Column(String(100), nullable=True)
    phone_extension = Column(String(10), nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True)
    appointment_date = Column(DateTime, default=datetime.utcnow)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User")
    reports = relationship("DepartmentReport", back_populates="hod")

class DepartmentReport(Base):
    _tablename_ = "department_reports"
    
    id = Column(Integer, primary_key=True, index=True)
    hod_id = Column(Integer, ForeignKey("hods.id"), nullable=False)
    department = Column(String(100), nullable=False)
    
    # Report period
    report_period = Column(String(50), nullable=False)  # monthly, quarterly, yearly
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    
    # Metrics
    total_students = Column(Integer, default=0)
    active_teachers = Column(Integer, default=0)
    average_gpa = Column(Float, default=0.0)
    attendance_rate = Column(Float, default=0.0)  
    
    # Risk metrics
    high_risk_students = Column(Integer, default=0)
    interventions_count = Column(Integer, default=0)
    success_rate = Column(Float, default=0.0)
    
    # Report content
    summary = Column(Text, nullable=True)
    recommendations = Column(Text, nullable=True)
    action_items = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    hod = relationship("HOD", back_populates="reports")