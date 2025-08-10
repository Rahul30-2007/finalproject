import pandas as pd
import numpy as np
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, List
from sqlalchemy.orm import Session
import logging
from ..models import Student, Grade, Attendance, Intervention

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DataProcessor:
    def __init__(self):
        self.data_dir = Path("ml_models/training_data")
        self.data_dir.mkdir(parents=True, exist_ok=True)

    def export_training_data(self, db_session: Session) -> Optional[Path]:
        """Export current database to training CSV with proper error handling"""
        try:
            logger.info("Starting data export from database...")
            
            # Get all active students first to optimize queries
            students = db_session.query(Student).filter(Student.is_active == True).all()
            if not students:
                logger.warning("No active students found in database")
                return None

            data = []
            
            for student in students:
                try:
                    # Calculate average grade
                    grades = db_session.query(Grade).filter(
                        Grade.student_id == student.id
                    ).all()
                    avg_grade = np.mean([g.marks for g in grades]) if grades else 50.0
                    
                    # Calculate attendance rate
                    attendances = db_session.query(Attendance).filter(
                        Attendance.student_id == student.id
                    ).all()
                    present_count = len([a for a in attendances if a.status == "Present"])
                    attendance_rate = (present_count / len(attendances)) * 100 if attendances else 75.0
                    
                    # Count interventions
                    interventions = db_session.query(Intervention).filter(
                        Intervention.student_id == student.id
                    ).count()
                    
                    data.append({
                        "student_id": student.id,
                        "attendance_rate": round(float(attendance_rate), 2),
                        "average_grade": round(float(avg_grade), 2),
                        "late_submissions": self._count_late_submissions(db_session, student.id),
                        "family_income": self._get_family_income_level(student.id),  # Implement this method
                        "previous_interventions": interventions,
                        "dropout_risk": 0  # Default for active students
                    })
                    
                except Exception as student_error:
                    logger.error(f"Error processing student {student.id}: {str(student_error)}")
                    continue

            if not data:
                logger.error("No valid student data processed")
                return None

            # Convert to DataFrame
            df = pd.DataFrame(data)
            
            # Save to CSV with timestamp
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filepath = self.data_dir / f"training_data_{timestamp}.csv"
            df.to_csv(filepath, index=False)
            
            logger.info(f"Successfully exported data to {filepath}")
            return filepath

        except Exception as e:
            logger.error(f"Data export failed: {str(e)}", exc_info=True)
            return None

    def _count_late_submissions(self, db_session: Session, student_id: int) -> int:
        """Count late submissions (example implementation)"""
        # Implement your actual logic here
        return 0  # Placeholder

    def _get_family_income_level(self, student_id: int) -> str:
        """Get family income level (example implementation)"""
        # Implement your actual logic here
        return "medium"  # Placeholder

    def preprocess_data(self, raw_data: pd.DataFrame) -> pd.DataFrame:
        """Clean and prepare raw data for training with validation"""
        try:
            if raw_data.empty:
                raise ValueError("Empty DataFrame received")

            # Validate required columns
            required_columns = ['attendance_rate', 'average_grade', 'late_submissions']
            missing_cols = [col for col in required_columns if col not in raw_data.columns]
            if missing_cols:
                raise ValueError(f"Missing required columns: {missing_cols}")

            # Create copy to avoid SettingWithCopyWarning
            processed = raw_data.copy()

            # Fill missing values with reasonable defaults
            processed.fillna({
                'attendance_rate': 75.0,
                'average_grade': 50.0,
                'late_submissions': 0,
                'previous_interventions': 0,
                'family_income': 'unknown'
            }, inplace=True)

            # Convert categoricals to one-hot encoding
            income_mapping = {
                'low': 0,
                'medium': 1,
                'high': 2,
                'unknown': 1  # Default to medium
            }
            processed['family_income_encoded'] = processed['family_income'].map(income_mapping)

            # Feature engineering
            processed['academic_risk'] = np.where(
                processed['average_grade'] < 50, 1, 0
            )
            processed['attendance_risk'] = np.where(
                processed['attendance_rate'] < 70, 1, 0
            )

            # Ensure numeric types
            numeric_cols = ['attendance_rate', 'average_grade', 'late_submissions', 'previous_interventions']
            processed[numeric_cols] = processed[numeric_cols].apply(pd.to_numeric, errors='coerce')

            logger.info("Data preprocessing completed successfully")
            return processed

        except Exception as e:
            logger.error(f"Data preprocessing failed: {str(e)}", exc_info=True)
            raise

    def generate_synthetic_data(self, n_samples: int = 1000) -> pd.DataFrame:
        """Create realistic synthetic training data"""
        try:
            np.random.seed(42)
            
            data = {
                'attendance_rate': np.clip(np.random.normal(75, 15, n_samples), 40, 100),
                'average_grade': np.clip(np.random.normal(65, 12, n_samples), 30, 100),
                'late_submissions': np.random.poisson(2, n_samples),
                'family_income': np.random.choice(
                    ['low', 'medium', 'high'], 
                    n_samples, 
                    p=[0.25, 0.6, 0.15]
                ),
                'previous_interventions': np.random.binomial(3, 0.3, n_samples),
                'dropout_risk': np.random.choice([0, 1], n_samples, p=[0.9, 0.1])
            }
            
            df = pd.DataFrame(data)
            filepath = self.data_dir / "synthetic_training_data.csv"
            df.to_csv(filepath, index=False)
            
            logger.info(f"Generated synthetic data with {n_samples} samples at {filepath}")
            return df

        except Exception as e:
            logger.error(f"Synthetic data generation failed: {str(e)}", exc_info=True)
            raise