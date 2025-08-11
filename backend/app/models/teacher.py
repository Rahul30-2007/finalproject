from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Time
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base

class Teacher(Base):
    _tablename_ = "teachers"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False)
    department = Column(String(100), nullable=False)
    specialization = Column(String(100), nullable=True)
    qualification = Column(String(200), nullable=True)
    years_experience = Column(Integer, default=0)
    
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
    availability = relationship("TeacherAvailability", back_populates="teacher")

class TeacherAvailability(Base):
    _tablename_ = "teacher_availability"
    
    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id"), nullable=False)
    
    day_of_week = Column(Integer, nullable=False)  # 0=Monday, 6=Sunday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    is_available = Column(Boolean, default=True)
    slot_type = Column(String(50), default="office_hours")  # teaching, office_hours, consultation
    max_students = Column(Integer, nullable=True)
    location = Column(String(100), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    teacher = relationship("Teacher", back_populates="availability")