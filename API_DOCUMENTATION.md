# API Documentation

This document provides comprehensive API documentation for the AI-Powered Healthcare Platform.

## Base URL

- Development: `http://localhost:5000/api`
- Production: `https://your-domain.com/api`

## Authentication

All API endpoints (except authentication) require a valid JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Authentication Endpoints

### POST /api/auth/register

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "doctor",
  "profile": {
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890"
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "role": "doctor",
    "profile": {
      "firstName": "John",
      "lastName": "Doe"
    }
  }
}
```

### POST /api/auth/login

Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "role": "doctor",
    "profile": {
      "firstName": "John",
      "lastName": "Doe"
    }
  }
}
```

### GET /api/auth/me

Get current user profile.

**Headers:**
- Authorization: Bearer <token>

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "role": "doctor",
    "profile": {
      "firstName": "John",
      "lastName": "Doe"
    }
  }
}
```

## Patient Endpoints

### GET /api/patients

Get list of patients with pagination and filtering.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term
- `status` (optional): Filter by status (active, inactive, deceased)

**Response:**
```json
{
  "success": true,
  "patients": [
    {
      "id": "patient-id",
      "personalInfo": {
        "firstName": "Jane",
        "lastName": "Smith",
        "dateOfBirth": "1985-06-15",
        "gender": "female",
        "ssn": "123-45-6789",
        "phone": "+1234567890",
        "email": "jane@example.com"
      },
      "status": "active",
      "riskFactors": {
        "readmissionRisk": {
          "score": 25,
          "level": "low"
        }
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalItems": 100,
    "itemsPerPage": 10
  }
}
```

### POST /api/patients

Create a new patient.

**Request Body:**
```json
{
  "personalInfo": {
    "firstName": "Jane",
    "lastName": "Smith",
    "dateOfBirth": "1985-06-15",
    "gender": "female",
    "ssn": "123-45-6789",
    "phone": "+1234567890",
    "email": "jane@example.com",
    "address": {
      "street": "123 Main St",
      "city": "Anytown",
      "state": "CA",
      "zipCode": "12345"
    }
  },
  "medicalInfo": {
    "bloodType": "A+",
    "allergies": [
      {
        "allergen": "Penicillin",
        "severity": "severe",
        "notes": "Causes severe rash"
      }
    ]
  }
}
```

### GET /api/patients/:id

Get patient details by ID.

**Response:**
```json
{
  "success": true,
  "patient": {
    "id": "patient-id",
    "personalInfo": { /* patient info */ },
    "medicalInfo": { /* medical info */ },
    "riskFactors": {
      "readmissionRisk": {
        "score": 25,
        "level": "low",
        "factors": ["Advanced age"]
      }
    }
  }
}
```

### PUT /api/patients/:id

Update patient information.

### DELETE /api/patients/:id

Delete a patient (soft delete).

## Doctor Endpoints

### GET /api/doctors

Get list of doctors.

**Query Parameters:**
- `specialization` (optional): Filter by specialization
- `availability` (optional): Filter by availability

**Response:**
```json
{
  "success": true,
  "doctors": [
    {
      "id": "doctor-id",
      "user": {
        "profile": {
          "firstName": "Dr. John",
          "lastName": "Smith"
        }
      },
      "specialization": "Cardiology",
      "licenseNumber": "MD123456",
      "availability": "available",
      "ratings": {
        "average": 4.8,
        "count": 150
      }
    }
  ]
}
```

### POST /api/doctors

Create a new doctor profile.

### GET /api/doctors/:id

Get doctor details.

### PUT /api/doctors/:id

Update doctor information.

## Appointment Endpoints

### GET /api/appointments

Get list of appointments.

**Query Parameters:**
- `patient` (optional): Filter by patient ID
- `doctor` (optional): Filter by doctor ID
- `date` (optional): Filter by date
- `status` (optional): Filter by status

**Response:**
```json
{
  "success": true,
  "appointments": [
    {
      "id": "appointment-id",
      "patient": {
        "id": "patient-id",
        "personalInfo": {
          "firstName": "Jane",
          "lastName": "Smith"
        }
      },
      "doctor": {
        "id": "doctor-id",
        "user": {
          "profile": {
            "firstName": "Dr. John",
            "lastName": "Smith"
          }
        }
      },
      "scheduledDate": "2024-01-15",
      "scheduledTime": "10:00",
      "type": "consultation",
      "status": "scheduled",
      "reason": "Annual checkup"
    }
  ]
}
```

### POST /api/appointments

Create a new appointment.

**Request Body:**
```json
{
  "patient": "patient-id",
  "doctor": "doctor-id",
  "scheduledDate": "2024-01-15",
  "scheduledTime": "10:00",
  "type": "consultation",
  "reason": "Annual checkup",
  "duration": 30
}
```

### GET /api/appointments/:id

Get appointment details.

### PUT /api/appointments/:id

Update appointment.

### DELETE /api/appointments/:id

Cancel appointment.

## AI/ML Endpoints

### POST /api/ai/predict-readmission

Predict readmission risk for a patient.

**Request Body:**
```json
{
  "patientId": "patient-id",
  "patientData": {
    "dateOfBirth": "1985-06-15",
    "gender": "female",
    "medicalHistory": [
      {
        "condition": "Diabetes",
        "status": "chronic"
      }
    ],
    "medications": [
      {
        "name": "Metformin",
        "dosage": "500mg"
      }
    ]
  }
}
```

**Response:**
```json
{
  "success": true,
  "riskAssessment": {
    "riskScore": 35,
    "riskLevel": "medium",
    "readmissionProbability": 0.35,
    "riskFactors": [
      "Chronic condition",
      "Multiple medications"
    ],
    "lastCalculated": "2024-01-15T10:00:00Z",
    "confidence": 0.85
  }
}
```

### GET /api/ai/insights

Get AI insights and trends.

**Response:**
```json
{
  "success": true,
  "insights": {
    "readmissionTrends": {
      "overallRate": 12.5,
      "trendDirection": "decreasing",
      "changePercentage": -2.3
    },
    "riskFactors": [
      {
        "factor": "Advanced age",
        "frequency": 78,
        "impact": "high"
      }
    ],
    "recommendations": [
      "Focus on medication management for elderly patients"
    ]
  }
}
```

## Dashboard Endpoints

### GET /api/dashboard/stats

Get dashboard statistics.

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalPatients": 1250,
    "totalDoctors": 45,
    "todayAppointments": 78,
    "highRiskPatients": 23,
    "completedAppointments": 45,
    "pendingAppointments": 33
  }
}
```

### GET /api/dashboard/trends

Get trend data for charts.

**Response:**
```json
{
  "success": true,
  "trends": {
    "appointmentTrends": [
      {
        "date": "2024-01-15",
        "appointments": 65
      }
    ],
    "riskDistribution": [
      {
        "level": "low",
        "count": 335
      }
    ]
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 422 | Unprocessable Entity - Validation error |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Server error |

## Rate Limiting

- General API: 100 requests per 15 minutes per IP
- Authentication: 5 requests per 15 minutes per IP
- AI endpoints: 20 requests per 15 minutes per user

## WebSocket Events

### Connection

Connect to WebSocket with authentication token:

```javascript
const socket = io('http://localhost:5000', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

### Events

#### Join Room
```javascript
socket.emit('join-room', 'doctor-123');
```

#### Real-time Updates
```javascript
socket.on('appointment-update', (data) => {
  console.log('Appointment updated:', data);
});

socket.on('patient-alert', (data) => {
  console.log('Patient alert:', data);
});
```

## SDK Examples

### JavaScript/Node.js

```javascript
const axios = require('axios');

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Get patients
const patients = await api.get('/patients');

// Create appointment
const appointment = await api.post('/appointments', {
  patient: 'patient-id',
  doctor: 'doctor-id',
  scheduledDate: '2024-01-15',
  scheduledTime: '10:00'
});
```

### Python

```python
import requests

headers = {
    'Authorization': f'Bearer {token}',
    'Content-Type': 'application/json'
}

# Get patients
response = requests.get(
    'http://localhost:5000/api/patients',
    headers=headers
)

patients = response.json()
```

## Testing

Use the provided Postman collection or test with curl:

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@hospital.com","password":"admin123"}'

# Get patients
curl -X GET http://localhost:5000/api/patients \
  -H "Authorization: Bearer YOUR_TOKEN"
```
