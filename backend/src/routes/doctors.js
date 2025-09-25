const express = require('express');
const { body, validationResult } = require('express-validator');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { authenticateToken, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const realTimeService = require('../services/realTimeService');
const logger = require('../utils/logger');

const router = express.Router();

// All doctor routes require authentication
router.use(authenticateToken);

// @route   GET /api/doctors
// @desc    Get all doctors with pagination and filtering
// @access  Private
router.get('/', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const specialization = req.query.specialization;
  const availability = req.query.availability;
  const search = req.query.search;

  const query = {};
  
  if (specialization) query.specialization = specialization;
  if (availability) query.availability = availability;
  if (search) {
    query.$or = [
      { specialization: { $regex: search, $options: 'i' } },
      { licenseNumber: { $regex: search, $options: 'i' } }
    ];
  }

  const doctors = await Doctor.find(query)
    .populate('user', 'profile.firstName profile.lastName email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await Doctor.countDocuments(query);

  res.json({
    success: true,
    doctors: doctors,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  });
}));

// @route   GET /api/doctors/:id
// @desc    Get doctor by ID
// @access  Private
router.get('/:id', asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
    .populate('user', 'profile.firstName profile.lastName email phone')
    .populate('currentPatients', 'personalInfo.firstName personalInfo.lastName status');

  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  res.json({
    success: true,
    doctor: doctor
  });
}));

// @route   POST /api/doctors
// @desc    Create new doctor (Admin only)
// @access  Private (Admin only)
router.post('/', authorize('admin'), [
  body('licenseNumber').notEmpty().trim(),
  body('specialization').notEmpty().trim(),
  body('userId').isMongoId()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { licenseNumber, specialization, userId, ...doctorData } = req.body;

  // Check if user exists and is a doctor
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.role !== 'doctor') {
    return res.status(400).json({ error: 'User must have doctor role' });
  }

  // Check if doctor already exists
  const existingDoctor = await Doctor.findOne({ 
    $or: [
      { licenseNumber: licenseNumber },
      { user: userId }
    ]
  });

  if (existingDoctor) {
    return res.status(400).json({ error: 'Doctor already exists with this license or user' });
  }

  // Create new doctor
  const doctor = new Doctor({
    user: userId,
    licenseNumber,
    specialization,
    ...doctorData
  });

  await doctor.save();
  await doctor.populate('user', 'profile.firstName profile.lastName email');

  // Emit real-time update
  realTimeService.doctorCreated(doctor);

  logger.info('Doctor created', {
    doctorId: doctor._id,
    userId: userId,
    specialization: specialization,
    createdBy: req.user._id
  });

  res.status(201).json({
    success: true,
    message: 'Doctor created successfully',
    doctor: doctor
  });
}));

// @route   PUT /api/doctors/:id
// @desc    Update doctor information
// @access  Private
router.put('/:id', asyncHandler(async (req, res) => {
  const doctorId = req.params.id;
  const updates = req.body;

  // Remove sensitive fields
  delete updates._id;
  delete updates.user;
  delete updates.createdAt;

  const doctor = await Doctor.findByIdAndUpdate(
    doctorId,
    { ...updates, updatedAt: new Date() },
    { new: true, runValidators: true }
  ).populate('user', 'profile.firstName profile.lastName email');

  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  // Emit real-time update
  realTimeService.doctorUpdated(doctor);

  logger.info('Doctor updated', {
    doctorId: doctor._id,
    updatedBy: req.user._id,
    updates: Object.keys(updates)
  });

  res.json({
    success: true,
    message: 'Doctor updated successfully',
    doctor: doctor
  });
}));

// @route   DELETE /api/doctors/:id
// @desc    Deactivate doctor (Admin only)
// @access  Private (Admin only)
router.delete('/:id', authorize('admin'), asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(
    req.params.id,
    { isActive: false, updatedAt: new Date() },
    { new: true }
  ).populate('user', 'profile.firstName profile.lastName email');

  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  // Emit real-time update
  realTimeService.doctorUpdated(doctor);

  logger.info('Doctor deactivated', {
    doctorId: doctor._id,
    deactivatedBy: req.user._id
  });

  res.json({
    success: true,
    message: 'Doctor deactivated successfully'
  });
}));

