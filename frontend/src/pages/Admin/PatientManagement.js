import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Alert,
  Snackbar,
  Tooltip,
  Avatar,
  Badge,
  InputAdornment,
  Autocomplete,
  Fab,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  LinearProgress,
  Pagination,
  FormControlLabel,
  Switch,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Download as DownloadIcon,
  Upload as UploadIcon,
  Print as PrintIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Person as PersonIcon,
  LocalHospital as HospitalIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Visibility as ViewIcon,
  Assignment as AssignmentIcon,
  Timeline as TimelineIcon,
  ExpandMore as ExpandMoreIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  MoreVert as MoreVertIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import axios from 'axios';

const PatientManagement = () => {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  
  // State management
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    gender: '',
    riskLevel: '',
    ageMin: '',
    ageMax: '',
    assignedDoctorId: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogType, setDialogType] = useState('create');
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState(0);
  const [statistics, setStatistics] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [openSpeedDial, setOpenSpeedDial] = useState(false);
  const [bulkActions, setBulkActions] = useState([]);
  const [selectedPatients, setSelectedPatients] = useState([]);

  // Real-time updates
  useEffect(() => {
    if (socket && connected) {
      socket.on('patient-created', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'success',
          message: `New patient registered: ${data.patient.name}`
        }]);
        fetchPatients();
        fetchStatistics();
      });

      socket.on('patient-updated', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'info',
          message: `Patient updated: ${data.patient.name}`
        }]);
        fetchPatients();
        fetchStatistics();
      });

      socket.on('patient-risk-alert', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'warning',
          message: `High risk patient: ${data.patient.name} (Risk: ${data.patient.riskLevel})`
        }]);
        fetchPatients();
        fetchStatistics();
      });

      return () => {
        socket.off('patient-created');
        socket.off('patient-updated');
        socket.off('patient-risk-alert');
      };
    }
  }, [socket, connected]);

  // Auto-remove alerts
  useEffect(() => {
    const timer = setTimeout(() => {
      setAlerts(prev => prev.slice(1));
    }, 5000);
    return () => clearTimeout(timer);
  }, [alerts]);

  useEffect(() => {
    fetchPatients();
    fetchStatistics();
    fetchDoctors();
  }, [pagination.page, searchTerm, filters]);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...filters
      };

      const response = await axios.get('/api/patients', { params });
      setPatients(response.data.patients);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching patients:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await axios.get('/api/patients/stats/overview');
      setStatistics(response.data.stats);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await axios.get('/api/doctors');
      setDoctors(response.data.doctors);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const handleCreatePatient = async () => {
    setLoading(true);
    try {
      await axios.post('/api/patients', formData);
      setOpenDialog(false);
      setFormData({});
      setErrors({});
      fetchPatients();
      fetchStatistics();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePatient = async () => {
    setLoading(true);
    try {
      await axios.put(`/api/patients/${selectedPatient.id}`, formData);
      setOpenDialog(false);
      setFormData({});
      setErrors({});
      setSelectedPatient(null);
      fetchPatients();
      fetchStatistics();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePatient = async (patientId) => {
    if (window.confirm('Are you sure you want to delete this patient?')) {
      try {
        await axios.delete(`/api/patients/${patientId}`);
        fetchPatients();
        fetchStatistics();
      } catch (error) {
        console.error('Error deleting patient:', error);
      }
    }
  };

  const handleAssignDoctor = async (patientId, doctorId) => {
    try {
      await axios.post(`/api/patients/${patientId}/assign-doctor`, { doctorId });
      fetchPatients();
    } catch (error) {
      console.error('Error assigning doctor:', error);
    }
  };

  const handleCalculateRisk = async (patientId) => {
    try {
      await axios.post(`/api/patients/${patientId}/risk-assessment`);
      fetchPatients();
      fetchStatistics();
    } catch (error) {
      console.error('Error calculating risk:', error);
    }
  };

  const openCreateDialog = () => {
    setDialogType('create');
    setFormData({});
    setErrors({});
    setSelectedPatient(null);
    setOpenDialog(true);
  };

  const openEditDialog = (patient) => {
    setDialogType('edit');
    setFormData(patient);
    setErrors({});
    setSelectedPatient(patient);
    setOpenDialog(true);
  };

  const openViewDialog = (patient) => {
    setDialogType('view');
    setFormData(patient);
    setSelectedPatient(patient);
    setOpenDialog(true);
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'deceased': return 'error';
      case 'archived': return 'warning';
      default: return 'default';
    }
  };

  const StatCard = ({ title, value, icon, color, trend }) => (
    <Card>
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

  const speedDialActions = [
    { icon: <AddIcon />, name: 'Add Patient', action: openCreateDialog },
    { icon: <UploadIcon />, name: 'Import Patients', action: () => console.log('Import') },
    { icon: <DownloadIcon />, name: 'Export Data', action: () => console.log('Export') },
    { icon: <PrintIcon />, name: 'Print Report', action: () => console.log('Print') },
  ];

  const mockRiskData = [
    { name: 'Low Risk', value: statistics.lowRiskPatients || 0, color: '#4caf50' },
    { name: 'Medium Risk', value: statistics.mediumRiskPatients || 0, color: '#ff9800' },
    { name: 'High Risk', value: statistics.highRiskPatients || 0, color: '#f44336' },
    { name: 'Critical Risk', value: statistics.criticalRiskPatients || 0, color: '#9c27b0' },
  ];

  const mockAgeData = [
    { name: 'Pediatric', value: statistics.pediatricPatients || 0 },
    { name: 'Adult', value: statistics.adultPatients || 0 },
    { name: 'Senior', value: statistics.seniorPatients || 0 },
  ];

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Alerts */}
        {alerts.map((alert) => (
          <Snackbar
            key={alert.id}
            open={true}
            autoHideDuration={5000}
            onClose={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}
          >
            <Alert severity={alert.type} onClose={() => setAlerts(prev => prev.filter(a => a.id !== alert.id))}>
              {alert.message}
            </Alert>
          </Snackbar>
        ))}

        <Typography variant="h4" gutterBottom>
          Patient Management
        </Typography>
        <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
          Comprehensive patient registration, management, and monitoring
        </Typography>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Patients"
              value={statistics.totalPatients || 0}
              icon={<PersonIcon />}
              color="primary.main"
              trend="All registered patients"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Active Patients"
              value={statistics.activePatients || 0}
              icon={<CheckCircleIcon />}
              color="success.main"
              trend="Currently active"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="High Risk"
              value={statistics.highRiskPatients || 0}
              icon={<WarningIcon />}
              color="error.main"
              trend="Requires attention"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Recent Registrations"
              value={statistics.recentRegistrations || 0}
              icon={<HospitalIcon />}
              color="info.main"
              trend="Last 30 days"
            />
          </Grid>
        </Grid>

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
            <Tab label="Patient List" />
            <Tab label="Analytics" />
            <Tab label="Risk Assessment" />
            <Tab label="Reports" />
          </Tabs>
        </Paper>

        {activeTab === 0 && (
          <>
            {/* Search and Filters */}
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Search Patients"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <FormControl fullWidth>
                      <InputLabel>Status</InputLabel>
                      <Select
                        value={filters.status}
                        onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="active">Active</MenuItem>
                        <MenuItem value="inactive">Inactive</MenuItem>
                        <MenuItem value="deceased">Deceased</MenuItem>
                        <MenuItem value="archived">Archived</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <FormControl fullWidth>
                      <InputLabel>Risk Level</InputLabel>
                      <Select
                        value={filters.riskLevel}
                        onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="low">Low</MenuItem>
                        <MenuItem value="medium">Medium</MenuItem>
                        <MenuItem value="high">High</MenuItem>
                        <MenuItem value="critical">Critical</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <FormControl fullWidth>
                      <InputLabel>Gender</InputLabel>
                      <Select
                        value={filters.gender}
                        onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="male">Male</MenuItem>
                        <MenuItem value="female">Female</MenuItem>
                        <MenuItem value="other">Other</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <Button
                      variant="outlined"
                      startIcon={<FilterIcon />}
                      onClick={() => setFilters({})}
                    >
                      Clear Filters
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Patient Table */}
            <Card>
              <CardContent>
                {loading && <LinearProgress sx={{ mb: 2 }} />}
                
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Patient</TableCell>
                        <TableCell>MRN</TableCell>
                        <TableCell>Age</TableCell>
                        <TableCell>Gender</TableCell>
                        <TableCell>Risk Level</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Assigned Doctor</TableCell>
                        <TableCell>Last Visit</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {patients.map((patient) => (
                        <TableRow key={patient.id}>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Avatar sx={{ mr: 2 }}>
                                {patient.firstName?.charAt(0)}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" fontWeight="medium">
                                  {patient.firstName} {patient.lastName}
                                </Typography>
                                <Typography variant="caption" color="textSecondary">
                                  {patient.email}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell>{patient.mrn}</TableCell>
                          <TableCell>{patient.age}</TableCell>
                          <TableCell>
                            <Chip
                              label={patient.gender}
                              size="small"
                              color={patient.gender === 'female' ? 'secondary' : 'primary'}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={patient.riskLevel}
                              size="small"
                              color={getRiskColor(patient.riskLevel)}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={patient.status}
                              size="small"
                              color={getStatusColor(patient.status)}
                            />
                          </TableCell>
                          <TableCell>
                            {patient.assignedDoctor ? (
                              <Typography variant="body2">
                                Dr. {patient.assignedDoctor.firstName} {patient.assignedDoctor.lastName}
                              </Typography>
                            ) : (
                              <Typography variant="body2" color="textSecondary">
                                Unassigned
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            {patient.lastVisitDate ? 
                              new Date(patient.lastVisitDate).toLocaleDateString() : 
                              'Never'
                            }
                          </TableCell>
                          <TableCell>
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => openViewDialog(patient)}>
                                <ViewIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit Patient">
                              <IconButton size="small" onClick={() => openEditDialog(patient)}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Calculate Risk">
                              <IconButton size="small" onClick={() => handleCalculateRisk(patient.id)}>
                                <TimelineIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Patient">
                              <IconButton 
                                size="small" 
                                color="error"
                                onClick={() => handleDeletePatient(patient.id)}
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

                {/* Pagination */}
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                  <Pagination
                    count={pagination.pages}
                    page={pagination.page}
                    onChange={(e, page) => setPagination({ ...pagination, page })}
                    color="primary"
                  />
                </Box>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === 1 && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Risk Level Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={mockRiskData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {mockRiskData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Age Group Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={mockAgeData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <RechartsTooltip />
                      <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* Create/Edit Patient Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            {dialogType === 'create' ? 'Register New Patient' : 
             dialogType === 'edit' ? 'Edit Patient' : 'Patient Details'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={formData.firstName || ''}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  error={!!errors.firstName}
                  helperText={errors.firstName}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={formData.lastName || ''}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  error={!!errors.lastName}
                  helperText={errors.lastName}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="Date of Birth"
                  value={formData.dateOfBirth ? new Date(formData.dateOfBirth) : null}
                  onChange={(date) => setFormData({ ...formData, dateOfBirth: date?.toISOString().split('T')[0] })}
                  disabled={dialogType === 'view'}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Gender</InputLabel>
                  <Select
                    value={formData.gender || ''}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    disabled={dialogType === 'view'}
                  >
                    <MenuItem value="male">Male</MenuItem>
                    <MenuItem value="female">Female</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                    <MenuItem value="unknown">Unknown</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  error={!!errors.phone}
                  helperText={errors.phone}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  error={!!errors.email}
                  helperText={errors.email}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="SSN"
                  value={formData.ssn || ''}
                  onChange={(e) => setFormData({ ...formData, ssn: e.target.value })}
                  error={!!errors.ssn}
                  helperText={errors.ssn}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Assigned Doctor</InputLabel>
                  <Select
                    value={formData.assignedDoctorId || ''}
                    onChange={(e) => setFormData({ ...formData, assignedDoctorId: e.target.value })}
                    disabled={dialogType === 'view'}
                  >
                    <MenuItem value="">Unassigned</MenuItem>
                    {doctors.map((doctor) => (
                      <MenuItem key={doctor.id} value={doctor.id}>
                        Dr. {doctor.firstName} {doctor.lastName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>
              {dialogType === 'view' ? 'Close' : 'Cancel'}
            </Button>
            {dialogType !== 'view' && (
              <Button
                onClick={dialogType === 'create' ? handleCreatePatient : handleUpdatePatient}
                variant="contained"
                disabled={loading}
              >
                {loading ? 'Saving...' : dialogType === 'create' ? 'Create Patient' : 'Update Patient'}
              </Button>
            )}
          </DialogActions>
        </Dialog>

        {/* Speed Dial */}
        <SpeedDial
          ariaLabel="Patient management actions"
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
          icon={<SpeedDialIcon />}
          onClose={() => setOpenSpeedDial(false)}
          onOpen={() => setOpenSpeedDial(true)}
          open={openSpeedDial}
        >
          {speedDialActions.map((action) => (
            <SpeedDialAction
              key={action.name}
              icon={action.icon}
              tooltipTitle={action.name}
              onClick={action.action}
            />
          ))}
        </SpeedDial>
      </Box>
    </LocalizationProvider>
  );
};

export default PatientManagement;
