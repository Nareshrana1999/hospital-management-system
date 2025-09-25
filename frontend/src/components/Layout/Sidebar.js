import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  LocalHospital as DoctorIcon,
  Event as EventIcon,
  Psychology as PsychologyIcon,
  Settings as SettingsIcon,
  AdminPanelSettings as AdminPanelSettingsIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const drawerWidth = 240;

const menuItems = [
  {
    text: 'Dashboard',
    icon: <DashboardIcon />,
    path: '/',
    roles: ['admin', 'doctor', 'nurse', 'receptionist'],
  },
  {
    text: 'Admin Panel',
    icon: <AdminPanelSettingsIcon />,
    path: '/admin',
    roles: ['admin'],
  },
  {
    text: 'Patients',
    icon: <PeopleIcon />,
    path: '/patients',
    roles: ['admin', 'doctor', 'nurse', 'receptionist'],
  },
  {
    text: 'Doctors',
    icon: <DoctorIcon />,
    path: '/doctors',
    roles: ['admin', 'receptionist'],
  },
  {
    text: 'Appointments',
    icon: <EventIcon />,
    path: '/appointments',
    roles: ['admin', 'doctor', 'nurse', 'receptionist'],
  },
  {
    text: 'AI Insights',
    icon: <PsychologyIcon />,
    path: '/ai-insights',
    roles: ['admin', 'doctor'],
  },
  {
    text: 'Settings',
    icon: <SettingsIcon />,
    path: '/settings',
    roles: ['admin', 'doctor', 'nurse', 'receptionist'],
  },
];

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasAnyRole } = useAuth();

  // Filter menu items based on user role
  const filteredMenuItems = menuItems.filter(item => 
    hasAnyRole(item.roles)
  );

  const handleNavigation = (path) => {
    navigate(path);
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          mt: 8, // Account for navbar height
        },
      }}
    >
      <Box sx={{ overflow: 'auto' }}>
        <List>
          {filteredMenuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                selected={location.pathname === item.path}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'white',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'white',
                    },
                  },
                }}
              >
                <ListItemIcon
                  sx={{
                    color: location.pathname === item.path ? 'white' : 'inherit',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        
        <Divider />
        
        <Box sx={{ p: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Healthcare Platform v1.0
          </Typography>
        </Box>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
