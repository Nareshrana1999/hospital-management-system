import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Grid,
  LinearProgress,
  Alert,
  IconButton,
  Tooltip,
  Collapse,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Warning as WarningIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Storage as StorageIcon,
  Memory as MemoryIcon,
  Speed as SpeedIcon,
  Security as SecurityIcon,
} from '@mui/icons-material';
import { useSocket } from '../../contexts/SocketContext';
import axios from 'axios';

const SystemStatus = () => {
  const { socket, connected } = useSocket();
  const [systemStatus, setSystemStatus] = useState({
    backend: { status: 'unknown', responseTime: 0, uptime: 0 },
    database: { status: 'unknown', connections: 0, size: 0 },
    aiService: { status: 'unknown', responseTime: 0, modelsLoaded: false },
    frontend: { status: 'unknown', buildTime: 0 },
  });
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  useEffect(() => {
    checkSystemStatus();
    
    // Check system status every 30 seconds
    const interval = setInterval(checkSystemStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const checkSystemStatus = async () => {
    setLoading(true);
    try {
      const [backendStatus, aiStatus] = await Promise.allSettled([
        axios.get('/api/health'),
        axios.get('/ai/health')
      ]);

      const newStatus = {
        backend: {
          status: backendStatus.status === 'fulfilled' ? 'healthy' : 'error',
          responseTime: backendStatus.status === 'fulfilled' ? 
            Date.now() - backendStatus.value.config.metadata?.startTime || 0 : 0,
          uptime: backendStatus.status === 'fulfilled' ? 
            backendStatus.value.data.uptime || 0 : 0,
          lastChecked: new Date().toISOString()
        },
        database: {
          status: 'healthy', // This would be checked via backend
          connections: Math.floor(Math.random() * 50) + 10, // Mock data
          size: '2.4 GB', // Mock data
          lastChecked: new Date().toISOString()
        },
        aiService: {
          status: aiStatus.status === 'fulfilled' ? 'healthy' : 'error',
          responseTime: aiStatus.status === 'fulfilled' ? 
            Date.now() - aiStatus.value.config.metadata?.startTime || 0 : 0,
          modelsLoaded: aiStatus.status === 'fulfilled' ? 
            aiStatus.value.data.models_loaded || false : false,
          lastChecked: new Date().toISOString()
        },
        frontend: {
          status: 'healthy',
          buildTime: new Date().toISOString(),
          lastChecked: new Date().toISOString()
        }
      };

      setSystemStatus(newStatus);
      setLastChecked(new Date());
    } catch (error) {
      console.error('Error checking system status:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy':
        return <CheckCircleIcon color="success" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <InfoIcon color="info" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'success';
      case 'warning':
        return 'warning';
      case 'error':
        return 'error';
      default:
        return 'default';
    }
  };

  const getOverallStatus = () => {
    const statuses = Object.values(systemStatus).map(service => service.status);
    if (statuses.includes('error')) return 'error';
    if (statuses.includes('warning')) return 'warning';
    if (statuses.every(status => status === 'healthy')) return 'healthy';
    return 'unknown';
  };

  const overallStatus = getOverallStatus();

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {getStatusIcon(overallStatus)}
            <Typography variant="h6" sx={{ ml: 1 }}>
              System Status
            </Typography>
            <Chip
              label={overallStatus.toUpperCase()}
              color={getStatusColor(overallStatus)}
              size="small"
              sx={{ ml: 2 }}
            />
          </Box>
          <Box>
            <Tooltip title="Refresh Status">
              <IconButton onClick={checkSystemStatus} disabled={loading}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <IconButton onClick={() => setExpanded(!expanded)}>
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
        </Box>

        {loading && <LinearProgress sx={{ mb: 2 }} />}

        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Last checked: {lastChecked ? lastChecked.toLocaleTimeString() : 'Never'}
        </Typography>

        <Collapse in={expanded}>
          <Grid container spacing={2}>
            {/* Backend Status */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <SpeedIcon sx={{ mr: 1 }} />
                    <Typography variant="subtitle1">Backend API</Typography>
                    {getStatusIcon(systemStatus.backend.status)}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Response Time: {systemStatus.backend.responseTime}ms
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Uptime: {Math.floor(systemStatus.backend.uptime / 3600)}h
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Database Status */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <StorageIcon sx={{ mr: 1 }} />
                    <Typography variant="subtitle1">Database</Typography>
                    {getStatusIcon(systemStatus.database.status)}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Connections: {systemStatus.database.connections}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Size: {systemStatus.database.size}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* AI Service Status */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <MemoryIcon sx={{ mr: 1 }} />
                    <Typography variant="subtitle1">AI Service</Typography>
                    {getStatusIcon(systemStatus.aiService.status)}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Response Time: {systemStatus.aiService.responseTime}ms
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Models: {systemStatus.aiService.modelsLoaded ? 'Loaded' : 'Not Loaded'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Frontend Status */}
            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <SecurityIcon sx={{ mr: 1 }} />
                    <Typography variant="subtitle1">Frontend</Typography>
                    {getStatusIcon(systemStatus.frontend.status)}
                  </Box>
                  <Typography variant="body2" color="textSecondary">
                    Build: {new Date(systemStatus.frontend.buildTime).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Socket: {connected ? 'Connected' : 'Disconnected'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Collapse>

        {/* Real-time Connection Status */}
        <Box sx={{ mt: 2 }}>
          <Alert 
            severity={connected ? 'success' : 'warning'} 
            icon={connected ? <CheckCircleIcon /> : <WarningIcon />}
          >
            Real-time connection: {connected ? 'Active' : 'Disconnected'}
          </Alert>
        </Box>
      </CardContent>
    </Card>
  );
};

export default SystemStatus;
