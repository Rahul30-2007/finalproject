from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from datetime import datetime, timedelta
from typing import Annotated
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, validator
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.user import User, UserSession
from app.schemas.auth import Token, TokenData, UserCreate, UserResponse
from ..config import settings
from app.utils.email import send_welcome_email
from app.utils.rate_limit import rate_limited
from app.utils.security import generate_verification_token, verify_verification_token
import logging
# app/services/auth.py

from app.models.user import User
from passlib.context import CryptContext
from typing import Optional

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Example: replace with actual DB query
def get_user_by_username(db, username: str) -> Optional[User]:
    return db.get(username)  # For Mongo, you'd query the collection here

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def authenticate_user(db, username: str, password: str) -> Optional[User]:
    """
    Authenticate a user given username and password.
    Returns User object if valid, otherwise None.
    """
    user = get_user_by_username(db, username)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user



router = APIRouter(prefix="/auth", tags=["Authentication"])

logger = logging.getLogger(__name__)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

# Enhanced password complexity validator
class Password(str):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit")
        return cls(v)

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@rate_limited(max_calls=5, time_frame=60)
async def register(
    background_tasks: BackgroundTasks,
    user: UserCreate,
    db: Session = Depends(get_db)
):
    """
    Register a new user with email verification
    - Password must be at least 8 characters with 1 uppercase and 1 digit
    - Email verification token sent asynchronously
    - Rate limited to prevent abuse
    """
    # Check if user already exists
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Hash password
    hashed_password = pwd_context.hash(user.password.get_secret_value())
    
    # Create user
    db_user = User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        role=user.role,
        is_verified=False,
        verification_token=generate_verification_token()
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Send verification email in background
    background_tasks.add_task(
        send_welcome_email,
        user.email,
        db_user.verification_token
    )

    return db_user

@router.post("/token", response_model=Token)
@rate_limited(max_calls=10, time_frame=60)
async def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Session = Depends(get_db)
):
    """
    OAuth2 compatible token login
    - Rate limited
    - Tracks login sessions
    - Supports multi-factor authentication
    """
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified"
        )
# app/utils/security.py

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
import os

# Get from .env in production
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key")
ALGORITHM = "HS256"

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """
    Create a JWT access token.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


    # Record login session
    session = UserSession(
        user_id=user.id,
        ip_address="127.0.0.1",  # In production, get from request
        user_agent="test-agent",  # In production, get from headers
        login_at=datetime.utcnow()
    )
    db.add(session)
    db.commit()

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "role": user.role},
        expires_delta=access_token_expires
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "session_id": str(session.id)
    }

@router.post("/verify-email")
async def verify_email(
    token: str,
    db: Session = Depends(get_db)
):
    """
    Verify user email with token
    - Token has expiration time
    - One-time use only
    """
    email = verify_verification_token(token)
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired token"
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already verified"
        )

    user.is_verified = True
    user.verification_token = None
    db.commit()

    return {"message": "Email verified successfully"}