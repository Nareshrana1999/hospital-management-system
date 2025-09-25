import axios from 'axios';

class RealTimeService {
  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    this.socket = null;
    this.listeners = new Map();
  }

  // Initialize socket connection
  initializeSocket(socket) {
    this.socket = socket;
    this.setupSocketListeners();
  }

  // Setup socket event listeners
  setupSocketListeners() {
    if (!this.socket) return;

    // Dashboard updates
    this.socket.on('dashboard-stats-updated', (data) => {
      this.emit('dashboard-stats-updated', data);
    });

    // User management updates
    this.socket.on('user-created', (data) => {
      this.emit('user-created', data);
    });

    this.socket.on('user-updated', (data) => {
      this.emit('user-updated', data);
    });

    this.socket.on('user-deactivated', (data) => {
      this.emit('user-deactivated', data);
    });

    // Patient management updates
    this.socket.on('patient-created', (data) => {
      this.emit('patient-created', data);
    });

    this.socket.on('patient-updated', (data) => {
      this.emit('patient-updated', data);
    });

    this.socket.on('patient-risk-alert', (data) => {
      this.emit('patient-risk-alert', data);
    });

    // Appointment updates
    this.socket.on('appointment-created', (data) => {
      this.emit('appointment-created', data);
    });

    this.socket.on('appointment-updated', (data) => {
      this.emit('appointment-updated', data);
    });

    this.socket.on('appointment-reminder', (data) => {
      this.emit('appointment-reminder', data);
    });

    // Doctor updates
    this.socket.on('doctor-created', (data) => {
      this.emit('doctor-created', data);
    });

    this.socket.on('doctor-updated', (data) => {
      this.emit('doctor-updated', data);
    });

    // System alerts
    this.socket.on('system-alert', (data) => {
      this.emit('system-alert', data);
    });

    this.socket.on('emergency-alert', (data) => {
      this.emit('emergency-alert', data);
    });

    // Admin activity
    this.socket.on('admin-activity', (data) => {
      this.emit('admin-activity', data);
    });

    // AI insights
    this.socket.on('ai-insights-updated', (data) => {
      this.emit('ai-insights-updated', data);
    });
  }

  // Event emitter functionality
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // API methods for real-time data
  async getRealTimeStats() {
    try {
      const response = await axios.get(`${this.baseURL}/api/admin/dashboard`);
      return response.data.stats;
    } catch (error) {
      console.error('Error fetching real-time stats:', error);
      throw error;
    }
  }

  async getRealTimePatients() {
    try {
      const response = await axios.get(`${this.baseURL}/api/patients?limit=50`);
      return response.data.patients;
    } catch (error) {
      console.error('Error fetching real-time patients:', error);
      throw error;
    }
  }

  async getRealTimeAppointments() {
    try {
      const response = await axios.get(`${this.baseURL}/api/appointments?limit=50`);
      return response.data.appointments;
    } catch (error) {
      console.error('Error fetching real-time appointments:', error);
      throw error;
    }
  }

  async getRealTimeActivityLogs() {
    try {
      const response = await axios.get(`${this.baseURL}/api/admin/activity-logs?limit=20`);
      return response.data.logs;
    } catch (error) {
      console.error('Error fetching real-time activity logs:', error);
      throw error;
    }
  }

  // Subscribe to specific rooms for targeted updates
  joinRoom(room) {
    if (this.socket) {
      this.socket.emit('join-room', room);
    }
  }

  leaveRoom(room) {
    if (this.socket) {
      this.socket.emit('leave-room', room);
    }
  }

  // Emit custom events
  emitEvent(event, data) {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  // Get connection status
  isConnected() {
    return this.socket && this.socket.connected;
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }
}

// Create singleton instance
const realTimeService = new RealTimeService();

export default realTimeService;
