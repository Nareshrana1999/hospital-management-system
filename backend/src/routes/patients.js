const express = require('express');
const { body, validationResult } = require('express-validator');
const Patient = require('../models/Patient');
const { authenticateToken, authorize, canAccessPatient } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const realTimeService = require('../services/realTimeService');
const logger = require('../utils/logger');

const router = express.Router();

// All patient routes require authentication
router.use(authenticateToken);

// @route   GET /api/patients
// @desc    Get all patients with pagination and filtering
// @access  Private
router.get('/', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const search = req.query.search;
  const status = req.query.status;
  const riskLevel = req.query.riskLevel;

  const query = {};
  
  if (status) query.status = status;
  if (riskLevel) query['riskFactors.readmissionRisk.level'] = riskLevel;
  
  if (search) {
    query.$or = [
      { 'personalInfo.firstName': { $regex: search, $options: 'i' } },
      { 'personalInfo.lastName': { $regex: search, $options: 'i' } },
      { 'personalInfo.ssn': { $regex: search, $options: 'i' } },
      { 'personalInfo.phone': { $regex: search, $options: 'i' } }
    ];
  }

  const patients = await Patient.find(query)
    .populate('assignedDoctor', 'user specialization')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Patient.countDocuments(query);

  res.json({
    success: true,
    patients: patients,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  });
}));

// @route   GET /api/patients/:id
// @desc    Get patient by ID
// @access  Private
router.get('/:id', canAccessPatient, asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id)
    .populate('assignedDoctor', 'user specialization')
    .populate('notes.author', 'profile.firstName profile.lastName');

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  res.json({
    success: true,
    patient: patient
  });
}));

// @route   POST /api/patients
// @desc    Create new patient (Admin only)
// @access  Private (Admin only)
router.post('/', authorize('admin'), [
  body('personalInfo.firstName').notEmpty().trim(),
  body('personalInfo.lastName').notEmpty().trim(),
  body('personalInfo.dateOfBirth').isISO8601(),
  body('personalInfo.gender').isIn(['male', 'female', 'other']),
  body('personalInfo.ssn').matches(/^\d{3}-\d{2}-\d{4}$/),
  body('personalInfo.phone').isMobilePhone()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const patientData = req.body;

  // Check if patient already exists
  const existingPatient = await Patient.findOne({ 'personalInfo.ssn': patientData.personalInfo.ssn });
  if (existingPatient) {
    return res.status(400).json({ error: 'Patient already exists with this SSN' });
  }

  // Create new patient
  const patient = new Patient(patientData);
  await patient.save();

  // Calculate initial risk assessment
  const riskAssessment = patient.calculateReadmissionRisk();
  await patient.save();

  // Emit real-time update
  realTimeService.patientCreated(patient);

  logger.info('Patient created', {
    patientId: patient._id,
    name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
    createdBy: req.user._id
  });

  res.status(201).json({
    success: true,
    message: 'Patient created successfully',
    patient: patient
  });
}));

// @route   PUT /api/patients/:id
// @desc    Update patient information
// @access  Private
router.put('/:id', canAccessPatient, asyncHandler(async (req, res) => {
  const patientId = req.params.id;
  const updates = req.body;

  // Remove sensitive fields that shouldn't be updated directly
  delete updates._id;
  delete updates.createdAt;

  const patient = await Patient.findByIdAndUpdate(
    patientId,
    { ...updates, updatedAt: new Date() },
    { new: true, runValidators: true }
  ).populate('assignedDoctor', 'user specialization');

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Recalculate risk assessment if medical info was updated
  if (updates.medicalInfo) {
    const riskAssessment = patient.calculateReadmissionRisk();
    await patient.save();
  }

  // Emit real-time update
  realTimeService.patientUpdated(patient);

  logger.info('Patient updated', {
    patientId: patient._id,
    updatedBy: req.user._id,
    updates: Object.keys(updates)
  });

  res.json({
    success: true,
    message: 'Patient updated successfully',
    patient: patient
  });
}));

// @route   DELETE /api/patients/:id
// @desc    Soft delete patient (Admin only)
// @access  Private (Admin only)
router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(
    req.params.id,
    { status: 'inactive', updatedAt: new Date() },
    { new: true }
  );

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Emit real-time update
  realTimeService.patientUpdated(patient);

  logger.info('Patient deactivated', {
    patientId: patient._id,
    deactivatedBy: req.user._id
  });

  res.json({
    success: true,
    message: 'Patient deactivated successfully'
  });
}));

// @route   POST /api/patients/:id/notes
// @desc    Add note to patient record
// @access  Private
router.post('/:id/notes', canAccessPatient, [
  body('content').notEmpty().trim()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const note = {
    content: req.body.content,
    author: req.user._id,
    timestamp: new Date()
  };

  patient.notes.push(note);
  await patient.save();

  // Emit real-time update
  realTimeService.patientUpdated(patient);

  res.json({
    success: true,
    message: 'Note added successfully',
    note: note
  });
}));

// @route   POST /api/patients/:id/risk-assessment
// @desc    Trigger risk assessment for patient
// @access  Private
router.post('/:id/risk-assessment', canAccessPatient, asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Calculate risk assessment
  const riskAssessment = patient.calculateReadmissionRisk();
  await patient.save();

  // Emit risk alert if high risk
  if (riskAssessment.level === 'high') {
    realTimeService.patientRiskAlert(patient, riskAssessment);
  }

  // Emit real-time update
  realTimeService.patientUpdated(patient);

  res.json({
    success: true,
    message: 'Risk assessment completed',
    riskAssessment: riskAssessment
  });
}));

// @route   GET /api/patients/:id/appointments
// @desc    Get patient appointments
// @access  Private
router.get('/:id/appointments', canAccessPatient, asyncHandler(async (req, res) => {
  const Appointment = require('../models/Appointment');
  
  const appointments = await Appointment.find({ patient: req.params.id })
    .populate('doctor', 'user specialization')
    .sort({ scheduledDate: -1 });

  res.json({
    success: true,
    appointments: appointments
  });
}));

// @route   GET /api/patients/stats/overview
// @desc    Get patient statistics overview
// @access  Private
router.get('/stats/overview', asyncHandler(async (req, res) => {
  const [
    totalPatients,
    activePatients,
    highRiskPatients,
    mediumRiskPatients,
    lowRiskPatients,
    newPatientsThisMonth
  ] = await Promise.all([
    Patient.countDocuments(),
    Patient.countDocuments({ status: 'active' }),
    Patient.countDocuments({ 'riskFactors.readmissionRisk.level': 'high' }),
    Patient.countDocuments({ 'riskFactors.readmissionRisk.level': 'medium' }),
    Patient.countDocuments({ 'riskFactors.readmissionRisk.level': 'low' }),
    Patient.countDocuments({
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      }
    })
  ]);

  res.json({
    success: true,
    stats: {
      totalPatients,
      activePatients,
      highRiskPatients,
      mediumRiskPatients,
      lowRiskPatients,
      newPatientsThisMonth
    }
  });
}));

module.exports = router;
