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
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  LinearProgress,
  Pagination,
  Autocomplete,
  Fab,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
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
  AdminPanelSettings as AdminIcon,
  LocalHospital as DoctorIcon,
  MedicalServices as NurseIcon,
  Receipt as ReceptionistIcon,
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Visibility as ViewIcon,
  Lock as LockIcon,
  LockOpen as UnlockIcon,
  Key as KeyIcon,
  Timeline as TimelineIcon,
  ExpandMore as ExpandMoreIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  MoreVert as MoreVertIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  History as HistoryIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import axios from 'axios';

const UserManagement = () => {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  
  // State management
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    role: '',
    status: '',
    emailVerified: '',
    mfaEnabled: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogType, setDialogType] = useState('create');
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState(0);
  const [statistics, setStatistics] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [openSpeedDial, setOpenSpeedDial] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  // Real-time updates
  useEffect(() => {
    if (socket && connected) {
      socket.on('user-created', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'success',
          message: `New user created: ${data.user.name} (${data.user.role})`
        }]);
        fetchUsers();
        fetchStatistics();
      });

      socket.on('user-updated', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'info',
          message: `User updated: ${data.user.name}`
        }]);
        fetchUsers();
        fetchStatistics();
      });

      socket.on('user-deactivated', (data) => {
        setAlerts(prev => [...prev, {
          id: Date.now(),
          type: 'warning',
          message: `User deactivated: ${data.user.name}`
        }]);
        fetchUsers();
        fetchStatistics();
      });

      return () => {
        socket.off('user-created');
        socket.off('user-updated');
        socket.off('user-deactivated');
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
    fetchUsers();
    fetchRoles();
    fetchStatistics();
    fetchActivityLogs();
  }, [pagination.page, searchTerm, filters]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...filters
      };

      const response = await axios.get('/api/admin/users', { params });
      setUsers(response.data.users);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await axios.get('/api/roles');
      setRoles(response.data.roles);
    } catch (error) {
      console.error('Error fetching roles:', error);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await axios.get('/api/admin/dashboard');
      setStatistics(response.data.stats);
    } catch (error) {
      console.error('Error fetching statistics:', error);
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
      setErrors({});
      fetchUsers();
      fetchStatistics();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async () => {
    setLoading(true);
    try {
      await axios.put(`/api/admin/users/${selectedUser.id}`, formData);
      setOpenDialog(false);
      setFormData({});
      setErrors({});
      setSelectedUser(null);
      fetchUsers();
      fetchStatistics();
    } catch (error) {
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateUser = async (userId) => {
    if (window.confirm('Are you sure you want to deactivate this user?')) {
      try {
        await axios.delete(`/api/admin/users/${userId}`);
        fetchUsers();
        fetchStatistics();
      } catch (error) {
        console.error('Error deactivating user:', error);
      }
    }
  };

  const handleActivateUser = async (userId) => {
    try {
      await axios.put(`/api/admin/users/${userId}`, { isActive: true });
      fetchUsers();
      fetchStatistics();
    } catch (error) {
      console.error('Error activating user:', error);
    }
  };

  const handleResetPassword = async (userId) => {
    try {
      await axios.post(`/api/admin/users/${userId}/reset-password`);
      setAlerts(prev => [...prev, {
        id: Date.now(),
        type: 'success',
        message: 'Password reset email sent'
      }]);
    } catch (error) {
      console.error('Error resetting password:', error);
    }
  };

  const openCreateDialog = () => {
    setDialogType('create');
    setFormData({});
    setErrors({});
    setSelectedUser(null);
    setOpenDialog(true);
  };

  const openEditDialog = (user) => {
    setDialogType('edit');
    setFormData(user);
    setErrors({});
    setSelectedUser(user);
    setOpenDialog(true);
  };

  const openViewDialog = (user) => {
    setDialogType('view');
    setFormData(user);
    setSelectedUser(user);
    setOpenDialog(true);
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return <AdminIcon />;
      case 'doctor': return <DoctorIcon />;
      case 'nurse': return <NurseIcon />;
      case 'receptionist': return <ReceptionistIcon />;
      default: return <PersonIcon />;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'error';
      case 'doctor': return 'primary';
      case 'nurse': return 'secondary';
      case 'receptionist': return 'info';
      default: return 'default';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'locked': return 'error';
      case 'pending': return 'warning';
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
    { icon: <AddIcon />, name: 'Add User', action: openCreateDialog },
    { icon: <UploadIcon />, name: 'Import Users', action: () => console.log('Import') },
    { icon: <DownloadIcon />, name: 'Export Data', action: () => console.log('Export') },
    { icon: <PrintIcon />, name: 'Print Report', action: () => console.log('Print') },
  ];

  const mockRoleData = [
    { name: 'Admin', value: statistics.adminUsers || 0, color: '#f44336' },
    { name: 'Doctor', value: statistics.doctorUsers || 0, color: '#2196f3' },
    { name: 'Nurse', value: statistics.nurseUsers || 0, color: '#9c27b0' },
    { name: 'Receptionist', value: statistics.receptionistUsers || 0, color: '#00bcd4' },
  ];

  const mockStatusData = [
    { name: 'Active', value: statistics.activeUsers || 0 },
    { name: 'Inactive', value: statistics.inactiveUsers || 0 },
    { name: 'Locked', value: statistics.lockedUsers || 0 },
    { name: 'Pending', value: statistics.pendingUsers || 0 },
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
          User Management
        </Typography>
        <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
          Manage hospital staff accounts, roles, and permissions
        </Typography>

        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Total Users"
              value={statistics.totalUsers || 0}
              icon={<PersonIcon />}
              color="primary.main"
              trend="All registered users"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Active Users"
              value={statistics.activeUsers || 0}
              icon={<CheckCircleIcon />}
              color="success.main"
              trend="Currently active"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Locked Users"
              value={statistics.lockedUsers || 0}
              icon={<LockIcon />}
              color="error.main"
              trend="Requires attention"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Recent Activity"
              value={statistics.recentActivities || 0}
              icon={<TimelineIcon />}
              color="info.main"
              trend="Last 24 hours"
            />
          </Grid>
        </Grid>

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
            <Tab label="User List" />
            <Tab label="Role Management" />
            <Tab label="Analytics" />
            <Tab label="Activity Logs" />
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
                      label="Search Users"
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
                      <InputLabel>Role</InputLabel>
                      <Select
                        value={filters.role}
                        onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="admin">Admin</MenuItem>
                        <MenuItem value="doctor">Doctor</MenuItem>
                        <MenuItem value="nurse">Nurse</MenuItem>
                        <MenuItem value="receptionist">Receptionist</MenuItem>
                      </Select>
                    </FormControl>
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
                        <MenuItem value="locked">Locked</MenuItem>
                        <MenuItem value="pending">Pending</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <FormControl fullWidth>
                      <InputLabel>Email Verified</InputLabel>
                      <Select
                        value={filters.emailVerified}
                        onChange={(e) => setFilters({ ...filters, emailVerified: e.target.value })}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="true">Verified</MenuItem>
                        <MenuItem value="false">Unverified</MenuItem>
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

            {/* User Table */}
            <Card>
              <CardContent>
                {loading && <LinearProgress sx={{ mb: 2 }} />}
                
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Role</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Email Verified</TableCell>
                        <TableCell>MFA Enabled</TableCell>
                        <TableCell>Last Login</TableCell>
                        <TableCell>Created</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Avatar sx={{ mr: 2 }}>
                                {user.profile?.firstName?.charAt(0)}
                              </Avatar>
                              <Box>
                                <Typography variant="body2" fontWeight="medium">
                                  {user.profile?.firstName} {user.profile?.lastName}
                                </Typography>
                                <Typography variant="caption" color="textSecondary">
                                  {user.email}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              icon={getRoleIcon(user.role)}
                              label={user.role}
                              size="small"
                              color={getRoleColor(user.role)}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={user.isActive ? 'Active' : 'Inactive'}
                              size="small"
                              color={getStatusColor(user.isActive ? 'active' : 'inactive')}
                            />
                          </TableCell>
                          <TableCell>
                            {user.emailVerified ? (
                              <CheckCircleIcon color="success" />
                            ) : (
                              <CancelIcon color="error" />
                            )}
                          </TableCell>
                          <TableCell>
                            {user.mfaEnabled ? (
                              <CheckCircleIcon color="success" />
                            ) : (
                              <CancelIcon color="error" />
                            )}
                          </TableCell>
                          <TableCell>
                            {user.lastLogin ? 
                              new Date(user.lastLogin).toLocaleDateString() : 
                              'Never'
                            }
                          </TableCell>
                          <TableCell>
                            {new Date(user.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Tooltip title="View Details">
                              <IconButton size="small" onClick={() => openViewDialog(user)}>
                                <ViewIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit User">
                              <IconButton size="small" onClick={() => openEditDialog(user)}>
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Reset Password">
                              <IconButton size="small" onClick={() => handleResetPassword(user.id)}>
                                <KeyIcon />
                              </IconButton>
                            </Tooltip>
                            {user.isActive ? (
                              <Tooltip title="Deactivate User">
                                <IconButton 
                                  size="small" 
                                  color="error"
                                  onClick={() => handleDeactivateUser(user.id)}
                                >
                                  <LockIcon />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <Tooltip title="Activate User">
                                <IconButton 
                                  size="small" 
                                  color="success"
                                  onClick={() => handleActivateUser(user.id)}
                                >
                                  <UnlockIcon />
                                </IconButton>
                              </Tooltip>
                            )}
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
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Role Management
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Manage user roles and permissions
              </Typography>
              
              <Grid container spacing={2}>
                {roles.map((role) => (
                  <Grid item xs={12} md={6} key={role.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Box>
                            <Typography variant="h6">{role.name}</Typography>
                            <Typography variant="body2" color="textSecondary">
                              {role.description}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {role.permissions?.length || 0} permissions
                            </Typography>
                          </Box>
                          <IconButton>
                            <EditIcon />
                          </IconButton>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        )}

        {activeTab === 2 && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Role Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={mockRoleData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {mockRoleData.map((entry, index) => (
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
                    Status Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={mockStatusData}>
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

        {activeTab === 3 && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Activity Logs
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                Monitor user activities and system events
              </Typography>
              
              <List>
                {activityLogs.map((log) => (
                  <ListItem key={log.id} divider>
                    <ListItemText
                      primary={log.action}
                      secondary={
                        <Box>
                          <Typography variant="body2" color="textSecondary">
                            User: {log.admin?.profile?.firstName} {log.admin?.profile?.lastName}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {new Date(log.createdAt).toLocaleString()}
                          </Typography>
                        </Box>
                      }
                    />
                    <ListItemSecondaryAction>
                      <Chip
                        label={log.result}
                        size="small"
                        color={log.result === 'success' ? 'success' : 'error'}
                      />
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        )}

        {/* Create/Edit User Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            {dialogType === 'create' ? 'Create New User' : 
             dialogType === 'edit' ? 'Edit User' : 'User Details'}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={formData.firstName || ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    profile: { ...formData.profile, firstName: e.target.value }
                  })}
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
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    profile: { ...formData.profile, lastName: e.target.value }
                  })}
                  error={!!errors.lastName}
                  helperText={errors.lastName}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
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
                  label="Password"
                  type="password"
                  value={formData.password || ''}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  error={!!errors.password}
                  helperText={errors.password}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select
                    value={formData.role || ''}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    disabled={dialogType === 'view'}
                  >
                    {roles.map((role) => (
                      <MenuItem key={role.id} value={role.name}>
                        {role.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    profile: { ...formData.profile, phone: e.target.value }
                  })}
                  error={!!errors.phone}
                  helperText={errors.phone}
                  disabled={dialogType === 'view'}
                />
              </Grid>
              {dialogType === 'edit' && (
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.isActive || false}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        disabled={dialogType === 'view'}
                      />
                    }
                    label="Active"
                  />
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>
              {dialogType === 'view' ? 'Close' : 'Cancel'}
            </Button>
            {dialogType !== 'view' && (
              <Button
                onClick={dialogType === 'create' ? handleCreateUser : handleUpdateUser}
                variant="contained"
                disabled={loading}
              >
                {loading ? 'Saving...' : dialogType === 'create' ? 'Create User' : 'Update User'}
              </Button>
            )}
          </DialogActions>
        </Dialog>

        {/* Speed Dial */}
        <SpeedDial
          ariaLabel="User management actions"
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

export default UserManagement;
