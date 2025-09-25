const { Model } = require('objection');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class Patient extends Model {
  static get tableName() {
    return 'patients';
  }

  static get idColumn() {
    return 'id';
  }

  static get jsonSchema() {
    return {
      type: 'object',
      required: ['mrn', 'firstName', 'lastName', 'dateOfBirth', 'gender'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        mrn: { type: 'string', maxLength: 50 },
        firstName: { type: 'string', maxLength: 100 },
        lastName: { type: 'string', maxLength: 100 },
        middleName: { type: 'string', maxLength: 100 },
        dateOfBirth: { type: 'string', format: 'date' },
        gender: { type: 'string', enum: ['male', 'female', 'other', 'unknown'] },
        ssn: { type: 'string', maxLength: 11 },
        phone: { type: 'string', maxLength: 20 },
        email: { type: 'string', format: 'email', maxLength: 255 },
        address: { type: 'object' },
        emergencyContact: { type: 'object' },
        insurance: { type: 'object' },
        medicalInfo: { type: 'object' },
        status: { type: 'string', enum: ['active', 'inactive', 'deceased', 'archived'] },
        assignedDoctorId: { type: 'string', format: 'uuid' },
        riskLevel: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
        lastVisitDate: { type: 'string', format: 'date-time' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' }
      }
    };
  }

  static get relationMappings() {
    const Doctor = require('./Doctor');
    const Appointment = require('./Appointment');
    const Encounter = require('./Encounter');
    const MedicalRecord = require('./MedicalRecord');
    const Allergy = require('./Allergy');
    const Medication = require('./Medication');
    const Vital = require('./Vital');
    const LabResult = require('./LabResult');

    return {
      assignedDoctor: {
        relation: Model.BelongsToOneRelation,
        modelClass: Doctor,
        join: {
          from: 'patients.assignedDoctorId',
          to: 'doctors.id'
        }
      },
      appointments: {
        relation: Model.HasManyRelation,
        modelClass: Appointment,
        join: {
          from: 'patients.id',
          to: 'appointments.patientId'
        }
      },
      encounters: {
        relation: Model.HasManyRelation,
        modelClass: Encounter,
        join: {
          from: 'patients.id',
          to: 'encounters.patientId'
        }
      },
      medicalRecords: {
        relation: Model.HasManyRelation,
        modelClass: MedicalRecord,
        join: {
          from: 'patients.id',
          to: 'medical_records.patientId'
        }
      },
      allergies: {
        relation: Model.HasManyRelation,
        modelClass: Allergy,
        join: {
          from: 'patients.id',
          to: 'allergies.patientId'
        }
      },
      medications: {
        relation: Model.HasManyRelation,
        modelClass: Medication,
        join: {
          from: 'patients.id',
          to: 'medications.patientId'
        }
      },
      vitals: {
        relation: Model.HasManyRelation,
        modelClass: Vital,
        join: {
          from: 'patients.id',
          to: 'vitals.patientId'
        }
      },
      labResults: {
        relation: Model.HasManyRelation,
        modelClass: LabResult,
        join: {
          from: 'patients.id',
          to: 'lab_results.patientId'
        }
      }
    };
  }

  // Virtual fields
  get fullName() {
    const parts = [this.firstName];
    if (this.middleName) parts.push(this.middleName);
    parts.push(this.lastName);
    return parts.join(' ');
  }

  get age() {
    if (!this.dateOfBirth) return null;
    return moment().diff(moment(this.dateOfBirth), 'years');
  }

  get isMinor() {
    return this.age !== null && this.age < 18;
  }

  get isSenior() {
    return this.age !== null && this.age >= 65;
  }

  get displayName() {
    return `${this.fullName} (MRN: ${this.mrn})`;
  }

  // Instance methods
  async calculateRiskLevel() {
    let riskScore = 0;
    const factors = [];

    // Age factor
    if (this.isSenior) {
      riskScore += 20;
      factors.push('Senior citizen');
    } else if (this.isMinor) {
      riskScore += 10;
      factors.push('Minor');
    }

    // Medical history factor
    const medicalRecords = await this.$relatedQuery('medicalRecords');
    const chronicConditions = medicalRecords.filter(record => 
      record.type === 'diagnosis' && record.isChronic
    ).length;

    if (chronicConditions > 0) {
      riskScore += chronicConditions * 15;
      factors.push(`${chronicConditions} chronic condition(s)`);
    }

    // Allergy factor
    const allergies = await this.$relatedQuery('allergies');
    const severeAllergies = allergies.filter(allergy => 
      allergy.severity === 'severe'
    ).length;

    if (severeAllergies > 0) {
      riskScore += 15;
      factors.push(`${severeAllergies} severe allergy(ies)`);
    }

    // Medication factor
    const medications = await this.$relatedQuery('medications');
    const activeMedications = medications.filter(med => 
      med.status === 'active'
    ).length;

    if (activeMedications > 5) {
      riskScore += 10;
      factors.push('Multiple medications');
    }

    // Recent hospitalizations
    const recentEncounters = await this.$relatedQuery('encounters')
      .where('encounterType', 'inpatient')
      .where('startDate', '>=', moment().subtract(6, 'months').toISOString());

    if (recentEncounters.length > 0) {
      riskScore += recentEncounters.length * 10;
      factors.push(`${recentEncounters.length} recent hospitalization(s)`);
    }

    // Determine risk level
    let riskLevel = 'low';
    if (riskScore >= 70) {
      riskLevel = 'critical';
    } else if (riskScore >= 50) {
      riskLevel = 'high';
    } else if (riskScore >= 25) {
      riskLevel = 'medium';
    }

    this.riskLevel = riskLevel;
    this.riskScore = riskScore;
    this.riskFactors = factors;

    await this.$query().patch({
      riskLevel,
      updatedAt: new Date().toISOString()
    });

    return {
      riskLevel,
      riskScore,
      factors
    };
  }

  async updateLastVisit() {
    this.lastVisitDate = new Date().toISOString();
    await this.$query().patch({
      lastVisitDate: this.lastVisitDate,
      updatedAt: new Date().toISOString()
    });
  }

  async assignDoctor(doctorId) {
    this.assignedDoctorId = doctorId;
    await this.$query().patch({
      assignedDoctorId: doctorId,
      updatedAt: new Date().toISOString()
    });
  }

  async unassignDoctor() {
    this.assignedDoctorId = null;
    await this.$query().patch({
      assignedDoctorId: null,
      updatedAt: new Date().toISOString()
    });
  }

  async activate() {
    this.status = 'active';
    await this.$query().patch({
      status: 'active',
      updatedAt: new Date().toISOString()
    });
  }

  async deactivate() {
    this.status = 'inactive';
    await this.$query().patch({
      status: 'inactive',
      updatedAt: new Date().toISOString()
    });
  }

  async archive() {
    this.status = 'archived';
    await this.$query().patch({
      status: 'archived',
      updatedAt: new Date().toISOString()
    });
  }

  async markDeceased() {
    this.status = 'deceased';
    await this.$query().patch({
      status: 'deceased',
      updatedAt: new Date().toISOString()
    });
  }

  // Static methods
  static async generateMRN() {
    const prefix = 'MRN';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
  }

  static async createPatient(patientData) {
    const patient = new this();
    patient.id = uuidv4();
    patient.mrn = await this.generateMRN();
    patient.firstName = patientData.firstName;
    patient.lastName = patientData.lastName;
    patient.middleName = patientData.middleName;
    patient.dateOfBirth = patientData.dateOfBirth;
    patient.gender = patientData.gender;
    patient.ssn = patientData.ssn;
    patient.phone = patientData.phone;
    patient.email = patientData.email;
    patient.address = patientData.address;
    patient.emergencyContact = patientData.emergencyContact;
    patient.insurance = patientData.insurance;
    patient.medicalInfo = patientData.medicalInfo;
    patient.status = patientData.status || 'active';
    patient.assignedDoctorId = patientData.assignedDoctorId;
    patient.riskLevel = 'low';
    patient.createdAt = new Date().toISOString();
    patient.updatedAt = new Date().toISOString();

    return this.query().insert(patient);
  }

  static async findByMRN(mrn) {
    return this.query().where('mrn', mrn).first();
  }

  static async findBySSN(ssn) {
    return this.query().where('ssn', ssn).first();
  }

  static async findByEmail(email) {
    return this.query().where('email', email.toLowerCase()).first();
  }

  static async findByPhone(phone) {
    return this.query().where('phone', phone).first();
  }

  static async searchPatients(searchTerm, filters = {}) {
    let query = this.query()
      .withGraphFetched('assignedDoctor')
      .orderBy('createdAt', 'desc');

    if (searchTerm) {
      query = query.where((builder) => {
        builder
          .where('mrn', 'ilike', `%${searchTerm}%`)
          .orWhere('firstName', 'ilike', `%${searchTerm}%`)
          .orWhere('lastName', 'ilike', `%${searchTerm}%`)
          .orWhere('phone', 'ilike', `%${searchTerm}%`)
          .orWhere('email', 'ilike', `%${searchTerm}%`)
          .orWhere('ssn', 'ilike', `%${searchTerm}%`);
      });
    }

    if (filters.status) {
      query = query.where('status', filters.status);
    }

    if (filters.gender) {
      query = query.where('gender', filters.gender);
    }

    if (filters.riskLevel) {
      query = query.where('riskLevel', filters.riskLevel);
    }

    if (filters.assignedDoctorId) {
      query = query.where('assignedDoctorId', filters.assignedDoctorId);
    }

    if (filters.ageMin || filters.ageMax) {
      const now = moment();
      if (filters.ageMin) {
        const maxBirthDate = now.subtract(filters.ageMin, 'years').format('YYYY-MM-DD');
        query = query.where('dateOfBirth', '<=', maxBirthDate);
      }
      if (filters.ageMax) {
        const minBirthDate = now.subtract(filters.ageMax, 'years').format('YYYY-MM-DD');
        query = query.where('dateOfBirth', '>=', minBirthDate);
      }
    }

    if (filters.dateOfBirthFrom || filters.dateOfBirthTo) {
      if (filters.dateOfBirthFrom) {
        query = query.where('dateOfBirth', '>=', filters.dateOfBirthFrom);
      }
      if (filters.dateOfBirthTo) {
        query = query.where('dateOfBirth', '<=', filters.dateOfBirthTo);
      }
    }

    return query;
  }

  static async getPatientsWithPagination(page = 1, limit = 10, searchTerm = '', filters = {}) {
    const offset = (page - 1) * limit;
    
    const query = await this.searchPatients(searchTerm, filters);
    
    const [patients, total] = await Promise.all([
      query.limit(limit).offset(offset),
      query.resultSize()
    ]);

    return {
      patients,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async getActivePatientsCount() {
    return this.query()
      .where('status', 'active')
      .resultSize();
  }

  static async getPatientsByRiskLevel() {
    const results = await this.query()
      .select('riskLevel')
      .count('* as count')
      .where('status', 'active')
      .groupBy('riskLevel');

    const riskLevels = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0
    };

    results.forEach(result => {
      riskLevels[result.riskLevel] = parseInt(result.count);
    });

    return riskLevels;
  }

  static async getPatientsByAgeGroup() {
    const results = await this.query()
      .select(this.raw('CASE 
        WHEN EXTRACT(YEAR FROM AGE(date_of_birth)) < 18 THEN \'pediatric\'
        WHEN EXTRACT(YEAR FROM AGE(date_of_birth)) BETWEEN 18 AND 64 THEN \'adult\'
        WHEN EXTRACT(YEAR FROM AGE(date_of_birth)) >= 65 THEN \'senior\'
        ELSE \'unknown\'
      END as age_group'))
      .count('* as count')
      .where('status', 'active')
      .groupBy('age_group');

    const ageGroups = {
      pediatric: 0,
      adult: 0,
      senior: 0,
      unknown: 0
    };

    results.forEach(result => {
      ageGroups[result.age_group] = parseInt(result.count);
    });

    return ageGroups;
  }

  static async getRecentlyRegisteredPatients(days = 30) {
    const cutoffDate = moment().subtract(days, 'days').toISOString();
    
    return this.query()
      .where('createdAt', '>=', cutoffDate)
      .orderBy('createdAt', 'desc')
      .withGraphFetched('assignedDoctor');
  }

  static async getHighRiskPatients() {
    return this.query()
      .whereIn('riskLevel', ['high', 'critical'])
      .where('status', 'active')
      .orderBy('riskLevel', 'desc')
      .withGraphFetched('assignedDoctor');
  }

  static async getPatientsWithoutDoctor() {
    return this.query()
      .whereNull('assignedDoctorId')
      .where('status', 'active')
      .orderBy('createdAt', 'desc');
  }

  static async getPatientsByDoctor(doctorId) {
    return this.query()
      .where('assignedDoctorId', doctorId)
      .where('status', 'active')
      .orderBy('lastName', 'asc')
      .withGraphFetched('assignedDoctor');
  }

  static async getPatientStatistics() {
    const [
      totalPatients,
      activePatients,
      riskLevels,
      ageGroups,
      recentRegistrations,
      highRiskPatients
    ] = await Promise.all([
      this.query().resultSize(),
      this.getActivePatientsCount(),
      this.getPatientsByRiskLevel(),
      this.getPatientsByAgeGroup(),
      this.getRecentlyRegisteredPatients(30),
      this.getHighRiskPatients()
    ]);

    return {
      totalPatients,
      activePatients,
      inactivePatients: totalPatients - activePatients,
      riskLevels,
      ageGroups,
      recentRegistrations: recentRegistrations.length,
      highRiskPatients: highRiskPatients.length,
      patientsWithoutDoctor: (await this.getPatientsWithoutDoctor()).length
    };
  }

  // Validation methods
  static validatePatientData(patientData) {
    const errors = [];

    if (!patientData.firstName || patientData.firstName.trim().length === 0) {
      errors.push('First name is required');
    }

    if (!patientData.lastName || patientData.lastName.trim().length === 0) {
      errors.push('Last name is required');
    }

    if (!patientData.dateOfBirth) {
      errors.push('Date of birth is required');
    } else {
      const dob = moment(patientData.dateOfBirth);
      if (!dob.isValid()) {
        errors.push('Invalid date of birth format');
      } else if (dob.isAfter(moment())) {
        errors.push('Date of birth cannot be in the future');
      } else if (dob.isBefore(moment().subtract(150, 'years'))) {
        errors.push('Date of birth is too far in the past');
      }
    }

    if (!patientData.gender || !['male', 'female', 'other', 'unknown'].includes(patientData.gender)) {
      errors.push('Valid gender is required');
    }

    if (patientData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientData.email)) {
      errors.push('Invalid email format');
    }

    if (patientData.phone && !/^\+?[\d\s\-\(\)]+$/.test(patientData.phone)) {
      errors.push('Invalid phone number format');
    }

    if (patientData.ssn && !/^\d{3}-\d{2}-\d{4}$/.test(patientData.ssn)) {
      errors.push('SSN must be in format XXX-XX-XXXX');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Check for duplicate patients
  static async checkForDuplicates(patientData) {
    const duplicates = [];

    if (patientData.ssn) {
      const existingBySSN = await this.findBySSN(patientData.ssn);
      if (existingBySSN) {
        duplicates.push({
          type: 'ssn',
          patient: existingBySSN,
          message: 'Patient with this SSN already exists'
        });
      }
    }

    if (patientData.email) {
      const existingByEmail = await this.findByEmail(patientData.email);
      if (existingByEmail) {
        duplicates.push({
          type: 'email',
          patient: existingByEmail,
          message: 'Patient with this email already exists'
        });
      }
    }

    if (patientData.phone) {
      const existingByPhone = await this.findByPhone(patientData.phone);
      if (existingByPhone) {
        duplicates.push({
          type: 'phone',
          patient: existingByPhone,
          message: 'Patient with this phone number already exists'
        });
      }
    }

    return duplicates;
  }

  // Serialize patient data
  toJSON() {
    const patient = { ...this };
    
    // Mask sensitive data based on context
    if (patient.ssn) {
      patient.ssn = patient.ssn.replace(/\d(?=\d{4})/g, '*');
    }
    
    return patient;
  }

  // Serialize for public API (with more masking)
  toPublicJSON() {
    const patient = this.toJSON();
    
    // Remove or mask additional sensitive fields
    delete patient.ssn;
    if (patient.address) {
      patient.address = {
        ...patient.address,
        street: patient.address.street ? '***' : undefined,
        zipCode: patient.address.zipCode ? '***' : undefined
      };
    }
    
    return patient;
  }
}

module.exports = Patient;
