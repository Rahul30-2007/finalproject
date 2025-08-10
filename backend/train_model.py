import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import (
    train_test_split, cross_val_score, GridSearchCV, 
    StratifiedKFold, learning_curve, validation_curve
)
from sklearn.preprocessing import (
    StandardScaler, LabelEncoder, RobustScaler, 
    MinMaxScaler, PowerTransformer
)
from sklearn.ensemble import (
    RandomForestClassifier, GradientBoostingClassifier,
    ExtraTreesClassifier, VotingClassifier, BaggingClassifier
)
from sklearn.linear_model import LogisticRegression, RidgeClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import (
    classification_report, confusion_matrix, accuracy_score,
    precision_recall_fscore_support, roc_auc_score, roc_curve,
    precision_recall_curve, f1_score, log_loss
)
from sklearn.feature_selection import (
    SelectKBest, f_classif, RFE, SelectFromModel
)
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans
from sklearn.impute import SimpleImputer, KNNImputer
from imblearn.over_sampling import SMOTE
from imblearn.under_sampling import RandomUnderSampler
from imblearn.combine import SMOTETomek
import joblib
import warnings
import time
from datetime import datetime
warnings.filterwarnings('ignore')

class AdvancedStudentDropoutPredictor:
    """
    Advanced Machine Learning Pipeline for Student Dropout Prediction
    """
    
    def __init__(self, random_state=42):
        self.random_state = random_state
        self.models = {}
        self.scalers = {}
        self.feature_selectors = {}
        self.label_encoder = None
        self.feature_names = None
        self.results = {}
        self.best_model = None
        self.feature_importance_df = None
        
    def load_and_explore_data(self, filepath):
        """Comprehensive data loading and exploration"""
        print("="*80)
        print("ADVANCED STUDENT DROPOUT PREDICTION SYSTEM")
        print("="*80)
        
        # Load data
        self.data = pd.read_csv(filepath)
        print(f"✅ Dataset loaded successfully!")
        print(f"📊 Dataset shape: {self.data.shape}")
        
        # Basic statistics
        print("\n📈 DATASET OVERVIEW:")
        print("-" * 50)
        print(f"Total samples: {len(self.data):,}")
        print(f"Total features: {len(self.data.columns) - 1}")
        print(f"Target variable: 'target'")
        
        # Target distribution
        print("\n🎯 TARGET DISTRIBUTION:")
        print("-" * 30)
        target_counts = self.data['target'].value_counts()
        for class_name, count in target_counts.items():
            percentage = (count / len(self.data)) * 100
            print(f"{class_name}: {count:,} ({percentage:.1f}%)")
        
        # Missing values analysis
        print("\n🔍 MISSING VALUES ANALYSIS:")
        print("-" * 35)
        missing_values = self.data.isnull().sum()
        total_missing = missing_values.sum()
        if total_missing > 0:
            print(f"Total missing values: {total_missing:,}")
            missing_cols = missing_values[missing_values > 0]
            for col, count in missing_cols.items():
                percentage = (count / len(self.data)) * 100
                print(f"  {col}: {count} ({percentage:.1f}%)")
        else:
            print("✅ No missing values found!")
        
        # Data types
        print("\n📋 DATA TYPES:")
        print("-" * 20)
        dtype_counts = self.data.dtypes.value_counts()
        for dtype, count in dtype_counts.items():
            print(f"{dtype}: {count} columns")
        
        return self.data
    
    def advanced_eda(self):
        """Advanced Exploratory Data Analysis"""
        print("\n" + "="*60)
        print("ADVANCED EXPLORATORY DATA ANALYSIS")
        print("="*60)
        
        # Separate features and target
        X = self.data.drop('target', axis=1)
        y = self.data['target']
        
        # Statistical summary
        print("\n📊 STATISTICAL SUMMARY:")
        print("-" * 30)
        print(X.describe())
        
        # Correlation analysis
        print("\n🔗 CORRELATION ANALYSIS:")
        print("-" * 30)
        correlation_matrix = X.corr()
        
        # Find highly correlated features
        high_corr_pairs = []
        for i in range(len(correlation_matrix.columns)):
            for j in range(i+1, len(correlation_matrix.columns)):
                corr_val = abs(correlation_matrix.iloc[i, j])
                if corr_val > 0.8:
                    high_corr_pairs.append((
                        correlation_matrix.columns[i],
                        correlation_matrix.columns[j],
                        corr_val
                    ))
        
        if high_corr_pairs:
            print(f"Found {len(high_corr_pairs)} highly correlated feature pairs (>0.8):")
            for feat1, feat2, corr in high_corr_pairs[:10]:
                print(f"  {feat1} ↔ {feat2}: {corr:.3f}")
        else:
            print("✅ No highly correlated feature pairs found")
        
        # Feature statistics per class
        print("\n📈 FEATURE STATISTICS BY TARGET CLASS:")
        print("-" * 45)
        numeric_features = X.select_dtypes(include=[np.number]).columns[:10]
        for feature in numeric_features:
            print(f"\n{feature}:")
            class_stats = self.data.groupby('target')[feature].agg(['mean', 'std'])
            print(class_stats)
    
    def advanced_preprocessing(self):
        """Advanced data preprocessing with multiple strategies"""
        print("\n" + "="*60)
        print("ADVANCED DATA PREPROCESSING")
        print("="*60)
        
        # Separate features and target
        X = self.data.drop('target', axis=1)
        y = self.data['target']
        
        # Store feature names
        self.feature_names = X.columns.tolist()
        
        # Encode target variable
        self.label_encoder = LabelEncoder()
        y_encoded = self.label_encoder.fit_transform(y)
        
        print(f"✅ Target classes encoded: {dict(zip(self.label_encoder.classes_, range(len(self.label_encoder.classes_))))}")
        
        # Handle missing values with multiple strategies
        print("\n🔧 HANDLING MISSING VALUES:")
        print("-" * 35)
        
        # Strategy 1: Simple Imputation
        simple_imputer = SimpleImputer(strategy='median')
        X_simple = pd.DataFrame(simple_imputer.fit_transform(X), columns=X.columns)
        
        # Strategy 2: KNN Imputation
        knn_imputer = KNNImputer(n_neighbors=5)
        X_knn = pd.DataFrame(knn_imputer.fit_transform(X), columns=X.columns)
        
        print("✅ Applied multiple imputation strategies")
        
        # Feature Engineering
        print("\n⚙️  ADVANCED FEATURE ENGINEERING:")
        print("-" * 40)
        
        X_engineered = X_simple.copy()
        
        # Academic performance features
        if 'Curricular units 1st sem (approved)' in X.columns:
            X_engineered['1st_sem_success_rate'] = (
                X_engineered['Curricular units 1st sem (approved)'] / 
                (X_engineered['Curricular units 1st sem (enrolled)'] + 1)
            )
            X_engineered['2nd_sem_success_rate'] = (
                X_engineered['Curricular units 2nd sem (approved)'] / 
                (X_engineered['Curricular units 2nd sem (enrolled)'] + 1)
            )
            X_engineered['overall_success_rate'] = (
                (X_engineered['1st_sem_success_rate'] + X_engineered['2nd_sem_success_rate']) / 2
            )
        
        # Socioeconomic features
        if "Mother's qualification" in X.columns and "Father's qualification" in X.columns:
            X_engineered['parent_education_avg'] = (
                X_engineered["Mother's qualification"] + X_engineered["Father's qualification"]
            ) / 2
            X_engineered['parent_education_max'] = np.maximum(
                X_engineered["Mother's qualification"], X_engineered["Father's qualification"]
            )
        
        # Age-related features
        if 'Age at enrollment' in X.columns:
            X_engineered['age_category'] = pd.cut(
                X_engineered['Age at enrollment'], 
                bins=[0, 20, 25, 30, 100], 
                labels=['Very Young', 'Young', 'Adult', 'Mature']
            ).cat.codes
        
        # Financial features
        if 'Tuition fees up to date' in X.columns and 'Scholarship holder' in X.columns:
            X_engineered['financial_support'] = (
                X_engineered['Tuition fees up to date'] + X_engineered['Scholarship holder']
            )
        
        print(f"✅ Created {len(X_engineered.columns) - len(X.columns)} new features")
        print(f"📊 Total features after engineering: {len(X_engineered.columns)}")
        
        # Multiple scaling strategies
        print("\n📏 FEATURE SCALING STRATEGIES:")
        print("-" * 35)
        
        scalers = {
            'standard': StandardScaler(),
            'robust': RobustScaler(),
            'minmax': MinMaxScaler(),
            'power': PowerTransformer(method='yeo-johnson')
        }
        
        X_scaled_versions = {}
        for name, scaler in scalers.items():
            X_scaled_versions[name] = scaler.fit_transform(X_engineered)
            self.scalers[name] = scaler
            print(f"✅ Applied {name} scaling")
        
        return X_engineered, X_scaled_versions, y_encoded
    
    def feature_selection_analysis(self, X, y):
        """Advanced feature selection with multiple methods"""
        print("\n" + "="*60)
        print("ADVANCED FEATURE SELECTION")
        print("="*60)
        
        # Method 1: Statistical Feature Selection
        print("\n📊 STATISTICAL FEATURE SELECTION:")
        print("-" * 40)
        selector_stats = SelectKBest(score_func=f_classif, k=20)
        X_stats = selector_stats.fit_transform(X, y)
        selected_features_stats = [self.feature_names[i] for i in selector_stats.get_support(indices=True)]
        print(f"✅ Selected {len(selected_features_stats)} features using statistical methods")
        
        # Method 2: Recursive Feature Elimination
        print("\n🔄 RECURSIVE FEATURE ELIMINATION:")
        print("-" * 40)
        rf_estimator = RandomForestClassifier(n_estimators=50, random_state=self.random_state)
        selector_rfe = RFE(estimator=rf_estimator, n_features_to_select=20)
        X_rfe = selector_rfe.fit_transform(X, y)
        selected_features_rfe = [self.feature_names[i] for i in selector_rfe.get_support(indices=True)]
        print(f"✅ Selected {len(selected_features_rfe)} features using RFE")
        
        # Method 3: Model-based Feature Selection
        print("\n🤖 MODEL-BASED FEATURE SELECTION:")
        print("-" * 40)
        selector_model = SelectFromModel(
            RandomForestClassifier(n_estimators=100, random_state=self.random_state),
            threshold='median'
        )
        X_model = selector_model.fit_transform(X, y)
        selected_features_model = [self.feature_names[i] for i in selector_model.get_support(indices=True)]
        print(f"✅ Selected {len(selected_features_model)} features using model-based selection")
        
        # Store feature selectors
        self.feature_selectors = {
            'statistical': selector_stats,
            'rfe': selector_rfe,
            'model_based': selector_model
        }
        
        # Common features across methods
        common_features = set(selected_features_stats) & set(selected_features_rfe) & set(selected_features_model)
        print(f"\n🎯 CONSENSUS FEATURES ({len(common_features)} features selected by all methods):")
        for feature in sorted(common_features):
            print(f"  • {feature}")
        
        return {
            'statistical': X_stats,
            'rfe': X_rfe,
            'model_based': X_model,
            'feature_names': {
                'statistical': selected_features_stats,
                'rfe': selected_features_rfe,
                'model_based': selected_features_model,
                'common': list(common_features)
            }
        }
    
    def handle_class_imbalance(self, X, y):
        """Advanced class imbalance handling"""
        print("\n" + "="*60)
        print("CLASS IMBALANCE HANDLING")
        print("="*60)
        
        # Check class distribution
        unique_classes, class_counts = np.unique(y, return_counts=True)
        print("\n📊 ORIGINAL CLASS DISTRIBUTION:")
        for cls, count in zip(unique_classes, class_counts):
            class_name = self.label_encoder.inverse_transform([cls])[0]
            percentage = (count / len(y)) * 100
            print(f"  {class_name}: {count:,} ({percentage:.1f}%)")
        
        # Check if balancing is needed
        imbalance_ratio = max(class_counts) / min(class_counts)
        print(f"\n⚖️  Imbalance ratio: {imbalance_ratio:.2f}")
        
        balanced_datasets = {'original': (X, y)}
        
        if imbalance_ratio > 2:
            print("🔧 Applying class balancing techniques...")
            
            # SMOTE oversampling
            smote = SMOTE(random_state=self.random_state)
            X_smote, y_smote = smote.fit_resample(X, y)
            balanced_datasets['smote'] = (X_smote, y_smote)
            print(f"✅ SMOTE: {X_smote.shape[0]:,} samples")
            
            # Random undersampling
            undersampler = RandomUnderSampler(random_state=self.random_state)
            X_under, y_under = undersampler.fit_resample(X, y)
            balanced_datasets['undersample'] = (X_under, y_under)
            print(f"✅ Undersampling: {X_under.shape[0]:,} samples")
            
            # Combined SMOTE + Tomek
            smote_tomek = SMOTETomek(random_state=self.random_state)
            X_combined, y_combined = smote_tomek.fit_resample(X, y)
            balanced_datasets['smote_tomek'] = (X_combined, y_combined)
            print(f"✅ SMOTE + Tomek: {X_combined.shape[0]:,} samples")
        else:
            print("✅ Classes are reasonably balanced, no rebalancing needed")
        
        return balanced_datasets
    
    def train_comprehensive_models(self, X_train, X_test, y_train, y_test):
        """Train a comprehensive suite of machine learning models"""
        print("\n" + "="*60)
        print("COMPREHENSIVE MODEL TRAINING")
        print("="*60)
        
        # Define comprehensive model suite
        models = {
            'Random Forest': RandomForestClassifier(
                n_estimators=200, max_depth=15, min_samples_split=5,
                min_samples_leaf=2, random_state=self.random_state, n_jobs=-1
            ),
            'Gradient Boosting': GradientBoostingClassifier(
                n_estimators=150, learning_rate=0.1, max_depth=6,
                random_state=self.random_state
            ),
            'Extra Trees': ExtraTreesClassifier(
                n_estimators=200, max_depth=15, min_samples_split=5,
                random_state=self.random_state, n_jobs=-1
            ),
            'Logistic Regression': LogisticRegression(
                max_iter=2000, random_state=self.random_state, n_jobs=-1
            ),
            'Ridge Classifier': RidgeClassifier(
                alpha=1.0, random_state=self.random_state
            ),
            'SVM (RBF)': SVC(
                kernel='rbf', probability=True, random_state=self.random_state
            ),
            'SVM (Linear)': SVC(
                kernel='linear', probability=True, random_state=self.random_state
            ),
            'K-Nearest Neighbors': KNeighborsClassifier(
                n_neighbors=7, weights='distance'
            ),
            'Naive Bayes': GaussianNB(),
            'Decision Tree': DecisionTreeClassifier(
                max_depth=10, min_samples_split=10, random_state=self.random_state
            ),
            'Neural Network': MLPClassifier(
                hidden_layer_sizes=(100, 50), max_iter=1000,
                random_state=self.random_state
            ),
            'Bagging Classifier': BaggingClassifier(
                n_estimators=100, random_state=self.random_state, n_jobs=-1
            )
        }
        
        print(f"🚀 Training {len(models)} different algorithms...")
        
        results = {}
        training_times = {}
        
        for name, model in models.items():
            print(f"\n📊 Training {name}...")
            start_time = time.time()
            
            # Train model
            model.fit(X_train, y_train)
            
            # Make predictions
            y_pred = model.predict(X_test)
            y_pred_proba = model.predict_proba(X_test) if hasattr(model, 'predict_proba') else None
            
            # Calculate metrics
            accuracy = accuracy_score(y_test, y_pred)
            precision, recall, f1, _ = precision_recall_fscore_support(y_test, y_pred, average='weighted')
            
            # Cross-validation
            cv_scores = cross_val_score(model, X_train, y_train, cv=5, scoring='accuracy')
            
            training_time = time.time() - start_time
            training_times[name] = training_time
            
            results[name] = {
                'model': model,
                'accuracy': accuracy,
                'precision': precision,
                'recall': recall,
                'f1_score': f1,
                'cv_mean': cv_scores.mean(),
                'cv_std': cv_scores.std(),
                'predictions': y_pred,
                'probabilities': y_pred_proba,
                'training_time': training_time
            }
            
            print(f"  ✅ Accuracy: {accuracy:.4f}")
            print(f"  ⏱️  Training time: {training_time:.2f}s")
        
        self.results = results
        return results
    
    def advanced_model_evaluation(self, X_test, y_test):
        """Comprehensive model evaluation and comparison"""
        print("\n" + "="*80)
        print("ADVANCED MODEL EVALUATION & COMPARISON")
        print("="*80)
        
        # Create comparison DataFrame
        comparison_data = []
        for name, result in self.results.items():
            comparison_data.append({
                'Model': name,
                'Accuracy': result['accuracy'],
                'Precision': result['precision'],
                'Recall': result['recall'],
                'F1-Score': result['f1_score'],
                'CV Mean': result['cv_mean'],
                'CV Std': result['cv_std'],
                'Training Time (s)': result['training_time']
            })
        
        comparison_df = pd.DataFrame(comparison_data)
        comparison_df = comparison_df.sort_values('Accuracy', ascending=False)
        
        print("\n📊 MODEL PERFORMANCE COMPARISON:")
        print("-" * 50)
        print(comparison_df.to_string(index=False, float_format='%.4f'))
        
        # Find best model
        best_model_name = comparison_df.iloc[0]['Model']
        self.best_model = self.results[best_model_name]['model']
        
        print(f"\n🏆 BEST MODEL: {best_model_name}")
        print(f"   Accuracy: {comparison_df.iloc[0]['Accuracy']:.4f}")
        print(f"   F1-Score: {comparison_df.iloc[0]['F1-Score']:.4f}")
        
        # Detailed evaluation for best model
        print(f"\n📈 DETAILED EVALUATION FOR {best_model_name}:")
        print("-" * 50)
        
        best_predictions = self.results[best_model_name]['predictions']
        
        # Classification report
        print("\nClassification Report:")
        print(classification_report(
            y_test, best_predictions, 
            target_names=self.label_encoder.classes_
        ))
        
        # Confusion Matrix
        cm = confusion_matrix(y_test, best_predictions)
        print(f"\nConfusion Matrix:")
        print(cm)
        
        # Feature importance (if available)
        if hasattr(self.best_model, 'feature_importances_'):
            print(f"\n🎯 TOP 15 MOST IMPORTANT FEATURES:")
            print("-" * 40)
            
            feature_importance = pd.DataFrame({
                'feature': self.feature_names,
                'importance': self.best_model.feature_importances_
            }).sort_values('importance', ascending=False)
            
            self.feature_importance_df = feature_importance
            print(feature_importance.head(15).to_string(index=False))
        
        return comparison_df
    
    def hyperparameter_optimization(self, X_train, y_train):
        """Advanced hyperparameter optimization"""
        print("\n" + "="*60)
        print("HYPERPARAMETER OPTIMIZATION")
        print("="*60)
        
        # Get best model type
        best_model_name = max(self.results.keys(), key=lambda k: self.results[k]['accuracy'])
        print(f"🎯 Optimizing hyperparameters for: {best_model_name}")
        
        if 'Random Forest' in best_model_name or 'Forest' in best_model_name:
            param_grid = {
                'n_estimators': [100, 200, 300],
                'max_depth': [10, 15, 20, None],
                'min_samples_split': [2, 5, 10],
                'min_samples_leaf': [1, 2, 4],
                'max_features': ['sqrt', 'log2', None]
            }
            base_model = RandomForestClassifier(random_state=self.random_state)
            
        elif 'Gradient' in best_model_name:
            param_grid = {
                'n_estimators': [100, 150, 200],
                'learning_rate': [0.05, 0.1, 0.15],
                'max_depth': [3, 5, 7],
                'subsample': [0.8, 0.9, 1.0]
            }
            base_model = GradientBoostingClassifier(random_state=self.random_state)
            
        else:
            print("ℹ️  Using Random Forest for optimization")
            param_grid = {
                'n_estimators': [100, 200, 300],
                'max_depth': [10, 15, 20],
                'min_samples_split': [2, 5, 10]
            }
            base_model = RandomForestClassifier(random_state=self.random_state)
        
        print(f"🔍 Testing {np.prod([len(v) for v in param_grid.values()])} parameter combinations...")
        
        # Grid search with cross-validation
        grid_search = GridSearchCV(
            base_model,
            param_grid,
            cv=5,
            scoring='accuracy',
            n_jobs=-1,
            verbose=1
        )
        
        start_time = time.time()
        grid_search.fit(X_train, y_train)
        optimization_time = time.time() - start_time
        
        print(f"✅ Optimization completed in {optimization_time:.2f} seconds")
        print(f"🏆 Best parameters: {grid_search.best_params_}")
        print(f"📊 Best cross-validation score: {grid_search.best_score_:.4f}")
        
        self.best_model = grid_search.best_estimator_
        return grid_search.best_estimator_, grid_search.best_params_
    
    def create_ensemble_model(self, X_train, y_train):
        """Create advanced ensemble models"""
        print("\n" + "="*60)
        print("ADVANCED ENSEMBLE MODELING")
        print("="*60)
        
        # Select top 5 models for ensemble
        top_models = sorted(self.results.items(), key=lambda x: x[1]['accuracy'], reverse=True)[:5]
        
        print("🔗 Creating ensemble from top 5 models:")
        ensemble_models = []
        for name, result in top_models:
            ensemble_models.append((name, result['model']))
            print(f"  • {name}: {result['accuracy']:.4f}")
        
        # Voting Classifier (Hard Voting)
        voting_hard = VotingClassifier(
            estimators=ensemble_models,
            voting='hard'
        )
        voting_hard.fit(X_train, y_train)
        
        # Voting Classifier (Soft Voting)
        # Filter models that support predict_proba
        soft_models = [(name, model) for name, model in ensemble_models 
                      if hasattr(model, 'predict_proba')]
        
        if len(soft_models) >= 2:
            voting_soft = VotingClassifier(
                estimators=soft_models,
                voting='soft'
            )
            voting_soft.fit(X_train, y_train)
        else:
            voting_soft = None
        
        print(f"✅ Created ensemble models:")
        print(f"  • Hard Voting: {len(ensemble_models)} models")
        if voting_soft:
            print(f"  • Soft Voting: {len(soft_models)} models")
        
        return voting_hard, voting_soft
    
    def save_model_artifacts(self, filepath_prefix="student_dropout_model"):
        """Save all model artifacts"""
        print("\n" + "="*60)
        print("SAVING MODEL ARTIFACTS")
        print("="*60)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        base_path = f"{filepath_prefix}_{timestamp}"
        
        # Save best model
        joblib.dump(self.best_model, f"{base_path}_best_model.pkl")
        print(f"✅ Best model saved: {base_path}_best_model.pkl")
        
        # Save scalers
        for name, scaler in self.scalers.items():
            joblib.dump(scaler, f"{base_path}_scaler_{name}.pkl")
        print(f"✅ Scalers saved: {len(self.scalers)} files")
        
        # Save label encoder
        joblib.dump(self.label_encoder, f"{base_path}_label_encoder.pkl")
        print(f"✅ Label encoder saved")
        
        # Save feature selectors
        for name, selector in self.feature_selectors.items():
            joblib.dump(selector, f"{base_path}_feature_selector_{name}.pkl")
        print(f"✅ Feature selectors saved: {len(self.feature_selectors)} files")
        
        # Save feature importance
        if self.feature_importance_df is not None:
            self.feature_importance_df.to_csv(f"{base_path}_feature_importance.csv", index=False)
            print(f"✅ Feature importance saved")
        
        # Save model comparison results
        if self.results:
            results_summary = []
            for name, result in self.results.items():
                results_summary.append({
                    'model': name,
                    'accuracy': result['accuracy'],
                    'f1_score': result['f1_score'],
                    'cv_mean': result['cv_mean'],
                    'training_time': result['training_time']
                })
            
            results_df = pd.DataFrame(results_summary)
            results_df.to_csv(f"{base_path}_model_comparison.csv", index=False)
            print(f"✅ Model comparison results saved")
        
        print(f"\n📁 All artifacts saved with prefix: {base_path}")
        return base_path
    
    def generate_prediction_function(self):
        """Generate a standalone prediction function"""
        print("\n" + "="*60)
        print("GENERATING PREDICTION FUNCTION")
        print("="*60)
        
        prediction_code = '''
def predict_student_outcome(student_data, model_path_prefix):
    """
    Predict student outcome using trained model
    
    Args:
        student_data: Dictionary or array-like with student features
        model_path_prefix: Path prefix for saved model artifacts
    
    Returns:
        prediction: Predicted class
        probability: Prediction probabilities
        confidence: Confidence score
    """
    import joblib
    import numpy as np
    import pandas as pd
    
    # Load model artifacts
    model = joblib.load(f"{model_path_prefix}_best_model.pkl")
    scaler = joblib.load(f"{model_path_prefix}_scaler_standard.pkl")
    label_encoder = joblib.load(f"{model_path_prefix}_label_encoder.pkl")
    
    # Prepare input data
    if isinstance(student_data, dict):
        student_data = pd.DataFrame([student_data])
    elif isinstance(student_data, (list, np.ndarray)):
        student_data = np.array(student_data).reshape(1, -1)
    
    # Scale features
    student_data_scaled = scaler.transform(student_data)
    
    # Make prediction
    prediction_encoded = model.predict(student_data_scaled)[0]
    probabilities = model.predict_proba(student_data_scaled)[0]
    
    # Decode prediction
    prediction = label_encoder.inverse_transform([prediction_encoded])[0]
    confidence = max(probabilities)
    
    # Create probability dictionary
    prob_dict = {}
    for i, class_name in enumerate(label_encoder.classes_):
        prob_dict[class_name] = probabilities[i]
    
    return {
        'prediction': prediction,
        'confidence': confidence,
        'probabilities': prob_dict
    }

# Example usage:
# result = predict_student_outcome(student_features, "student_dropout_model_20240810_1130")
# print(f"Prediction: {result['prediction']}")
# print(f"Confidence: {result['confidence']:.3f}")
# print(f"Probabilities: {result['probabilities']}")
        '''
        
        with open("prediction_function.py", "w") as f:
            f.write(prediction_code)
        
        print("✅ Prediction function saved to 'prediction_function.py'")
        return prediction_code
    
    def run_complete_pipeline(self, filepath):
        """Run the complete advanced machine learning pipeline"""
        print("\n" + "🚀" * 20)
        print("STARTING COMPLETE ADVANCED ML PIPELINE")
        print("🚀" * 20)
        
        start_time = time.time()
        
        # Step 1: Load and explore data
        self.load_and_explore_data(filepath)
        
        # Step 2: Advanced EDA
        self.advanced_eda()
        
        # Step 3: Advanced preprocessing
        X_engineered, X_scaled_versions, y_encoded = self.advanced_preprocessing()
        
        # Step 4: Feature selection
        feature_selection_results = self.feature_selection_analysis(
            X_scaled_versions['standard'], y_encoded
        )
        
        # Step 5: Handle class imbalance
        balanced_datasets = self.handle_class_imbalance(
            X_scaled_versions['standard'], y_encoded
        )
        
        # Step 6: Train/test split
        X_final, y_final = balanced_datasets['original']  # Use original for now
        X_train, X_test, y_train, y_test = train_test_split(
            X_final, y_final, test_size=0.2, random_state=self.random_state,
            stratify=y_final
        )
        
        print(f"\n📊 FINAL DATASET SPLIT:")
        print(f"  Training samples: {X_train.shape[0]:,}")
        print(f"  Testing samples: {X_test.shape[0]:,}")
        print(f"  Features: {X_train.shape[1]:,}")
        
        # Step 7: Train comprehensive models
        self.train_comprehensive_models(X_train, X_test, y_train, y_test)
        
        # Step 8: Advanced evaluation
        comparison_df = self.advanced_model_evaluation(X_test, y_test)
        
        # Step 9: Hyperparameter optimization
        optimized_model, best_params = self.hyperparameter_optimization(X_train, y_train)
        
        # Step 10: Create ensemble models
        voting_hard, voting_soft = self.create_ensemble_model(X_train, y_train)
        
        # Step 11: Final evaluation with optimized model
        final_predictions = optimized_model.predict(X_test)
        final_accuracy = accuracy_score(y_test, final_predictions)
        
        print(f"\n🎯 FINAL OPTIMIZED MODEL PERFORMANCE:")
        print(f"  Accuracy: {final_accuracy:.4f}")
        print(f"  Improvement: {final_accuracy - comparison_df.iloc[0]['Accuracy']:.4f}")
        
        # Step 12: Save model artifacts
        model_path = self.save_model_artifacts()
        
        # Step 13: Generate prediction function
        self.generate_prediction_function()
        
        total_time = time.time() - start_time
        
        print("\n" + "🎉" * 20)
        print("PIPELINE COMPLETED SUCCESSFULLY!")
        print("🎉" * 20)
        print(f"⏱️  Total execution time: {total_time:.2f} seconds")
        print(f"🏆 Best model accuracy: {final_accuracy:.4f}")
        print(f"📁 Model artifacts saved to: {model_path}")
        print(f"🔮 Prediction function: prediction_function.py")
        
        return {
            'best_model': optimized_model,
            'accuracy': final_accuracy,
            'model_path': model_path,
            'comparison_results': comparison_df,
            'execution_time': total_time
        }

# ==========================================
# USAGE EXAMPLE
# ==========================================

if __name__ == "__main__":
    # Initialize the advanced predictor
    predictor = AdvancedStudentDropoutPredictor(random_state=42)
    
    # Run the complete pipeline
    results = predictor.run_complete_pipeline('students_dropout_academic_success.csv')
    
    print("\n" + "="*80)
    print("PIPELINE EXECUTION SUMMARY")
    print("="*80)
    print(f"✅ Pipeline completed successfully!")
    print(f"🎯 Final accuracy: {results['accuracy']:.4f}")
    print(f"⏱️  Total time: {results['execution_time']:.2f} seconds")
    print(f"📊 Models compared: {len(results['comparison_results'])}")
    print(f"💾 Artifacts saved: {results['model_path']}")
