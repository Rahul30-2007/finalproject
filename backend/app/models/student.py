from sqlalchemy import Column, Integer, String, DateTime, Float, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from ..database import Base

class Student(Base):
    _tablename_ = "students"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=True)
    phone = Column(String(20), nullable=True)
    date_of_birth = Column(DateTime, nullable=True)
    enrollment_date = Column(DateTime, default=datetime.utcnow)
    class_level = Column(String(50), nullable=True)
    department = Column(String(100), nullable=True)
    
    # Academic metrics
    current_gpa = Column(Float, default=0.0)
    total_credits = Column(Integer, default=0)
    attendance_rate = Column(Float, default=100.0)
    
    # Risk factors
    family_income = Column(String(20), default="medium")  # low, medium, high
    has_disabilities = Column(Boolean, default=False)
    first_generation_college = Column(Boolean, default=False)
    
    # Status
    is_active = Column(Boolean, default=True)
    graduation_status = Column(String(20), default="enrolled")  # enrolled, graduated, dropped_out
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User")
    grades = relationship("Grade", back_populates="student")
    attendances = relationship("Attendance", back_populates="student")
    interventions = relationship("Intervention", back_populates="student")
    sessions = relationship("SessionLog", back_populates="student")
    behaviors = relationship("StudentBehavior")
    academics = relationship("StudentAcademic")

class Grade(Base):
    _tablename_ = "grades"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    subject_code = Column(String(20), nullable=False)
    subject_name = Column(String(100), nullable=False)
    marks = Column(Float, nullable=False)
    max_marks = Column(Float, default=100.0)
    grade_letter = Column(String(5), nullable=True)
    semester = Column(String(20), nullable=True)
    academic_year = Column(String(10), nullable=False)
    exam_type = Column(String(50), default="final")  # midterm, final, assignment, etc.
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    student = relationship("Student", back_populates="grades")

class Attendance(Base):
    _tablename_ = "attendance"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    subject_code = Column(String(20), nullable=False)
    date = Column(DateTime, nullable=False)
    status = Column(String(20), nullable=False)  # Present, Absent, Late, Excused
    period = Column(Integer, nullable=True)
    notes = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    student = relationship("Student", back_populates="attendances")

class StudentBehavior(Base):
    _tablename_ = "student_behavior"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    behavior_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String(20), default="medium")  # low, medium, high, critical
    date_observed = Column(DateTime, default=datetime.utcnow)
    reported_by = Column(String(100), nullable=True)
    action_taken = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    student = relationship("Student")

class StudentAcademic(Base):
    _tablename_ = "student_academic"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(50), ForeignKey("students.student_id"), nullable=False)
    academic_year = Column(String(10), nullable=False)
    semester = Column(String(20), nullable=True)
    total_credits = Column(Integer, default=0)
    credits_earned = Column(Integer, default=0)
    semester_gpa = Column(Float, default=0.0)
    cumulative_gpa = Column(Float, default=0.0)
    academic_standing = Column(String(50), default="good")  # good, probation, suspension
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    student = relationship("Student")