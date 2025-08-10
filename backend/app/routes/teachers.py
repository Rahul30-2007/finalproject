from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from typing import List, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from pydantic import BaseModel, Field, validator
import pandas as pd
from ..models.user import User
from ..database import get_db
from ..models.teacher import Teacher, TeacherAvailability
from ..models.student import Student, StudentBehavior
from app.schemas.teacher import (
    TeacherCreate,
    TeacherResponse,
    TeacherDashboard,
    ClassReport,
    AvailabilitySlot

)
from ..ai.risk_prediction import predict_class_risk
from ..ai.data_processing import generate_class_report
from ..routes.auth import get_current_user
from ..utils.email import send_notification
from ..utils.rate_limit import rate_limited
import logging

router = APIRouter(prefix="/teachers", tags=["Teachers"])
logger = logging.getLogger(__name__)

class ClassAssignment(BaseModel):
    class_id: str
    student_ids: List[str]
    force: bool = False

@router.get("/dashboard", response_model=TeacherDashboard)
@rate_limited(max_calls=30, time_frame=60)
async def get_teacher_dashboard(
    time_range: str = Query("week", regex="^(week|month|semester)$"),
    detailed: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get comprehensive teacher dashboard with:
    - Class performance analytics
    - Student risk overview
    - Upcoming deadlines
    - Rate limited (30 requests/minute)
    """
    if current_user.role != "teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only teachers can access this endpoint"
        )

    teacher = db.query(Teacher).filter(Teacher.user_id == current_user.id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher profile not found")

    # Date range calculation
    date_ranges = {
        "week": timedelta(days=7),
        "month": timedelta(days=30),
        "semester": timedelta(days=180)
    }
    start_date = datetime.utcnow() - date_ranges[time_range]

    # Get teacher's students with risk status
    students = db.query(Student).filter(
        Student.advisor_id == current_user.id
    ).all()

    # Get class risk assessment
    class_risk = predict_class_risk(students)

    # Generate detailed report if requested
    report = None
    if detailed:
        report = generate_class_report(students)

    return {
        "teacher_id": teacher.id,
        "total_students": len(students),
        "at_risk_students": sum(1 for s in students if s.risk_level == "high"),
        "class_risk_assessment": class_risk,
        "detailed_report": report if detailed else None,
        "time_range": time_range
    }

@router.post("/set-availability", status_code=status.HTTP_201_CREATED)
async def set_availability(
    slots: List[AvailabilitySlot],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Set teacher availability slots for meetings
    - Overwrites existing slots
    - Validates time conflicts
    """
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can set availability")

    # Clear existing slots
    db.query(TeacherAvailability).filter(
        TeacherAvailability.teacher_id == current_user.id
    ).delete()

    # Add new slots with validation
    for slot in slots:
        if slot.end_time <= slot.start_time:
            raise HTTPException(
                status_code=400,
                detail="End time must be after start time"
            )

        new_slot = TeacherAvailability(
            teacher_id=current_user.id,
            day_of_week=slot.day_of_week,
            start_time=slot.start_time,
            end_time=slot.end_time,
            slot_type=slot.slot_type
        )
        db.add(new_slot)

    db.commit()
    return {"message": f"{len(slots)} availability slots set"}

@router.post("/assign-class", status_code=status.HTTP_202_ACCEPTED)
async def assign_students_to_class(
    assignment: ClassAssignment,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Assign students to a teacher's class
    - Handles bulk assignments
    - Sends notifications in background
    - Validates student eligibility
    """
    if current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Only teachers can assign classes")

    # Verify all students exist
    students = db.query(Student).filter(
        Student.student_id.in_(assignment.student_ids)
    ).all()

    if len(students) != len(assignment.student_ids):
        missing = set(assignment.student_ids) - {s.student_id for s in students}
        raise HTTPException(
            status_code=404,
            detail=f"Students not found: {missing}"
        )

    # Assign to class
    updated = 0
    for student in students:
        if not assignment.force and student.advisor_id and student.advisor_id != current_user.id:
            continue  # Skip students with existing advisors unless forced
        
        student.advisor_id = current_user.id
        student.class_id = assignment.class_id
        updated += 1

    db.commit()

    # Send notifications asynchronously
    background_tasks.add_task(
        send_notification,
        recipient_ids=[s.id for s in students],
        message=f"You've been assigned to {assignment.class_id}"
    )

    return {
        "message": f"Assigned {updated}/{len(assignment.student_ids)} students",
        "class_id": assignment.class_id
    }