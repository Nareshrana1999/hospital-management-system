// MongoDB initialization script
db = db.getSiblingDB('healthcare');

// Create collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'password', 'role', 'profile'],
      properties: {
        email: {
          bsonType: 'string',
          pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        },
        role: {
          enum: ['admin', 'doctor', 'nurse', 'receptionist']
        },
        isActive: {
          bsonType: 'bool'
        }
      }
    }
  }
});

db.createCollection('patients', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['personalInfo', 'medicalInfo'],
      properties: {
        'personalInfo.ssn': {
          bsonType: 'string',
          pattern: '^[0-9]{3}-[0-9]{2}-[0-9]{4}$'
        },
        'personalInfo.gender': {
          enum: ['male', 'female', 'other']
        },
        status: {
          enum: ['active', 'inactive', 'deceased']
        }
      }
    }
  }
});

db.createCollection('doctors');
db.createCollection('appointments');

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ role: 1 });

db.patients.createIndex({ 'personalInfo.ssn': 1 }, { unique: true });
db.patients.createIndex({ 'personalInfo.email': 1 });
db.patients.createIndex({ assignedDoctor: 1 });
db.patients.createIndex({ status: 1 });

db.doctors.createIndex({ licenseNumber: 1 }, { unique: true });
db.doctors.createIndex({ specialization: 1 });
db.doctors.createIndex({ availability: 1 });

db.appointments.createIndex({ patient: 1, scheduledDate: 1 });
db.appointments.createIndex({ doctor: 1, scheduledDate: 1 });
db.appointments.createIndex({ status: 1 });

// Create default admin user
db.users.insertOne({
  email: 'admin@hospital.com',
  password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2a', // admin123
  role: 'admin',
  profile: {
    firstName: 'System',
    lastName: 'Administrator',
    phone: '+1-555-0123'
  },
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
});

// Create default doctor user
db.users.insertOne({
  email: 'doctor@hospital.com',
  password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2a', // doctor123
  role: 'doctor',
  profile: {
    firstName: 'John',
    lastName: 'Smith',
    phone: '+1-555-0124'
  },
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
});

print('Database initialized successfully');
