const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  scheduledTime: {
    type: String,
    required: true
  },
  duration: {
    type: Number,
    default: 30, // in minutes
    min: 15,
    max: 120
  },
  type: {
    type: String,
    enum: ['consultation', 'follow-up', 'emergency', 'surgery', 'checkup'],
    default: 'consultation'
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
    default: 'scheduled'
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  diagnosis: {
    type: String,
    trim: true
  },
  prescription: [{
    medication: String,
    dosage: String,
    frequency: String,
    duration: String,
    instructions: String
  }],
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: {
    type: Date
  },
  vitalSigns: {
    bloodPressure: {
      systolic: Number,
      diastolic: Number
    },
    heartRate: Number,
    temperature: Number,
    weight: Number,
    height: Number,
    oxygenSaturation: Number
  },
  labResults: [{
    testName: String,
    result: String,
    normalRange: String,
    status: {
      type: String,
      enum: ['normal', 'abnormal', 'critical']
    },
    date: {
      type: Date,
      default: Date.now
    }
  }],
  images: [{
    filename: String,
    originalName: String,
    path: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  billing: {
    consultationFee: Number,
    additionalCharges: [{
      description: String,
      amount: Number
    }],
    totalAmount: Number,
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'partial', 'cancelled'],
      default: 'pending'
    },
    insuranceClaimed: {
      type: Boolean,
      default: false
    }
  },
  reminders: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'call']
    },
    sentAt: Date,
    status: {
      type: String,
      enum: ['sent', 'delivered', 'failed']
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes for better performance
appointmentSchema.index({ patient: 1, scheduledDate: 1 });
appointmentSchema.index({ doctor: 1, scheduledDate: 1 });
appointmentSchema.index({ scheduledDate: 1, scheduledTime: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ type: 1 });

// Virtual for appointment datetime
appointmentSchema.virtual('appointmentDateTime').get(function() {
  const date = new Date(this.scheduledDate);
  const [hours, minutes] = this.scheduledTime.split(':');
  date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  return date;
});

// Virtual for end time
appointmentSchema.virtual('endTime').get(function() {
  const startTime = new Date(this.appointmentDateTime);
  startTime.setMinutes(startTime.getMinutes() + this.duration);
  return startTime;
});

// Method to check for conflicts
appointmentSchema.methods.hasConflict = async function() {
  const startTime = this.appointmentDateTime;
  const endTime = this.endTime;
  
  const conflict = await this.constructor.findOne({
    _id: { $ne: this._id },
    doctor: this.doctor,
    status: { $nin: ['cancelled', 'no-show'] },
    $or: [
      {
        scheduledDate: this.scheduledDate,
        scheduledTime: this.scheduledTime
      },
      {
        $expr: {
          $and: [
            { $eq: ['$scheduledDate', this.scheduledDate] },
            {
              $or: [
                {
                  $and: [
                    { $lte: ['$appointmentDateTime', startTime] },
                    { $gt: ['$endTime', startTime] }
                  ]
                },
                {
                  $and: [
                    { $lt: ['$appointmentDateTime', endTime] },
                    { $gte: ['$endTime', endTime] }
                  ]
                }
              ]
            }
          ]
        }
      }
    ]
  });
  
  return !!conflict;
};

// Method to calculate total billing amount
appointmentSchema.methods.calculateTotal = function() {
  let total = this.billing.consultationFee || 0;
  
  if (this.billing.additionalCharges) {
    total += this.billing.additionalCharges.reduce((sum, charge) => sum + charge.amount, 0);
  }
  
  this.billing.totalAmount = total;
  return total;
};

// Method to check if appointment is upcoming
appointmentSchema.methods.isUpcoming = function() {
  const now = new Date();
  const appointmentTime = this.appointmentDateTime;
  const timeDiff = appointmentTime.getTime() - now.getTime();
  
  // Upcoming if within next 24 hours and not started yet
  return timeDiff > 0 && timeDiff <= 24 * 60 * 60 * 1000;
};

// Method to check if appointment is overdue
appointmentSchema.methods.isOverdue = function() {
  const now = new Date();
  const appointmentTime = this.appointmentDateTime;
  
  return appointmentTime < now && this.status === 'scheduled';
};

// Pre-save middleware to calculate total amount
appointmentSchema.pre('save', function(next) {
  this.calculateTotal();
  next();
});

// Transform output
appointmentSchema.methods.toJSON = function() {
  const appointment = this.toObject();
  appointment.appointmentDateTime = this.appointmentDateTime;
  appointment.endTime = this.endTime;
  return appointment;
};

module.exports = mongoose.model('Appointment', appointmentSchema);
