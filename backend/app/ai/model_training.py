import pandas as pd
import numpy as np
import joblib
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import classification_report, roc_auc_score
from imblearn.over_sampling import SMOTE
from .data_processing import DataProcessor
from datetime import datetime
from sklearn.metrics import accuracy_score



class ModelTrainer:
    def __init__(self):
        self.models_dir = Path("ml_models/trained_models")
        self.models_dir.mkdir(parents=True, exist_ok=True)
        self.processor = DataProcessor()
        self.best_params = {
            'n_estimators': 150,
            'max_depth': 8,
            'class_weight': 'balanced'
        }

    def train_model(self, data_path: str = None, save_model: bool = True):
        """Full training pipeline"""
        try:
            # Load data
            if data_path is None:
                df = self.processor.generate_synthetic_data()
            else:
                df = pd.read_csv(data_path)
            
            # Preprocess
            df = self.processor.preprocess_data(df)
            
            # Split data
            X = df.drop('dropout_risk', axis=1)
            y = df['dropout_risk']
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=0.2, random_state=42, stratify=y
            )
            
            # Handle class imbalance
            smote = SMOTE(random_state=42)
            X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
            
            # Train model
            model = RandomForestClassifier(
                **self.best_params,
                random_state=42,
                n_jobs=-1
            )
            model.fit(X_train_res, y_train_res)
            
            # Evaluate
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test)[:, 1]
            
            print("\nModel Evaluation:")
            print(classification_report(y_test, y_pred))
            print(f"AUC-ROC: {roc_auc_score(y_test, y_proba):.3f}")
            
            # Save model
            if save_model:
                version = datetime.now().strftime("%Y%m%d_%H%M")
                model_path = self.models_dir / f"risk_model_v{version}.pkl"
                joblib.dump(model, model_path)
                print(f"Model saved to {model_path}")
                return model_path
            
            return model
        except Exception as e:
            print(f"Training failed: {str(e)}")
            raise

    def hyperparameter_tuning(self, X, y):
        """Optimize model parameters"""
        param_grid = {
            'n_estimators': [100, 150, 200],
            'max_depth': [5, 8, 10],
            'class_weight': ['balanced', None]
        }
        
        cv = GridSearchCV(
            RandomForestClassifier(random_state=42),
            param_grid,
            cv=5,
            scoring='roc_auc',
            n_jobs=-1
        )
        cv.fit(X, y)
        
        print("Best parameters:", cv.best_params_)
        print("Best AUC-ROC:", cv.best_score_)
        self.best_params = cv.best_params_
        return cv.best_estimator_

    def validate_model(self, model_path: str, test_data_path: str):
        """Evaluate model on new data"""
        try:
            model = joblib.load(model_path)
            test_data = pd.read_csv(test_data_path)
            test_data = self.processor.preprocess_data(test_data)
            
            X_test = test_data.drop('dropout_risk', axis=1)
            y_test = test_data['dropout_risk']
            
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test)[:, 1]
            
            print("\nValidation Results:")
            print(classification_report(y_test, y_pred))
            print(f"AUC-ROC: {roc_auc_score(y_test, y_proba):.3f}")
            
            return {
                'accuracy': accuracy_score(y_test, y_pred),
                'roc_auc': roc_auc_score(y_test, y_proba),
                'report': classification_report(y_test, y_pred, output_dict=True)
            }
        except Exception as e:
            print(f"Validation failed: {str(e)}")
            raise