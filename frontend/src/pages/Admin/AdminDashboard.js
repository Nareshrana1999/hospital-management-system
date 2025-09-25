import React, { useState, useEffect } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Avatar,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  People as PeopleIcon,
  LocalHospital as DoctorIcon,
  Event as EventIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  History as HistoryIcon,
  Security as SecurityIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import axios from 'axios';

const AdminDashboard = () => {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [activeTab, setActiveTab] = useState(0);
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [patients, setPatients] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogType, setDialogType] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState([]);

  // Real-time data updates
  useEffect(() => {
    if (socket && connected) {
      // Listen for real-time updates
      socket.on('dashboard-stats-updated', (data) => {
        setStats(data.stats);
      });

      socket.on('user-created', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'success',
          message: `New ${data.user.role} created: ${data.user.name}`
        }]);
        fetchUsers();
      });

      socket.on('patient-created', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'info',
          message: `New patient registered: ${data.patient.name}`
        }]);
        fetchPatients();
      });

      socket.on('admin-activity', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'info',
          message: `Admin activity: ${data.action}`
        }]);
        fetchActivityLogs();
      });

      socket.on('patient-risk-alert', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'warning',
          message: `High risk patient: ${data.patient.name} (Risk: ${data.patient.riskLevel})`
        }]);
      });

      return () => {
        socket.off('dashboard-stats-updated');
        socket.off('user-created');
        socket.off('patient-created');
        socket.off('admin-activity');
        socket.off('patient-risk-alert');
      };
    }
  }, [socket, connected]);

  // Auto-remove alerts after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setAlerts(prev => prev.slice(1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [alerts]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, usersRes, patientsRes, logsRes] = await Promise.all([
        axios.get('/api/admin/dashboard'),
        axios.get('/api/admin/users?limit=10'),
        axios.get('/api/patients?limit=10'),
        axios.get('/api/admin/activity-logs?limit=10')
      ]);

      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
      setPatients(patientsRes.data.patients);
      setActivityLogs(logsRes.data.logs);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/admin/users?limit=10');
      setUsers(response.data.users);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await axios.get('/api/patients?limit=10');
      setPatients(response.data.patients);
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchActivityLogs = async () => {
    try {
      const response = await axios.get('/api/admin/activity-logs?limit=10');
      setActivityLogs(response.data.logs);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
    }
  };

  const handleCreateUser = async () => {
    setLoading(true);
    try {
      await axios.post('/api/admin/users', formData);
      setOpenDialog(false);
      setFormData({});
      fetchUsers();
    } catch (error) {
      console.error('Error creating user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePatient = async () => {
    setLoading(true);
    try {
      await axios.post('/api/admin/patients', formData);
      setOpenDialog(false);
      setFormData({});
      fetchPatients();
    } catch (error) {
      console.error('Error creating patient:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateUser = async (userId) => {
    if (window.confirm('Are you sure you want to deactivate this user?')) {
      try {
        await axios.delete(`/api/admin/users/${userId}`);
        fetchUsers();
      } catch (error) {
        console.error('Error deactivating user:', error);
      }
    }
  };

  const openCreateDialog = (type) => {
    setDialogType(type);
    setFormData({});
    setOpenDialog(true);
  };

  const StatCard = ({ title, value, icon, color, trend, onClick }) => (
    <Card sx={{ height: '100%', cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography color="textSecondary" gutterBottom variant="h6">
              {title}
            </Typography>
            <Typography variant="h4" component="div" color={color}>
              {value}
            </Typography>
            {trend && (
              <Typography variant="body2" color="textSecondary">
                {trend}
              </Typography>
            )}
          </Box>
          <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );

  const ActivityLogRow = ({ log }) => (
    <TableRow>
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Avatar sx={{ width: 32, height: 32, mr: 1 }}>
            {log.admin?.profile?.firstName?.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="body2">
              {log.admin?.profile?.firstName} {log.admin?.profile?.lastName}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {log.admin?.email}
            </Typography>
          </Box>
        </Box>
      </TableCell>
      <TableCell>
        <Chip
          label={log.action.replace(/_/g, ' ')}
          size="small"
          color={log.severity === 'high' ? 'error' : log.severity === 'medium' ? 'warning' : 'default'}
        />
      </TableCell>
      <TableCell>
        <Typography variant="body2">
          {log.details?.name || log.details?.email || 'System'}
        </Typography>
      </TableCell>
      <TableCell>
        <Typography variant="caption">
          {new Date(log.createdAt).toLocaleString()}
        </Typography>
      </TableCell>
      <TableCell>
        <Chip
          label={log.result}
          size="small"
          color={log.result === 'success' ? 'success' : 'error'}
        />
      </TableCell>
    </TableRow>
  );

  const mockTrends = [
    { name: 'Mon', users: 45, patients: 120 },
    { name: 'Tue', users: 52, patients: 135 },
    { name: 'Wed', users: 48, patients: 128 },
    { name: 'Thu', users: 61, patients: 142 },
    { name: 'Fri', users: 55, patients: 138 },
    { name: 'Sat', users: 35, patients: 95 },
    { name: 'Sun', users: 28, patients: 78 },
  ];

  const mockRiskDistribution = [
    { name: 'Low Risk', value: stats.highRiskPatients ? stats.totalPatients - stats.highRiskPatients - 120 : 335, color: '#4caf50' },
    { name: 'Medium Risk', value: 120, color: '#ff9800' },
    { name: 'High Risk', value: stats.highRiskPatients || 45, color: '#f44336' },
  ];

  return (
    <Box>
      {/* Real-time Alerts */}
      {alerts.length > 0 && (
        <Box sx={{ mb: 2 }}>
          {alerts.map((alert) => (
            <Alert
              key={alert.id}
              severity={alert.type}
              sx={{ mb: 1 }}
              onClose={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
            >
              {alert.message}
            </Alert>
          ))}
        </Box>
      )}

      <Typography variant="h4" gutterBottom>
        Admin Dashboard
      </Typography>
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Complete hospital management and control panel
      </Typography>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Users"
            value={stats.totalUsers || 0}
            icon={<PeopleIcon />}
            color="primary.main"
            trend={`${stats.activeUsers || 0} active`}
            onClick={() => setActiveTab(1)}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Patients"
            value={stats.totalPatients || 0}
            icon={<PeopleIcon />}
            color="success.main"
            trend="All registered"
            onClick={() => setActiveTab(2)}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Doctors"
            value={stats.totalDoctors || 0}
            icon={<DoctorIcon />}
            color="info.main"
            trend="Available for appointments"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="High Risk Patients"
            value={stats.highRiskPatients || 0}
            icon={<WarningIcon />}
            color="error.main"
            trend="Requires attention"
          />
        </Grid>
      </Grid>

      {/* Tabs for different admin functions */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab icon={<AssessmentIcon />} label="Overview" />
          <Tab icon={<PeopleIcon />} label="User Management" />
          <Tab icon={<PeopleIcon />} label="Patient Management" />
          <Tab icon={<HistoryIcon />} label="Activity Logs" />
          <Tab icon={<SecurityIcon />} label="System Control" />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Grid container spacing={3}>
          {/* Trends Chart */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, height: 400 }}>
              <Typography variant="h6" gutterBottom>
                Weekly Activity Trends
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip />
                  <Line type="monotone" dataKey="users" stroke="#1976d2" strokeWidth={2} />
                  <Line type="monotone" dataKey="patients" stroke="#4caf50" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>

          {/* Risk Distribution */}
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, height: 400 }}>
              <Typography variant="h6" gutterBottom>
                Patient Risk Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={mockRiskDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {mockRiskDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </Paper>
          </Grid>
        </Grid>
      )}

      {activeTab === 1 && (
        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">User Management</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openCreateDialog('user')}
            >
              Create User
            </Button>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last Login</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell>
                      {user.profile.firstName} {user.profile.lastName}
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Chip label={user.role} size="small" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={user.isActive ? 'Active' : 'Inactive'}
                        size="small"
                        color={user.isActive ? 'success' : 'error'}
                      />
                    </TableCell>
                    <TableCell>
                      {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="View Details">
                        <IconButton size="small">
                          <ViewIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit User">
                        <IconButton size="small">
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Deactivate">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeactivateUser(user._id)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {activeTab === 2 && (
        <Paper sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Patient Management</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openCreateDialog('patient')}
            >
              Register Patient
            </Button>
          </Box>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>SSN</TableCell>
                  <TableCell>Age</TableCell>
                  <TableCell>Risk Level</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.map((patient) => (
                  <TableRow key={patient._id}>
                    <TableCell>
                      {patient.personalInfo.firstName} {patient.personalInfo.lastName}
                    </TableCell>
                    <TableCell>{patient.personalInfo.ssn}</TableCell>
                    <TableCell>{patient.age}</TableCell>
                    <TableCell>
                      <Chip
                        label={patient.riskFactors?.readmissionRisk?.level || 'Unknown'}
                        size="small"
                        color={
                          patient.riskFactors?.readmissionRisk?.level === 'high' ? 'error' :
                          patient.riskFactors?.readmissionRisk?.level === 'medium' ? 'warning' : 'success'
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={patient.status}
                        size="small"
                        color={patient.status === 'active' ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="View Details">
                        <IconButton size="small">
                          <ViewIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Patient">
                        <IconButton size="small">
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {activeTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Recent Admin Activities
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Admin</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Target</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Result</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activityLogs.map((log) => (
                  <ActivityLogRow key={log._id} log={log} />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Create User/Patient Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {dialogType === 'user' ? 'Create New User' : 'Register New Patient'}
        </DialogTitle>
        <DialogContent>
          {dialogType === 'user' ? (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={formData.firstName || ''}
                  onChange={(e) => setFormData({ ...formData, profile: { ...formData.profile, firstName: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={formData.lastName || ''}
                  onChange={(e) => setFormData({ ...formData, profile: { ...formData.profile, lastName: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Password"
                  type="password"
                  value={formData.password || ''}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select
                    value={formData.role || ''}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  >
                    <MenuItem value="doctor">Doctor</MenuItem>
                    <MenuItem value="nurse">Nurse</MenuItem>
                    <MenuItem value="receptionist">Receptionist</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, profile: { ...formData.profile, phone: e.target.value } })}
                />
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={formData.firstName || ''}
                  onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, firstName: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={formData.lastName || ''}
                  onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, lastName: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="SSN"
                  value={formData.ssn || ''}
                  onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, ssn: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Date of Birth"
                  type="date"
                  InputLabelProps={{ shrink: true }}
                  value={formData.dateOfBirth || ''}
                  onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, dateOfBirth: e.target.value } })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Gender</InputLabel>
                  <Select
                    value={formData.gender || ''}
                    onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, gender: e.target.value } })}
                  >
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, personalInfo: { ...formData.personalInfo, phone: e.target.value } })}
                />
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button
            onClick={dialogType === 'user' ? handleCreateUser : handleCreatePatient}
            variant="contained"
            disabled={loading}
          >
            {loading ? 'Creating...' : dialogType === 'user' ? 'Create User' : 'Register Patient'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminDashboard;
