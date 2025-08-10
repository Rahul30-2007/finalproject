from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from typing import List, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from pydantic import BaseModel, Field, validator
import pandas as pd
from ..database import get_db
from ..models.hod import HOD, DepartmentReport
from ..models.student import Student, DepartmentStats
from ..models.teacher import Teacher
from app.models.user import User
from ..models.hod import (
    HODResponse,
    DepartmentDashboard,
    InterventionReport,
    DepartmentTrends,
    DepartmentAlert
)
from ..ai.risk_prediction import predict_department_risk, analyze_department_trends
from ..ai.data_processing import generate_department_report
from ..routes.auth import get_current_user
from ..utils.email import send_department_alert
from ..utils.analytics import calculate_department_metrics
import logging

router = APIRouter(prefix="/hods", tags=["Heads of Department"])
logger = logging.getLogger(__name__)

class DepartmentFilter(BaseModel):
    time_range: str = Field("month", regex="^(week|month|semester|year)$")
    risk_threshold: Optional[str] = Field(None, regex="^(low|medium|high)$")

@router.get("/dashboard", response_model=DepartmentDashboard)
async def get_department_dashboard(
    filters: DepartmentFilter = Depends(),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Comprehensive department dashboard for HODs with:
    - Real-time risk analytics
    - Faculty performance metrics
    - Student achievement trends
    - Customizable time ranges
    """
    if current_user.role != "hod":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only HODs can access this endpoint"
        )

    hod = db.query(HOD).filter(HOD.user_id == current_user.id).first()
    if not hod:
        raise HTTPException(status_code=404, detail="HOD profile not found")

    # Calculate date range
    date_ranges = {
        "week": timedelta(days=7),
        "month": timedelta(days=30),
        "semester": timedelta(days=180),
        "year": timedelta(days=365)
    }
    start_date = datetime.utcnow() - date_ranges[filters.time_range]

    # Get department data
    students = db.query(Student).filter(
        Student.department == hod.department,
        Student.last_updated >= start_date
    ).all()

    teachers = db.query(Teacher).filter(
        Teacher.department == hod.department
    ).all()

    # Generate AI-powered risk assessment
    risk_assessment = predict_department_risk(students, filters.risk_threshold)

    # Calculate department metrics
    metrics = calculate_department_metrics(
        students=students,
        teachers=teachers,
        department=hod.department,
        db=db
    )

    return {
        "department": hod.department,
        "time_range": filters.time_range,
        "total_students": len(students),
        "total_faculty": len(teachers),
        "risk_assessment": risk_assessment,
        "key_metrics": metrics,
        "last_updated": datetime.utcnow()
    }

@router.post("/send-alert", status_code=status.HTTP_202_ACCEPTED)
async def send_department_alert(
    alert: DepartmentAlert,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Broadcast emergency alerts to department members with:
    - Priority levels (low/medium/high/critical)
    - Targeted recipient groups
    - Delivery receipts
    """
    if current_user.role != "hod":
        raise HTTPException(status_code=403, detail="HOD access required")

    hod = db.query(HOD).filter(HOD.user_id == current_user.id).first()
    if not hod:
        raise HTTPException(status_code=404, detail="HOD profile not found")

    # Get recipients based on alert scope
    recipients = []
    if alert.scope == "faculty":
        recipients = db.query(Teacher).filter(
            Teacher.department == hod.department
        ).all()
    elif alert.scope == "students":
        recipients = db.query(Student).filter(
            Student.department == hod.department
        ).all()
    else:  # 'all'
        recipients = db.query(Teacher).filter(
            Teacher.department == hod.department
        ).all() + db.query(Student).filter(
            Student.department == hod.department
        ).all()

    # Send alerts in background
    background_tasks.add_task(
        send_department_alert,
        recipients=[r.email for r in recipients],
        message=alert.message,
        priority=alert.priority
    )

    # Log the alert
    report = DepartmentReport(
        hod_id=hod.id,
        alert_type=alert.scope,
        recipients_count=len(recipients),
        message=alert.message[:500],  # Truncate long messages
        priority=alert.priority
    )
    db.add(report)
    db.commit()

    return {
        "message": f"Alert sent to {len(recipients)} recipients",
        "alert_id": report.id
    }

@router.get("/trends", response_model=DepartmentTrends)
async def get_department_trends(
    metric: str = Query("risk", regex="^(risk|performance|attendance)$"),
    interval: str = Query("monthly", regex="^(weekly|monthly|semester)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    AI-powered trend analysis for:
    - Risk patterns
    - Academic performance
    - Attendance correlations
    - Custom time intervals
    """
    if current_user.role != "hod":
        raise HTTPException(status_code=403, detail="HOD access required")

    hod = db.query(HOD).filter(HOD.user_id == current_user.id).first()
    if not hod:
        raise HTTPException(status_code=404, detail="HOD profile not found")

    # Get historical department data
    stats = db.query(DepartmentStats).filter(
        DepartmentStats.department == hod.department
    ).order_by(DepartmentStats.date).all()

    # AI trend analysis
    trends = analyze_department_trends(
        stats_data=[s.__dict__ for s in stats],
        metric=metric,
        interval=interval
    )

    return {
        "department": hod.department,
        "metric": metric,
        "interval": interval,
        "trends": trends,
        "last_data_point": stats[-1].date if stats else None
    }