// @route   POST /api/doctors/:id/assign-patient
// @desc    Assign patient to doctor
// @access  Private (Admin only)
router.post('/:id/assign-patient', authorize('admin'), [
  body('patientId').isMongoId()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { patientId } = req.body;
  const doctorId = req.params.id;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  const Patient = require('../models/Patient');
  const patient = await Patient.findById(patientId);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Check if patient is already assigned to this doctor
  if (doctor.currentPatients.includes(patientId)) {
    return res.status(400).json({ error: 'Patient is already assigned to this doctor' });
  }

  // Assign patient to doctor
  doctor.currentPatients.push(patientId);
  await doctor.save();

  // Update patient's assigned doctor
  patient.assignedDoctor = doctorId;
  await patient.save();

  // Emit real-time updates
  realTimeService.doctorUpdated(doctor);
  realTimeService.patientUpdated(patient);

  logger.info('Patient assigned to doctor', {
    doctorId: doctor._id,
    patientId: patient._id,
    assignedBy: req.user._id
  });

  res.json({
    success: true,
    message: 'Patient assigned to doctor successfully'
  });
}));

// @route   DELETE /api/doctors/:id/patients/:patientId
// @desc    Remove patient from doctor
// @access  Private (Admin only)
router.delete('/:id/patients/:patientId', authorize('admin'), asyncHandler(async (req, res) => {
  const doctorId = req.params.id;
  const patientId = req.params.patientId;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  // Remove patient from doctor
  doctor.currentPatients = doctor.currentPatients.filter(id => id.toString() !== patientId);
  await doctor.save();

  // Update patient's assigned doctor
  const Patient = require('../models/Patient');
  await Patient.findByIdAndUpdate(patientId, { assignedDoctor: null });

  // Emit real-time updates
  realTimeService.doctorUpdated(doctor);

  logger.info('Patient removed from doctor', {
    doctorId: doctor._id,
    patientId: patientId,
    removedBy: req.user._id
  });

  res.json({
    success: true,
    message: 'Patient removed from doctor successfully'
  });
}));

// @route   POST /api/doctors/:id/review
// @desc    Add review for doctor
// @access  Private
router.post('/:id/review', [
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { rating, comment } = req.body;
  const doctorId = req.params.id;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  // Add review
  await doctor.addReview(req.user._id, rating, comment);

  // Emit real-time update
  realTimeService.doctorUpdated(doctor);

  res.json({
    success: true,
    message: 'Review added successfully',
    rating: doctor.ratings.average,
    totalReviews: doctor.ratings.count
  });
}));

// @route   GET /api/doctors/:id/availability
// @desc    Get doctor availability for specific date
// @access  Private
router.get('/:id/availability', asyncHandler(async (req, res) => {
  const doctorId = req.params.id;
  const date = req.query.date;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(404).json({ error: 'Doctor not found' });
  }

  if (!date) {
    return res.status(400).json({ error: 'Date parameter is required' });
  }

  const availableSlots = doctor.getAvailableSlots(date);

  res.json({
    success: true,
    availableSlots: availableSlots,
    workingHours: doctor.schedule.workingHours,
    workingDays: doctor.schedule.workingDays
  });
}));

// @route   GET /api/doctors/stats/overview
// @desc    Get doctor statistics overview
// @access  Private
router.get('/stats/overview', asyncHandler(async (req, res) => {
  const [
    totalDoctors,
    activeDoctors,
    availableDoctors,
    busyDoctors,
    doctorsBySpecialization
  ] = await Promise.all([
    Doctor.countDocuments(),
    Doctor.countDocuments({ isActive: true }),
    Doctor.countDocuments({ availability: 'available' }),
    Doctor.countDocuments({ availability: 'busy' }),
    Doctor.aggregate([
      { $group: { _id: '$specialization', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ])
  ]);

  res.json({
    success: true,
    stats: {
      totalDoctors,
      activeDoctors,
      availableDoctors,
      busyDoctors,
      doctorsBySpecialization
    }
  });
}));

module.exports = router;
