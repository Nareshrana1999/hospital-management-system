const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const ActivityLog = require('../models/ActivityLog');
const { authenticateToken, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const realTimeService = require('../services/realTimeService');
const logger = require('../utils/logger');

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(authorize('admin'));

// Helper function to log admin activity
const logAdminActivity = async (req, action, details, options = {}) => {
  try {
    await ActivityLog.logActivity(
      req.user._id,
      action,
      details,
      {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        ...options
      }
    );
  } catch (error) {
    logger.error('Error logging admin activity:', error);
  }
};

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', asyncHandler(async (req, res) => {
  const stats = await getDashboardStats();
  
  // Emit real-time stats update
  realTimeService.dashboardStatsUpdated(stats);
  
  res.json({
    success: true,
    stats: stats
  });
}));

// @route   GET /api/admin/users
// @desc    Get all users with pagination and filtering
// @access  Private (Admin only)
router.get('/users', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const role = req.query.role;
  const search = req.query.search;
  const status = req.query.status;

  const query = {};
  if (role) query.role = role;
  if (status) query.isActive = status === 'active';
  if (search) {
    query.$or = [
      { email: { $regex: search, $options: 'i' } },
      { 'profile.firstName': { $regex: search, $options: 'i' } },
      { 'profile.lastName': { $regex: search, $options: 'i' } }
    ];
  }

  const users = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await User.countDocuments(query);

  res.json({
    success: true,
    users: users,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  });
}));

// @route   POST /api/admin/users
// @desc    Create new user (doctor, nurse, receptionist)
// @access  Private (Admin only)
router.post('/users', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(['doctor', 'nurse', 'receptionist']),
  body('profile.firstName').notEmpty().trim(),
  body('profile.lastName').notEmpty().trim(),
  body('profile.phone').optional().isMobilePhone()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, role, profile } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    await logAdminActivity(req, 'user_created', { email, role }, { result: 'failure', errorMessage: 'User already exists' });
    return res.status(400).json({ error: 'User already exists with this email' });
  }

  // Create new user
  const user = new User({
    email,
    password,
    role,
    profile
  });

  await user.save();

  // Log admin activity
  await logAdminActivity(req, 'user_created', {
    userId: user._id,
    email: user.email,
    role: user.role,
    profile: user.profile
  }, { targetType: 'user', targetId: user._id });

  // Emit real-time update
  realTimeService.emitToAll('user-created', {
    type: 'user-created',
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      name: `${user.profile.firstName} ${user.profile.lastName}`
    }
  });

  logger.info('Admin created new user', {
    adminId: req.user._id,
    newUserId: user._id,
    role: user.role
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      profile: user.profile,
      isActive: user.isActive
    }
  });
}));

// @route   PUT /api/admin/users/:id
// @desc    Update user information
// @access  Private (Admin only)
router.put('/users/:id', asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const updates = req.body;

  // Remove sensitive fields
  delete updates.password;
  delete updates._id;

  const user = await User.findByIdAndUpdate(
    userId,
    { ...updates, updatedAt: new Date() },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Log admin activity
  await logAdminActivity(req, 'user_updated', {
    userId: user._id,
    updates: updates
  }, { targetType: 'user', targetId: user._id });

  // Emit real-time update
  realTimeService.emitToAll('user-updated', {
    type: 'user-updated',
    user: {
      id: user._id,
      email: user.email,
      role: user.role,
      isActive: user.isActive
    }
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    user: user
  });
}));

// @route   DELETE /api/admin/users/:id
// @desc    Deactivate user account
// @access  Private (Admin only)
router.delete('/users/:id', asyncHandler(async (req, res) => {
  const userId = req.params.id;

  const user = await User.findByIdAndUpdate(
    userId,
    { isActive: false, updatedAt: new Date() },
    { new: true }
  ).select('-password');

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Log admin activity
  await logAdminActivity(req, 'user_deactivated', {
    userId: user._id,
    email: user.email,
    role: user.role
  }, { targetType: 'user', targetId: user._id, severity: 'high' });

  // Emit real-time update
  realTimeService.emitToAll('user-deactivated', {
    type: 'user-deactivated',
    user: {
      id: user._id,
      email: user.email,
      role: user.role
    }
  });

  res.json({
    success: true,
    message: 'User deactivated successfully'
  });
}));

