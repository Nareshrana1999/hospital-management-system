const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token - user not found' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    if (user.isLocked) {
      return res.status(401).json({ error: 'Account is temporarily locked' });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        required: roles,
        current: req.user.role
      });
    }

    next();
  };
};

// Check if user can access patient data (HIPAA compliance)
const canAccessPatient = async (req, res, next) => {
  try {
    const patientId = req.params.patientId || req.params.id;
    
    if (!patientId) {
      return res.status(400).json({ error: 'Patient ID required' });
    }

    // Admin can access all patients
    if (req.user.role === 'admin') {
      return next();
    }

    // Doctors can access their assigned patients
    if (req.user.role === 'doctor') {
      const Doctor = require('../models/Doctor');
      const doctor = await Doctor.findOne({ user: req.user._id });
      
      if (doctor && doctor.currentPatients.includes(patientId)) {
        return next();
      }
    }

    // For appointments, check if user is involved
    if (req.baseUrl.includes('/appointments')) {
      const Appointment = require('../models/Appointment');
      const appointment = await Appointment.findOne({
        _id: req.params.appointmentId,
        $or: [
          { patient: patientId },
          { doctor: req.user._id },
          { createdBy: req.user._id }
        ]
      });

      if (appointment) {
        return next();
      }
    }

    return res.status(403).json({ 
      error: 'Access denied - insufficient permissions to access this patient data' 
    });
  } catch (error) {
    logger.error('Patient access check error:', error);
    return res.status(500).json({ error: 'Access verification failed' });
  }
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  // This would integrate with a more sophisticated rate limiting system
  // For now, we'll rely on the general rate limiter
  next();
};

// Audit logging middleware
const auditLog = (action) => {
  return (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the action after response is sent
      logger.info('Audit Log', {
        action: action,
        user: req.user ? req.user._id : 'anonymous',
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString(),
        statusCode: res.statusCode,
        resource: req.originalUrl,
        method: req.method
      });
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

module.exports = {
  authenticateToken,
  authorize,
  canAccessPatient,
  sensitiveOperationLimit,
  auditLog
};
