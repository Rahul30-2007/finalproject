from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from typing import List
from sqlalchemy.orm import Session
from datetime import datetime
from ..database import get_db
from ..models.user import User
from ..models.system import SystemLog, AuditTrail
from ..schemas.admin import (
    UserManagement,
    SystemSettings,
    AuditLog,
    BackupStatus,
    ImportResult
)
from ..routes.auth import get_current_user
from ..services.backup import create_system_backup
from ..services.import_export import import_data
import logging
import pandas as pd
from io import BytesIO
from typing import Optional
from datetime import datetime, timedelta

router = APIRouter(prefix="/admin", tags=["Administration"])

logger = logging.getLogger(__name__)

@router.get("/users", response_model=List[UserManagement])
async def get_all_users(
    role: Optional[str] = None,
    active: Optional[bool] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can access user management"
        )
    
    query = db.query(User)
    
    if role:
        query = query.filter(User.role == role)
    if active is not None:
        query = query.filter(User.is_active == active)
    
    users = query.all()
    return users

@router.post("/system-settings", response_model=SystemSettings)
async def update_system_settings(
    settings: SystemSettings,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can update system settings"
        )
    
    # Implementation would update your system settings
    # This is a placeholder - implement based on your settings storage
    
    # Log the change
    log = SystemLog(
        action="update_system_settings",
        user_id=current_user.id,
        details=f"Updated settings: {settings.dict()}",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    db.commit()
    
    return settings

@router.get("/audit-logs", response_model=List[AuditLog])
async def get_audit_logs(
    action: Optional[str] = None,
    user_id: Optional[int] = None,
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can access audit logs"
        )
    
    query = db.query(AuditTrail).filter(
        AuditTrail.timestamp >= datetime.utcnow() - timedelta(days=days)
    )
    
    if action:
        query = query.filter(AuditTrail.action.contains(action))
    if user_id:
        query = query.filter(AuditTrail.user_id == user_id)
    
    logs = query.order_by(AuditTrail.timestamp.desc()).all()
    return logs

@router.post("/backup", response_model=BackupStatus)
async def create_backup(
    full: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can create backups"
        )
    
    try:
        backup_result = create_system_backup(full=full)
        
        # Log the backup
        log = SystemLog(
            action="system_backup",
            user_id=current_user.id,
            details=f"Created {'full' if full else 'partial'} backup",
            timestamp=datetime.utcnow()
        )
        db.add(log)
        db.commit()
        
        return {
            "status": "success",
            "backup_file": backup_result["filename"],
            "size": backup_result["size"],
            "timestamp": datetime.utcnow()
        }
    except Exception as e:
        logger.error(f"Backup failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Backup failed: {str(e)}"
        )

@router.post("/import-data", response_model=ImportResult)
async def import_data_from_file(
    file: UploadFile = File(...),
    data_type: str = "students",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can import data"
        )
    
    try:
        contents = await file.read()
        df = pd.read_excel(BytesIO(contents))
        
        # Import data based on type
        result = import_data(data_type, df, db)
        
        # Log the import
        log = SystemLog(
            action="data_import",
            user_id=current_user.id,
            details=f"Imported {len(result['imported'])} {data_type} records",
            timestamp=datetime.utcnow()
        )
        db.add(log)
        db.commit()
        
        return {
            "data_type": data_type,
            "imported": len(result["imported"]),
            "skipped": len(result["skipped"]),
            "errors": result["errors"],
            "timestamp": datetime.utcnow()
        }
    except Exception as e:
        logger.error(f"Data import failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Data import failed: {str(e)}"
        )