// @route   POST /api/admin/patients
// @desc    Create new patient (Admin responsibility)
// @access  Private (Admin only)
router.post('/patients', [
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
    await logAdminActivity(req, 'patient_created', { ssn: patientData.personalInfo.ssn }, { result: 'failure', errorMessage: 'Patient already exists' });
    return res.status(400).json({ error: 'Patient already exists with this SSN' });
  }

  // Create new patient
  const patient = new Patient(patientData);
  await patient.save();

  // Calculate initial risk assessment
  const riskAssessment = patient.calculateReadmissionRisk();
  await patient.save();

  // Log admin activity
  await logAdminActivity(req, 'patient_created', {
    patientId: patient._id,
    name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
    ssn: patient.personalInfo.ssn
  }, { targetType: 'patient', targetId: patient._id });

  // Emit real-time updates
  realTimeService.patientCreated(patient);
  realTimeService.adminActivity(req.user._id, 'patient_created', {
    patientName: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`
  });

  res.status(201).json({
    success: true,
    message: 'Patient created successfully',
    patient: patient
  });
}));

// @route   GET /api/admin/activity-logs
// @desc    Get admin activity logs
// @access  Private (Admin only)
router.get('/activity-logs', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const category = req.query.category;
  const severity = req.query.severity;
  const adminId = req.query.adminId;

  const query = {};
  if (category) query.category = category;
  if (severity) query.severity = severity;
  if (adminId) query.admin = adminId;

  const logs = await ActivityLog.find(query)
    .populate('admin', 'profile.firstName profile.lastName email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

  const total = await ActivityLog.countDocuments(query);

  res.json({
    success: true,
    logs: logs,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total,
      itemsPerPage: limit
    }
  });
}));

// @route   GET /api/admin/activity-summary
// @desc    Get activity summary for admin
// @access  Private (Admin only)
router.get('/activity-summary', asyncHandler(async (req, res) => {
  const adminId = req.query.adminId || req.user._id;
  const days = parseInt(req.query.days) || 30;

  const summary = await ActivityLog.getActivitySummary(adminId, days);
  const stats = await ActivityLog.getActivityStats(days);

  res.json({
    success: true,
    summary: summary,
    stats: stats
  });
}));

// @route   POST /api/admin/bulk-operations
// @desc    Perform bulk operations (bulk user creation, etc.)
// @access  Private (Admin only)
router.post('/bulk-operations', asyncHandler(async (req, res) => {
  const { operation, data } = req.body;

  let results = { success: 0, failed: 0, errors: [] };

  switch (operation) {
    case 'bulk_user_creation':
      results = await bulkCreateUsers(data, req);
      break;
    case 'bulk_patient_import':
      results = await bulkImportPatients(data, req);
      break;
    default:
      return res.status(400).json({ error: 'Invalid bulk operation' });
  }

  // Log bulk operation
  await logAdminActivity(req, 'bulk_operation', {
    operation: operation,
    results: results
  }, { category: 'system_management', severity: 'high' });

  res.json({
    success: true,
    message: 'Bulk operation completed',
    results: results
  });
}));

// Helper functions
async function getDashboardStats() {
  const [
    totalUsers,
    totalPatients,
    totalDoctors,
    totalAppointments,
    activeUsers,
    highRiskPatients,
    todayAppointments,
    recentActivities
  ] = await Promise.all([
    User.countDocuments(),
    Patient.countDocuments(),
    Doctor.countDocuments(),
    Appointment.countDocuments(),
    User.countDocuments({ isActive: true }),
    Patient.countDocuments({ 'riskFactors.readmissionRisk.level': 'high' }),
    Appointment.countDocuments({ 
      scheduledDate: { 
        $gte: new Date().setHours(0, 0, 0, 0),
        $lt: new Date().setHours(23, 59, 59, 999)
      }
    }),
    ActivityLog.countDocuments({ 
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    })
  ]);

  return {
    totalUsers,
    totalPatients,
    totalDoctors,
    totalAppointments,
    activeUsers,
    highRiskPatients,
    todayAppointments,
    recentActivities,
    lastUpdated: new Date().toISOString()
  };
}

async function bulkCreateUsers(usersData, req) {
  const results = { success: 0, failed: 0, errors: [] };

  for (const userData of usersData) {
    try {
      const user = new User(userData);
      await user.save();
      results.success++;
    } catch (error) {
      results.failed++;
      results.errors.push({
        email: userData.email,
        error: error.message
      });
    }
  }

  return results;
}

async function bulkImportPatients(patientsData, req) {
  const results = { success: 0, failed: 0, errors: [] };

  for (const patientData of patientsData) {
    try {
      const patient = new Patient(patientData);
      await patient.save();
      results.success++;
    } catch (error) {
      results.failed++;
      results.errors.push({
        ssn: patientData.personalInfo?.ssn,
        error: error.message
      });
    }
  }

  return results;
}

module.exports = router;
