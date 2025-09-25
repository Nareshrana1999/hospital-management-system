import React from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Avatar,
  Chip,
} from '@mui/material';
import {
  People as PeopleIcon,
  LocalHospital as DoctorIcon,
  Event as EventIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  // Mock data - in real app, this would come from API
  const stats = {
    totalPatients: 1250,
    totalDoctors: 45,
    todayAppointments: 78,
    highRiskPatients: 23,
    completedAppointments: 45,
    pendingAppointments: 33,
  };

  const appointmentTrends = [
    { name: 'Mon', appointments: 65 },
    { name: 'Tue', appointments: 78 },
    { name: 'Wed', appointments: 82 },
    { name: 'Thu', appointments: 75 },
    { name: 'Fri', appointments: 68 },
    { name: 'Sat', appointments: 45 },
    { name: 'Sun', appointments: 32 },
  ];

  const riskDistribution = [
    { name: 'Low Risk', value: 335, color: '#4caf50' },
    { name: 'Medium Risk', value: 120, color: '#ff9800' },
    { name: 'High Risk', value: 45, color: '#f44336' },
  ];

  const recentAlerts = [
    { id: 1, type: 'high-risk', message: 'Patient John Doe has high readmission risk', time: '2 hours ago' },
    { id: 2, type: 'appointment', message: 'Dr. Smith has 3 pending appointments', time: '4 hours ago' },
    { id: 3, type: 'system', message: 'System backup completed successfully', time: '6 hours ago' },
  ];

  const StatCard = ({ title, value, icon, color, trend }) => (
    <Card sx={{ height: '100%' }}>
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

  const AlertCard = ({ alert }) => (
    <Paper sx={{ p: 2, mb: 1, borderLeft: 4, borderLeftColor: alert.type === 'high-risk' ? 'error.main' : 'primary.main' }}>
      <Typography variant="body2" color="textSecondary">
        {alert.time}
      </Typography>
      <Typography variant="body1">
        {alert.message}
      </Typography>
    </Paper>
  );

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
        Welcome to the Healthcare Platform. Here's an overview of your hospital's key metrics.
      </Typography>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Patients"
            value={stats.totalPatients}
            icon={<PeopleIcon />}
            color="primary.main"
            trend="+12% from last month"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Doctors"
            value={stats.totalDoctors}
            icon={<DoctorIcon />}
            color="success.main"
            trend="+2 new this month"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Appointments"
            value={stats.todayAppointments}
            icon={<EventIcon />}
            color="info.main"
            trend="45 completed, 33 pending"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="High Risk Patients"
            value={stats.highRiskPatients}
            icon={<WarningIcon />}
            color="error.main"
            trend="Requires attention"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Appointment Trends Chart */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, height: 400 }}>
            <Typography variant="h6" gutterBottom>
              Weekly Appointment Trends
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={appointmentTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="appointments" stroke="#1976d2" strokeWidth={2} />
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
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Recent Alerts */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Recent Alerts
            </Typography>
            {recentAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </Paper>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Chip
                icon={<PeopleIcon />}
                label="Add New Patient"
                clickable
                color="primary"
                variant="outlined"
                sx={{ justifyContent: 'flex-start' }}
              />
              <Chip
                icon={<EventIcon />}
                label="Schedule Appointment"
                clickable
                color="primary"
                variant="outlined"
                sx={{ justifyContent: 'flex-start' }}
              />
              <Chip
                icon={<TrendingUpIcon />}
                label="View AI Insights"
                clickable
                color="primary"
                variant="outlined"
                sx={{ justifyContent: 'flex-start' }}
              />
              <Chip
                icon={<CheckCircleIcon />}
                label="Generate Reports"
                clickable
                color="primary"
                variant="outlined"
                sx={{ justifyContent: 'flex-start' }}
              />
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
