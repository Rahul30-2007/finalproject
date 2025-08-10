from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from ..database import get_db
from ..models.student import Student, StudentBehavior, StudentAcademic
from ..models.user import User
from app.models.student import (
    StudentCreate, 
    StudentUpdate, 
    StudentResponse,
    BehaviorCreate,
    AcademicCreate,
    RiskAssessment
)

from ..ai.risk_prediction import predict_risk_level, analyze_behavior_patterns
from ..ai.data_processing import preprocess_student_data
from ..routes.auth import get_current_user
from ..config import settings

router = APIRouter(prefix="/students", tags=["Students"])

@router.post("/", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
async def create_student(
    student: StudentCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["admin", "teacher", "hod"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins, teachers, and HODs can create student records"
        )
    
    # Check if student already exists
    db_student = db.query(Student).filter(Student.student_id == student.student_id).first()
    if db_student:
        raise HTTPException(status_code=400, detail="Student ID already registered")
    
    # Preprocess data before saving
    processed_data = preprocess_student_data(student.dict())
    
    new_student = Student(**processed_data)
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    
    # Initial risk assessment
    initial_risk = predict_risk_level(new_student)
    new_student.risk_level = initial_risk["risk_level"]
    new_student.risk_factors = initial_risk["risk_factors"]
    db.commit()
    
    return new_student

@router.get("/", response_model=List[StudentResponse])
async def get_students(
    skip: int = 0,
    limit: int = 100,
    risk_level: Optional[str] = None,
    department: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Student)
    
    if risk_level:
        query = query.filter(Student.risk_level == risk_level)
    if department:
        query = query.filter(Student.department == department)
    
    # Apply role-based filtering
    if current_user.role == "teacher":
        query = query.filter(Student.advisor_id == current_user.id)
    elif current_user.role == "hod":
        query = query.filter(Student.department == current_user.department)
    
    students = query.offset(skip).limit(limit).all()
    return students

@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Authorization check
    if current_user.role == "teacher" and student.advisor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this student's records"
        )
    
    return student

@router.get("/{student_id}/risk", response_model=RiskAssessment)
async def get_student_risk(
    student_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get recent behaviors and academics for comprehensive assessment
    behaviors = db.query(StudentBehavior).filter(
        StudentBehavior.student_id == student_id
    ).order_by(StudentBehavior.date.desc()).limit(30).all()
    
    academics = db.query(StudentAcademic).filter(
        StudentAcademic.student_id == student_id
    ).order_by(StudentAcademic.semester.desc()).first()
    
    # Prepare data for AI prediction
    student_data = {
        **student.__dict__,
        "recent_behaviors": [b.__dict__ for b in behaviors],
        "academic_performance": academics.__dict__ if academics else None
    }
    
    # Get prediction from AI module
    risk_assessment = predict_risk_level(student_data)
    
    # Update student record with new risk assessment
    student.risk_level = risk_assessment["risk_level"]
    student.risk_factors = risk_assessment["risk_factors"]
    student.last_risk_assessment = datetime.utcnow()
    db.commit()
    
    return risk_assessment

@router.post("/{student_id}/behavior", status_code=status.HTTP_201_CREATED)
async def add_behavior_record(
    student_id: str,
    behavior: BehaviorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if user is authorized to add behavior records
    if current_user.role not in ["teacher", "hod", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to add behavior records"
        )
    
    new_behavior = StudentBehavior(
        student_id=student_id,
        **behavior.dict(),
        reported_by=current_user.id
    )
    db.add(new_behavior)
    db.commit()
    
    # Trigger real-time risk reassessment
    risk_assessment = await get_student_risk(student_id, db, current_user)
    
    return {
        "behavior_record": new_behavior,
        "updated_risk_assessment": risk_assessment
    }

@router.post("/{student_id}/academic", status_code=status.HTTP_201_CREATED)
async def add_academic_record(
    student_id: str,
    academic: AcademicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check if user is authorized to add academic records
    if current_user.role not in ["teacher", "hod", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to add academic records"
        )
    
    # Check if academic record for this semester already exists
    existing_record = db.query(StudentAcademic).filter(
        StudentAcademic.student_id == student_id,
        StudentAcademic.semester == academic.semester
    ).first()
    
    if existing_record:
        # Update existing record
        for key, value in academic.dict().items():
            setattr(existing_record, key, value)
    else:
        # Create new record
        existing_record = StudentAcademic(
            student_id=student_id,
            **academic.dict()
        )
        db.add(existing_record)
    
    db.commit()
    
    # Trigger risk reassessment
    risk_assessment = await get_student_risk(student_id, db, current_user)
    
    return {
        "academic_record": existing_record,
        "updated_risk_assessment": risk_assessment
    }

@router.get("/{student_id}/timeline")
async def get_student_timeline(
    student_id: str,
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get all relevant data for timeline
    behaviors = db.query(StudentBehavior).filter(
        StudentBehavior.student_id == student_id,
        StudentBehavior.date >= datetime.utcnow() - timedelta(days=days)
    ).order_by(StudentBehavior.date.desc()).all()
    
    academics = db.query(StudentAcademic).filter(
        StudentAcademic.student_id == student_id
    ).order_by(StudentAcademic.semester.desc()).all()
    
    # Analyze behavior patterns using AI
    behavior_analysis = analyze_behavior_patterns([b.__dict__ for b in behaviors])
    
    return {
        "student": student,
        "behaviors": behaviors,
        "academics": academics,
        "behavior_analysis": behavior_analysis,
        "time_range": f"Last {days} days"
    }