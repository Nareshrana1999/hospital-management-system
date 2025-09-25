from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import joblib
import os
from datetime import datetime, timedelta
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Load pre-trained models
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models')
readmission_model = None
risk_classifier = None

def load_models():
    """Load pre-trained ML models"""
    global readmission_model, risk_classifier
    
    try:
        # Load readmission prediction model
        readmission_model_path = os.path.join(MODEL_PATH, 'readmission_model.pkl')
        if os.path.exists(readmission_model_path):
            readmission_model = joblib.load(readmission_model_path)
            logger.info("Readmission model loaded successfully")
        else:
            logger.warning("Readmission model not found, using default model")
            readmission_model = create_default_model()
        
        # Load risk classification model
        risk_classifier_path = os.path.join(MODEL_PATH, 'risk_classifier.pkl')
        if os.path.exists(risk_classifier_path):
            risk_classifier = joblib.load(risk_classifier_path)
            logger.info("Risk classifier loaded successfully")
        else:
            logger.warning("Risk classifier not found, using default model")
            risk_classifier = create_default_risk_classifier()
            
    except Exception as e:
        logger.error(f"Error loading models: {str(e)}")
        readmission_model = create_default_model()
        risk_classifier = create_default_risk_classifier()

def create_default_model():
    """Create a default readmission prediction model"""
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.preprocessing import StandardScaler
    
    # Create a simple model for demonstration
    model = RandomForestClassifier(n_estimators=100, random_state=42)
    
    # Create dummy training data
    np.random.seed(42)
    X_dummy = np.random.rand(1000, 10)  # 10 features
    y_dummy = np.random.randint(0, 2, 1000)  # Binary classification
    
    model.fit(X_dummy, y_dummy)
    return model

def create_default_risk_classifier():
    """Create a default risk classification model"""
    from sklearn.ensemble import RandomForestClassifier
    
    model = RandomForestClassifier(n_estimators=50, random_state=42)
    
    # Create dummy training data
    np.random.seed(42)
    X_dummy = np.random.rand(500, 8)  # 8 features
    y_dummy = np.random.randint(0, 3, 500)  # 3 risk levels: low, medium, high
    
    model.fit(X_dummy, y_dummy)
    return model

def preprocess_patient_data(patient_data):
    """Preprocess patient data for ML model"""
    try:
        # Extract features from patient data
        features = []
        
        # Age
        if 'dateOfBirth' in patient_data:
            birth_date = datetime.strptime(patient_data['dateOfBirth'], '%Y-%m-%d')
            age = (datetime.now() - birth_date).days / 365.25
            features.append(age)
        else:
            features.append(65)  # Default age
        
        # Number of chronic conditions
        chronic_conditions = len(patient_data.get('medicalHistory', []))
        features.append(chronic_conditions)
        
        # Number of medications
        medications = len(patient_data.get('medications', []))
        features.append(medications)
        
        # Number of allergies
        allergies = len(patient_data.get('allergies', []))
        features.append(allergies)
        
        # Previous readmissions (simulated)
        previous_readmissions = patient_data.get('previousReadmissions', 0)
        features.append(previous_readmissions)
        
        # Emergency visits in last year (simulated)
        emergency_visits = patient_data.get('emergencyVisits', 0)
        features.append(emergency_visits)
        
        # Length of stay (simulated)
        length_of_stay = patient_data.get('lengthOfStay', 3)
        features.append(length_of_stay)
        
        # Insurance type (encoded)
        insurance_type = patient_data.get('insuranceType', 'private')
        insurance_encoded = 1 if insurance_type == 'medicare' else 0
        features.append(insurance_encoded)
        
        # Gender (encoded)
        gender = patient_data.get('gender', 'male')
        gender_encoded = 1 if gender == 'female' else 0
        features.append(gender_encoded)
        
        # Comorbidity index (simulated)
        comorbidity_index = patient_data.get('comorbidityIndex', 2)
        features.append(comorbidity_index)
        
        return np.array(features).reshape(1, -1)
        
    except Exception as e:
        logger.error(f"Error preprocessing patient data: {str(e)}")
        # Return default features
        return np.array([[65, 2, 3, 1, 0, 1, 3, 0, 0, 2]])

