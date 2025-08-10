# config settings
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """Base configuration (common across all environments)"""
    
    # Security
    SECRET_KEY = os.getenv('SECRET_KEY', 'fallback-secret-key-for-dev-only')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'super-secret-jwt-key-change-in-prod')
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600))  # 1 hour
    
    # Database
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///app.db')
    
    # CORS
    ALLOWED_ORIGINS = os.getenv('ALLOWED_ORIGINS', 'http://localhost:3000').split(',')
    
    # AI Model Paths
    RISK_PREDICTION_MODEL_PATH = os.getenv('RISK_PREDICTION_MODEL_PATH', 'app/ai/models/risk_model.pkl')
    
    # Rate Limiting (for API protection)
    RATELIMIT_DEFAULT = "200 per day;50 per hour"


class DevelopmentConfig(Config):
    """Development-specific configurations"""
    DEBUG = True
    SQLALCHEMY_ECHO = True  # Log SQL queries


class TestingConfig(Config):
    """Testing configurations (used with pytest)"""
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'  # In-memory DB for tests
    WTF_CSRF_ENABLED = False  # Disable CSRF for testing


class ProductionConfig(Config):
    """Production configurations (secure settings)"""
    DEBUG = False
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY')  # Must be set in production
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL')  # Must be set (PostgreSQL recommended)
    
    # Security enforcements
    SESSION_COOKIE_SECURE = True
    REMEMBER_COOKIE_SECURE = True


# Config selector
config = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
