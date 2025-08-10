# app/utils/security.py

from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
import os

# In production, keep this in your .env
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key")
SECURITY_SALT = os.getenv("SECURITY_SALT", "email-confirm-salt")

serializer = URLSafeTimedSerializer(SECRET_KEY)

def generate_verification_token(email: str) -> str:
    """
    Generate a signed token for email verification.
    """
    return serializer.dumps(email, salt=SECURITY_SALT)

def verify_verification_token(token: str, expiration: int = 3600) -> str:
    """
    Verify a signed token and return the email if valid.
    """
    try:
        email = serializer.loads(token, salt=SECURITY_SALT, max_age=expiration)
        return email
    except SignatureExpired:
        raise ValueError("Token has expired")
    except BadSignature:
        raise ValueError("Invalid token")
