const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  personalInfo: {
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    dateOfBirth: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    ssn: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: { type: String, default: 'USA' }
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String,
      email: String
    }
  },
  medicalInfo: {
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    allergies: [{
      allergen: String,
      severity: {
        type: String,
        enum: ['mild', 'moderate', 'severe']
      },
      notes: String
    }],
    medications: [{
      name: String,
      dosage: String,
      frequency: String,
      prescribedBy: String,
      startDate: Date,
      endDate: Date
    }],
    medicalHistory: [{
      condition: String,
      diagnosisDate: Date,
      status: {
        type: String,
        enum: ['active', 'resolved', 'chronic']
      },
      notes: String
    }],
    insurance: {
      provider: String,
      policyNumber: String,
      groupNumber: String,
      effectiveDate: Date,
      expiryDate: Date
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'deceased'],
    default: 'active'
  },
  assignedDoctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  },
  riskFactors: {
    readmissionRisk: {
      score: { type: Number, min: 0, max: 100 },
      level: { type: String, enum: ['low', 'medium', 'high'] },
      lastCalculated: Date,
      factors: [String]
    }
  },
  notes: [{
    content: String,
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

// Indexes for better performance
patientSchema.index({ 'personalInfo.ssn': 1 });
patientSchema.index({ 'personalInfo.email': 1 });
patientSchema.index({ 'personalInfo.phone': 1 });
patientSchema.index({ assignedDoctor: 1 });
patientSchema.index({ status: 1 });
patientSchema.index({ 'riskFactors.readmissionRisk.score': 1 });

// Virtual for age calculation
patientSchema.virtual('age').get(function() {
  const today = new Date();
  const birthDate = new Date(this.personalInfo.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
});

// Virtual for full name
patientSchema.virtual('fullName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

// Method to calculate readmission risk
patientSchema.methods.calculateReadmissionRisk = function() {
  let riskScore = 0;
  const factors = [];
  
  // Age factor
  const age = this.age;
  if (age > 65) {
    riskScore += 20;
    factors.push('Advanced age');
  } else if (age > 50) {
    riskScore += 10;
    factors.push('Middle age');
  }
  
  // Medical history factor
  const chronicConditions = this.medicalInfo.medicalHistory.filter(
    condition => condition.status === 'chronic'
  ).length;
  riskScore += chronicConditions * 15;
  if (chronicConditions > 0) {
    factors.push(`${chronicConditions} chronic condition(s)`);
  }
  
  // Medication factor
  const medicationCount = this.medicalInfo.medications.length;
  if (medicationCount > 5) {
    riskScore += 15;
    factors.push('Multiple medications');
  }
  
  // Allergy factor
  const severeAllergies = this.medicalInfo.allergies.filter(
    allergy => allergy.severity === 'severe'
  ).length;
  if (severeAllergies > 0) {
    riskScore += 10;
    factors.push('Severe allergies');
  }
  
  // Determine risk level
  let riskLevel = 'low';
  if (riskScore >= 50) {
    riskLevel = 'high';
  } else if (riskScore >= 25) {
    riskLevel = 'medium';
  }
  
  this.riskFactors.readmissionRisk = {
    score: Math.min(riskScore, 100),
    level: riskLevel,
    lastCalculated: new Date(),
    factors: factors
  };
  
  return this.riskFactors.readmissionRisk;
};

// Transform output
patientSchema.methods.toJSON = function() {
  const patient = this.toObject();
  patient.age = this.age;
  patient.fullName = this.fullName;
  return patient;
};

module.exports = mongoose.model('Patient', patientSchema);
