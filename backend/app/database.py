# database connection
"""
Database Configuration and Utilities

Responsibilities:
1. Initialize SQLAlchemy with Flask
2. Manage database sessions
3. Provide helper functions for common operations
4. Ensure proper connection cleanup
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, scoped_session
from flask_sqlalchemy import SQLAlchemy
from contextlib import contextmanager
import logging

# Initialize SQLAlchemy without binding to Flask app yet (circular import prevention)
db = SQLAlchemy()

# Base for declarative models
Base = declarative_base()

# Configure logging for SQL queries (debug only)
logging.basicConfig()
logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)

def init_app(app):
    """Bind SQLAlchemy to Flask app and configure settings"""
    db.init_app(app)
    
    # Create tables if they don't exist (only for development)
    with app.app_context():
        if app.config.get('ENV') == 'development':
            db.create_all()

@contextmanager
def session_scope():
    """Provide a transactional scope around database operations.
    
    Usage:
    with session_scope() as session:
        user = User(name='John')
        session.add(user)
    """
    session = db.session
    try:
        yield session
        session.commit()
    except Exception as e:
        session.rollback()
        raise e
    finally:
        session.close()

def get_engine():
    """Get the current SQLAlchemy engine instance"""
    return db.engine

def health_check():
    """Verify database connectivity"""
    try:
        with db.engine.connect() as conn:
            conn.execute("SELECT 1")
        return True
    except Exception as e:
        print(f"Database health check failed: {str(e)}")
        return False

# Utility functions for common operations
def add_to_db(instance):
    """Safely add an instance to the database"""
    with session_scope() as session:
        session.add(instance)

def delete_from_db(instance):
    """Safely delete an instance from the database"""
    with session_scope() as session:
        session.delete(instance)

def query_one(model, **filters):
    """Query a single record with filters"""
    with session_scope() as session:
        return session.query(model).filter_by(**filters).first()

def query_all(model, **filters):
    """Query all records matching filters"""
    with session_scope() as session:
        return session.query(model).filter_by(**filters).all()