const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  licenseNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  specialization: {
    type: String,
    required: true,
    trim: true
  },
  qualifications: [{
    degree: String,
    institution: String,
    year: Number
  }],
  experience: {
    years: {
      type: Number,
      min: 0
    },
    previousHospitals: [String]
  },
  schedule: {
    workingDays: [{
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    }],
    workingHours: {
      start: String, // Format: "09:00"
      end: String    // Format: "17:00"
    },
    breakTime: {
      start: String,
      end: String
    }
  },
  consultationFee: {
    type: Number,
    min: 0
  },
  availability: {
    type: String,
    enum: ['available', 'busy', 'unavailable'],
    default: 'available'
  },
  maxPatientsPerDay: {
    type: Number,
    default: 20
  },
  currentPatients: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient'
  }],
  ratings: {
    average: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    count: {
      type: Number,
      default: 0
    },
    reviews: [{
      patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient'
      },
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: String,
      date: {
        type: Date,
        default: Date.now
      }
    }]
  },
  bio: {
    type: String,
    maxlength: 1000
  },
  languages: [String],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
doctorSchema.index({ licenseNumber: 1 });
doctorSchema.index({ specialization: 1 });
doctorSchema.index({ availability: 1 });
doctorSchema.index({ 'ratings.average': -1 });

// Virtual for full name (from user)
doctorSchema.virtual('fullName').get(function() {
  if (this.populated('user')) {
    return `${this.user.profile.firstName} ${this.user.profile.lastName}`;
  }
  return null;
});

// Method to calculate average rating
doctorSchema.methods.calculateAverageRating = function() {
  if (this.ratings.reviews.length === 0) {
    this.ratings.average = 0;
    this.ratings.count = 0;
    return;
  }
  
  const totalRating = this.ratings.reviews.reduce((sum, review) => sum + review.rating, 0);
  this.ratings.average = totalRating / this.ratings.reviews.length;
  this.ratings.count = this.ratings.reviews.length;
};

// Method to add a review
doctorSchema.methods.addReview = function(patientId, rating, comment) {
  this.ratings.reviews.push({
    patient: patientId,
    rating: rating,
    comment: comment,
    date: new Date()
  });
  
  this.calculateAverageRating();
  return this.save();
};

// Method to check availability
doctorSchema.methods.isAvailable = function(date, time) {
  if (this.availability !== 'available') {
    return false;
  }
  
  const dayOfWeek = date.toLocaleLowerCase().substring(0, 3) + 'day';
  if (!this.schedule.workingDays.includes(dayOfWeek)) {
    return false;
  }
  
  const appointmentTime = new Date(`2000-01-01T${time}`);
  const startTime = new Date(`2000-01-01T${this.schedule.workingHours.start}`);
  const endTime = new Date(`2000-01-01T${this.schedule.workingHours.end}`);
  
  if (appointmentTime < startTime || appointmentTime >= endTime) {
    return false;
  }
  
  // Check break time
  if (this.schedule.breakTime.start && this.schedule.breakTime.end) {
    const breakStart = new Date(`2000-01-01T${this.schedule.breakTime.start}`);
    const breakEnd = new Date(`2000-01-01T${this.schedule.breakTime.end}`);
    
    if (appointmentTime >= breakStart && appointmentTime < breakEnd) {
      return false;
    }
  }
  
  return true;
};

// Method to get available time slots
doctorSchema.methods.getAvailableSlots = function(date) {
  const slots = [];
  const startHour = parseInt(this.schedule.workingHours.start.split(':')[0]);
  const endHour = parseInt(this.schedule.workingHours.end.split(':')[0]);
  
  for (let hour = startHour; hour < endHour; hour++) {
    const time = `${hour.toString().padStart(2, '0')}:00`;
    
    if (this.isAvailable(date, time)) {
      slots.push(time);
    }
  }
  
  return slots;
};

// Transform output
doctorSchema.methods.toJSON = function() {
  const doctor = this.toObject();
  if (this.populated('user')) {
    doctor.fullName = this.fullName;
  }
  return doctor;
};

module.exports = mongoose.model('Doctor', doctorSchema);
