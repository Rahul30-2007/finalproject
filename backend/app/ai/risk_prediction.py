
import pandas as pd
import numpy as np
import joblib
import os
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from datetime import datetime
from app.models import StudentData
from app.models import Intervention
from sqlalchemy.orm import Session
from ..database import SessionLocal

class RiskPredictor:
    def __init__(self):
        self.model = None
        self.model_path = Path("ml_models/trained_models/risk_model_v1.pkl")
        self.features = [
            'attendance_rate',
            'average_grade',
            'late_submissions',
            'family_income_low',
            'family_income_medium',
            'previous_interventions'
        ]
        self.load_model()

    def load_model(self):
        """Load trained model or create a default one"""
        try:
            if self.model_path.exists():
                self.model = joblib.load(self.model_path)
                print(f"Model loaded from {self.model_path}")
            else:
                self.train_default_model()
        except Exception as e:
            print(f"Error loading model: {str(e)}")
            self.train_default_model()

    def train_default_model(self):
        """Create a model with synthetic data if no trained model exists"""
        print("Training default model...")
        np.random.seed(42)
        n_samples = 2000
        
        # Generate realistic synthetic data
        data = {
            'attendance_rate': np.clip(np.random.normal(75, 15, n_samples), 40, 100),
            'average_grade': np.clip(np.random.normal(60, 12, n_samples), 40, 100),
            'late_submissions': np.random.poisson(3, n_samples),
            'family_income': np.random.choice(['low', 'medium', 'high'], n_samples, p=[0.3, 0.5, 0.2]),
            'previous_interventions': np.random.binomial(5, 0.2, n_samples),
            'dropout_risk': np.random.choice([0, 1], n_samples, p=[0.85, 0.15])
        }
        
        df = pd.DataFrame(data)
        df = pd.get_dummies(df, columns=['family_income'])
        
        # Ensure all expected features are present
        for f in self.features:
            if f not in df.columns:
                df[f] = 0
        
        X = df[self.features]
        y = df['dropout_risk']
        
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)
        
        self.model = RandomForestClassifier(
            n_estimators=150,
            max_depth=8,
            class_weight='balanced',
            random_state=42
        )
        self.model.fit(X_train, y_train)
        
        # Save the model
        self.model_path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self.model, self.model_path)
        print(f"Default model saved to {self.model_path}")

    def predict_risk(self, student_data: StudentData):
        """Generate risk prediction for a student"""
        try:
            # Get intervention history from DB
            db = SessionLocal()
            intervention_count = db.query(Intervention).filter(
                Intervention.student_id == student_data.student_id
            ).count()
            db.close()

            # Prepare input features
            input_data = {
                'attendance_rate': student_data.attendance,
                'average_grade': student_data.average_grade,
                'late_submissions': student_data.late_submissions,
                'family_income_low': 1 if student_data.family_income == 'low' else 0,
                'family_income_medium': 1 if student_data.family_income == 'medium' else 0,
                'previous_interventions': intervention_count
            }
            
            # Convert to DataFrame with all expected features
            X = pd.DataFrame([input_data])
            for f in self.features:
                if f not in X.columns:
                    X[f] = 0
            
            # Get prediction and explanation
            probability = self.model.predict_proba(X[self.features])[0][1]
            risk_score = int(probability * 100)
            
            return {
                "risk_score": risk_score,
                "risk_factors": self._identify_risk_factors(input_data),
                "recommendations": self._generate_recommendations(risk_score, input_data),
                "model_version": self.model_path.stem
            }
        except Exception as e:
            print(f"Prediction error: {str(e)}")
            return {
                "risk_score": -1,
                "error": str(e)
            }

    def _identify_risk_factors(self, input_data):
        """Explain which factors contribute most to risk"""
        factors = []
        thresholds = {
            'attendance_rate': (75, "Low attendance ({value}%)"),
            'average_grade': (50, "Poor grades ({value}%)"),
            'late_submissions': (5, "Frequent late submissions ({value})"),
            'previous_interventions': (3, "Multiple past interventions ({value})"),
            'family_income_low': (0.5, "Economic disadvantages")
        }
        
        for feature, (threshold, message) in thresholds.items():
            value = input_data.get(feature, 0)
            if value > threshold:
                factors.append(message.format(value=value))
        
        return factors if factors else ["No significant risk factors detected"]

    def _generate_recommendations(self, risk_score, input_data):
        """Generate personalized recommendations"""
        recommendations = []
        
        if risk_score > 75:
            recommendations.append("Immediate counseling session required")
            recommendations.append("Parent/guardian notification")
        elif risk_score > 50:
            recommendations.append("Schedule counseling session")
        
        if input_data.get('attendance_rate', 100) < 75:
            recommendations.append("Attendance improvement plan")
        
        if input_data.get('average_grade', 100) < 50:
            recommendations.append("Academic support/tutoring")
            
        if input_data.get('previous_interventions', 0) > 2:
            recommendations.append("Review past intervention effectiveness")
            
        return recommendations if recommendations else ["Continue regular monitoring"]

    def retrain_model(self, new_data_path):
        """Retrain model with new data"""
        try:
            new_data = pd.read_csv(new_data_path)
            print(f"Retraining with {len(new_data)} new samples...")
            
            # Preprocessing
            new_data = pd.get_dummies(new_data)
            for f in self.features:
                if f not in new_data.columns:
                    new_data[f] = 0
            
            X = new_data[self.features]
            y = new_data['dropout_risk']
            
            # Retrain
            self.model.fit(X, y)
            
            # Save new version
            timestamp = datetime.now().strftime("%Y%m%d_%H%M")
            new_model_path = self.model_path.parent / f"risk_model_v{timestamp}.pkl"
            joblib.dump(self.model, new_model_path)
            
            print(f"New model saved to {new_model_path}")
            return True
        except Exception as e:
            print(f"Retraining failed: {str(e)}")
            return False