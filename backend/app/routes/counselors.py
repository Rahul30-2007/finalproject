from fastapi import APIRouter, Depends, HTTPException, status, Query
from typing import List, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from pydantic import BaseModel, Field
from ..database import get_db
from ..models.counselor import Counselor, Intervention, CaseNote, SessionLog
from ..models.student import Student
from app.models.user import User
from app.schemas.counselor import (
    CounselorResponse,
    CaseDetails,
    InterventionPlan,
    CaseStatusUpdate,
    CounselorDashboard,
    SessionReport
)

from ..ai.risk_prediction import analyze_case_severity, suggest_interventions
from ..ai.data_processing import generate_case_report
from ..routes.auth import get_current_user
from app.utils.analytics import calculate_counselor_metrics
import logging

router = APIRouter(prefix="/counselors", tags=["Counselors"])
logger = logging.getLogger(__name__)

class CaseFilter(BaseModel):
    status: Optional[str] = Field(None, regex="^(open|closed|pending|followup)$")
    min_severity: Optional[str] = Field(None, regex="^(low|medium|high|critical)$")
    updated_since: Optional[datetime] = None

@router.get("/cases", response_model=List[CaseDetails])
async def get_cases(
    filters: CaseFilter = Depends(),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Advanced case management with:
    - Multi-status filtering
    - Severity thresholds
    - Temporal filtering
    - Pagination control
    """
    if current_user.role != "counselor":
        raise HTTPException(status_code=403, detail="Counselor access required")

    query = db.query(Intervention).filter(
        Intervention.counselor_id == current_user.id
    )

    # Apply filters
    if filters.status:
        query = query.filter(Intervention.status == filters.status)
    if filters.min_severity:
        severity_order = ["low", "medium", "high", "critical"]
        min_index = severity_order.index(filters.min_severity)
        query = query.filter(
            Intervention.severity.in_(severity_order[min_index:])
        )
    if filters.updated_since:
        query = query.filter(Intervention.updated_at >= filters.updated_since)

    cases = query.order_by(
        Intervention.severity.desc(),
        Intervention.updated_at.desc()
    ).limit(limit).all()

    # Enhance with AI analysis
    for case in cases:
        if not case.severity:
            case.severity = analyze_case_severity(case)
        case.suggested_actions = suggest_interventions(case)

    return cases

@router.post("/sessions", status_code=status.HTTP_201_CREATED)
async def log_session(
    student_id: str,
    report: SessionReport,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Document counseling sessions with:
    - Session transcripts
    - Progress markers
    - Follow-up requirements
    - Emotional state analysis
    """
    if current_user.role != "counselor":
        raise HTTPException(status_code=403, detail="Counselor access required")

    # Verify student exists
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Create session log
    session = SessionLog(
        student_id=student_id,
        counselor_id=current_user.id,
        duration=report.duration,
        notes=report.notes,
        emotional_state=report.emotional_state,
        follow_up_required=report.follow_up_required
    )
    db.add(session)

    # Update intervention if exists
    intervention = db.query(Intervention).filter(
        Intervention.student_id == student_id,
        Intervention.status == "active"
    ).first()

    if intervention:
        intervention.last_session = datetime.utcnow()
        if report.follow_up_required:
            intervention.status = "followup"
        
        # Add case note
        note = CaseNote(
            intervention_id=intervention.id,
            author_id=current_user.id,
            content=f"Session logged: {report.notes[:100]}...",
            is_private=report.private_notes
        )
        db.add(note)

    db.commit()
    return {"session_id": session.id, "student_id": student_id}

@router.get("/dashboard", response_model=CounselorDashboard)
async def counselor_dashboard(
    time_range: str = Query("month", regex="^(week|month|quarter)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Counselor performance dashboard with:
    - Caseload analytics
    - Session statistics
    - Intervention success rates
    - Time-based metrics
    """
    if current_user.role != "counselor":
        raise HTTPException(status_code=403, detail="Counselor access required")

    # Calculate date range
    date_ranges = {
        "week": timedelta(days=7),
        "month": timedelta(days=30),
        "quarter": timedelta(days=90)
    }
    start_date = datetime.utcnow() - date_ranges[time_range]

    # Get counselor's cases and sessions
    cases = db.query(Intervention).filter(
        Intervention.counselor_id == current_user.id,
        Intervention.updated_at >= start_date
    ).all()

    sessions = db.query(SessionLog).filter(
        SessionLog.counselor_id == current_user.id,
        SessionLog.session_date >= start_date
    ).all()

    # Calculate metrics
    metrics = calculate_counselor_metrics(cases, sessions)

    # Generate AI insights
    recent_cases = sorted(cases, key=lambda x: x.updated_at, reverse=True)[:5]
    case_insights = [generate_case_report(c) for c in recent_cases]

    return {
        "time_range": time_range,
        "total_cases": len(cases),
        "active_cases": sum(1 for c in cases if c.status == "active"),
        "session_count": len(sessions),
        "metrics": metrics,
        "case_insights": case_insights
    }