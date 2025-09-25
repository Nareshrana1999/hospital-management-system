const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'user_created',
      'user_updated',
      'user_deleted',
      'user_activated',
      'user_deactivated',
      'patient_created',
      'patient_updated',
      'patient_deleted',
      'doctor_created',
      'doctor_updated',
      'doctor_deleted',
      'appointment_created',
      'appointment_updated',
      'appointment_cancelled',
      'system_settings_updated',
      'backup_created',
      'report_generated',
      'emergency_alert_handled',
      'risk_assessment_updated',
      'bulk_operation'
    ]
  },
  targetType: {
    type: String,
    enum: ['user', 'patient', 'doctor', 'appointment', 'system', 'bulk']
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'targetType'
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  category: {
    type: String,
    enum: ['user_management', 'patient_management', 'doctor_management', 'appointment_management', 'system_management', 'security', 'emergency'],
    required: true
  },
  result: {
    type: String,
    enum: ['success', 'failure', 'partial'],
    default: 'success'
  },
  errorMessage: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes for better performance
activityLogSchema.index({ admin: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });
activityLogSchema.index({ targetType: 1, targetId: 1 });
activityLogSchema.index({ category: 1, createdAt: -1 });
activityLogSchema.index({ severity: 1, createdAt: -1 });
activityLogSchema.index({ createdAt: -1 });

// Static method to log admin activity
activityLogSchema.statics.logActivity = async function(adminId, action, details, options = {}) {
  try {
    const logEntry = new this({
      admin: adminId,
      action: action,
      targetType: options.targetType,
      targetId: options.targetId,
      details: details,
      ipAddress: options.ipAddress || 'unknown',
      userAgent: options.userAgent || 'unknown',
      severity: options.severity || 'medium',
      category: options.category || 'system_management',
      result: options.result || 'success',
      errorMessage: options.errorMessage,
      metadata: options.metadata
    });

    await logEntry.save();
    return logEntry;
  } catch (error) {
    console.error('Error logging admin activity:', error);
    throw error;
  }
};

// Method to get activity summary
activityLogSchema.statics.getActivitySummary = async function(adminId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const summary = await this.aggregate([
    {
      $match: {
        admin: mongoose.Types.ObjectId(adminId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$action',
        count: { $sum: 1 },
        lastPerformed: { $max: '$createdAt' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);

  return summary;
};

// Method to get recent activities
activityLogSchema.statics.getRecentActivities = async function(limit = 50, filters = {}) {
  const query = { ...filters };
  
  const activities = await this.find(query)
    .populate('admin', 'profile.firstName profile.lastName email role')
    .populate('targetId')
    .sort({ createdAt: -1 })
    .limit(limit);

  return activities;
};

// Method to get activity statistics
activityLogSchema.statics.getActivityStats = async function(days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          category: '$category',
          severity: '$severity'
        },
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: '$_id.category',
        total: { $sum: '$count' },
        bySeverity: {
          $push: {
            severity: '$_id.severity',
            count: '$count'
          }
        }
      }
    }
  ]);

  return stats;
};

module.exports = mongoose.model('ActivityLog', activityLogSchema);