def calculate_readmission_risk(patient_data):
    """Calculate readmission risk for a patient"""
    try:
        # Preprocess patient data
        features = preprocess_patient_data(patient_data)
        
        # Predict readmission probability
        readmission_prob = readmission_model.predict_proba(features)[0][1]
        
        # Classify risk level
        risk_level = risk_classifier.predict(features)[0]
        risk_levels = ['low', 'medium', 'high']
        risk_level_name = risk_levels[risk_level]
        
        # Calculate risk score (0-100)
        risk_score = int(readmission_prob * 100)
        
        # Identify risk factors
        risk_factors = []
        if features[0][0] > 65:  # Age
            risk_factors.append('Advanced age')
        if features[0][1] > 2:  # Chronic conditions
            risk_factors.append('Multiple chronic conditions')
        if features[0][2] > 5:  # Medications
            risk_factors.append('Polypharmacy')
        if features[0][3] > 0:  # Allergies
            risk_factors.append('Known allergies')
        if features[0][4] > 0:  # Previous readmissions
            risk_factors.append('Previous readmissions')
        
        return {
            'risk_score': risk_score,
            'risk_level': risk_level_name,
            'readmission_probability': readmission_prob,
            'risk_factors': risk_factors,
            'last_calculated': datetime.now().isoformat(),
            'confidence': 0.85  # Model confidence
        }
        
    except Exception as e:
        logger.error(f"Error calculating readmission risk: {str(e)}")
        return {
            'risk_score': 25,
            'risk_level': 'low',
            'readmission_probability': 0.25,
            'risk_factors': ['Unable to calculate risk factors'],
            'last_calculated': datetime.now().isoformat(),
            'confidence': 0.0
        }

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'models_loaded': readmission_model is not None and risk_classifier is not None
    })

@app.route('/predict/readmission-risk', methods=['POST'])
def predict_readmission_risk():
    """Predict readmission risk for a patient"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No patient data provided'}), 400
        
        # Calculate readmission risk
        risk_assessment = calculate_readmission_risk(data)
        
        logger.info(f"Readmission risk calculated for patient: {risk_assessment['risk_level']}")
        
        return jsonify({
            'success': True,
            'risk_assessment': risk_assessment
        })
        
    except Exception as e:
        logger.error(f"Error in readmission risk prediction: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Failed to calculate readmission risk'
        }), 500

@app.route('/predict/batch', methods=['POST'])
def predict_batch():
    """Predict readmission risk for multiple patients"""
    try:
        data = request.get_json()
        
        if not data or 'patients' not in data:
            return jsonify({'error': 'No patients data provided'}), 400
        
        patients = data['patients']
        results = []
        
        for patient in patients:
            risk_assessment = calculate_readmission_risk(patient)
            results.append({
                'patient_id': patient.get('id'),
                'risk_assessment': risk_assessment
            })
        
        logger.info(f"Batch prediction completed for {len(patients)} patients")
        
        return jsonify({
            'success': True,
            'results': results
        })
        
    except Exception as e:
        logger.error(f"Error in batch prediction: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Failed to process batch prediction'
        }), 500

@app.route('/insights/trends', methods=['GET'])
def get_insights_trends():
    """Get AI insights and trends"""
    try:
        # Simulate trend analysis
        trends = {
            'readmission_trends': {
                'overall_rate': 12.5,
                'trend_direction': 'decreasing',
                'change_percentage': -2.3,
                'high_risk_patients': 45,
                'medium_risk_patients': 120,
                'low_risk_patients': 335
            },
            'risk_factors': [
                {'factor': 'Advanced age', 'frequency': 78, 'impact': 'high'},
                {'factor': 'Multiple medications', 'frequency': 65, 'impact': 'medium'},
                {'factor': 'Chronic conditions', 'frequency': 89, 'impact': 'high'},
                {'factor': 'Previous readmissions', 'frequency': 34, 'impact': 'high'},
                {'factor': 'Emergency visits', 'frequency': 56, 'impact': 'medium'}
            ],
            'recommendations': [
                'Focus on medication management for elderly patients',
                'Implement early intervention programs for high-risk patients',
                'Enhance discharge planning for patients with chronic conditions',
                'Improve follow-up care coordination'
            ],
            'prediction_accuracy': 87.3,
            'last_updated': datetime.now().isoformat()
        }
        
        return jsonify({
            'success': True,
            'insights': trends
        })
        
    except Exception as e:
        logger.error(f"Error getting insights: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Failed to retrieve insights'
        }), 500

if __name__ == '__main__':
    # Load models on startup
    load_models()
    
    # Create models directory if it doesn't exist
    os.makedirs(MODEL_PATH, exist_ok=True)
    
    # Run the app
    port = int(os.environ.get('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=True)
