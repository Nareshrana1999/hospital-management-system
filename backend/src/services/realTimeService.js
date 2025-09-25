const { io } = require('../app');
const logger = require('../utils/logger');

class RealTimeService {
  constructor() {
    this.io = io;
  }

  // Emit real-time updates to specific rooms
  emitToRoom(room, event, data) {
    try {
      this.io.to(room).emit(event, {
        ...data,
        timestamp: new Date().toISOString()
      });
      logger.info(`Real-time update sent to room ${room}: ${event}`);
    } catch (error) {
      logger.error('Error emitting real-time update:', error);
    }
  }

  // Emit to all connected users
  emitToAll(event, data) {
    try {
      this.io.emit(event, {
        ...data,
        timestamp: new Date().toISOString()
      });
      logger.info(`Real-time update sent to all users: ${event}`);
    } catch (error) {
      logger.error('Error emitting to all users:', error);
    }
  }

  // Emit to specific user
  emitToUser(userId, event, data) {
    try {
      this.io.to(`user-${userId}`).emit(event, {
        ...data,
        timestamp: new Date().toISOString()
      });
      logger.info(`Real-time update sent to user ${userId}: ${event}`);
    } catch (error) {
      logger.error('Error emitting to user:', error);
    }
  }

  // Patient-related real-time updates
  patientCreated(patient) {
    this.emitToAll('patient-created', {
      type: 'patient-created',
      patient: {
        id: patient._id,
        name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
        status: patient.status
      }
    });
  }

  patientUpdated(patient) {
    this.emitToAll('patient-updated', {
      type: 'patient-updated',
      patient: {
        id: patient._id,
        name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
        status: patient.status,
        riskLevel: patient.riskFactors?.readmissionRisk?.level
      }
    });
  }

  patientRiskAlert(patient, riskData) {
    this.emitToAll('patient-risk-alert', {
      type: 'patient-risk-alert',
      severity: 'high',
      patient: {
        id: patient._id,
        name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
        riskScore: riskData.riskScore,
        riskLevel: riskData.riskLevel
      },
      message: `High readmission risk detected for ${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`
    });
  }

  // Doctor-related real-time updates
  doctorCreated(doctor) {
    this.emitToAll('doctor-created', {
      type: 'doctor-created',
      doctor: {
        id: doctor._id,
        name: `${doctor.user.profile.firstName} ${doctor.user.profile.lastName}`,
        specialization: doctor.specialization
      }
    });
  }

  doctorUpdated(doctor) {
    this.emitToAll('doctor-updated', {
      type: 'doctor-updated',
      doctor: {
        id: doctor._id,
        name: `${doctor.user.profile.firstName} ${doctor.user.profile.lastName}`,
        availability: doctor.availability
      }
    });
  }

  // Appointment-related real-time updates
  appointmentCreated(appointment) {
    this.emitToAll('appointment-created', {
      type: 'appointment-created',
      appointment: {
        id: appointment._id,
        patientName: `${appointment.patient.personalInfo.firstName} ${appointment.patient.personalInfo.lastName}`,
        doctorName: `${appointment.doctor.user.profile.firstName} ${appointment.doctor.user.profile.lastName}`,
        date: appointment.scheduledDate,
        time: appointment.scheduledTime
      }
    });
  }

  appointmentUpdated(appointment) {
    this.emitToAll('appointment-updated', {
      type: 'appointment-updated',
      appointment: {
        id: appointment._id,
        status: appointment.status,
        patientName: `${appointment.patient.personalInfo.firstName} ${appointment.patient.personalInfo.lastName}`,
        doctorName: `${appointment.doctor.user.profile.firstName} ${appointment.doctor.user.profile.lastName}`
      }
    });
  }

  appointmentReminder(appointment) {
    this.emitToUser(appointment.doctor._id, 'appointment-reminder', {
      type: 'appointment-reminder',
      appointment: {
        id: appointment._id,
        patientName: `${appointment.patient.personalInfo.firstName} ${appointment.patient.personalInfo.lastName}`,
        time: appointment.scheduledTime,
        reason: appointment.reason
      }
    });
  }

  // System-wide real-time updates
  systemAlert(alert) {
    this.emitToAll('system-alert', {
      type: 'system-alert',
      severity: alert.severity || 'info',
      message: alert.message,
      category: alert.category || 'general'
    });
  }

  // Dashboard statistics updates
  dashboardStatsUpdated(stats) {
    this.emitToAll('dashboard-stats-updated', {
      type: 'dashboard-stats-updated',
      stats: stats
    });
  }

  // AI insights updates
  aiInsightsUpdated(insights) {
    this.emitToAll('ai-insights-updated', {
      type: 'ai-insights-updated',
      insights: insights
    });
  }

  // Admin activity logging
  adminActivity(adminId, action, details) {
    this.emitToAll('admin-activity', {
      type: 'admin-activity',
      adminId: adminId,
      action: action,
      details: details,
      timestamp: new Date().toISOString()
    });
  }

  // Emergency alerts
  emergencyAlert(patient, message) {
    this.emitToAll('emergency-alert', {
      type: 'emergency-alert',
      severity: 'critical',
      patient: {
        id: patient._id,
        name: `${patient.personalInfo.firstName} ${patient.personalInfo.lastName}`,
        room: patient.room || 'N/A'
      },
      message: message
    });
  }
}

module.exports = new RealTimeService();
