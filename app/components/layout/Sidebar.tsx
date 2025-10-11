'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Box, 
  Drawer, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemIcon, 
  ListItemText,
  Typography,
  Toolbar
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Home as HomeIcon,
  Book as BookIcon,
  Assessment as AssessmentIcon,
  Security as SecurityIcon,
  MeetingRoom as MeetingRoomIcon
} from '@mui/icons-material';

const drawerWidth = 280;

const menuItems = [
  { icon: <DashboardIcon />, label: 'Dashboard', href: '/dashboard' },
  { icon: <PeopleIcon />, label: 'Usuarios', href: '/usuarios' },
  { icon: <HomeIcon />, label: 'Residentes', href: '/residentes' },
  { icon: <BookIcon />, label: 'Visitas', href: '/visitas' },
  { icon: <MeetingRoomIcon />, label: 'Visitas Externas', href: '/visitas-externas' },
  { icon: <AssessmentIcon />, label: 'Bitácora', href: '/bitacora' },
  { icon: <SecurityIcon />, label: 'Enrolamiento', href: '/enrolamiento' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          bgcolor: 'background.paper',
          borderRight: '1px solid',
          borderColor: 'divider',
          zIndex: 0,
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto', pt: 2, px: 2 }}>
        {/* Logo */}
        <Box sx={{ mb: 3, px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon sx={{ color: 'primary.main', fontSize: 32 }} />
            <Typography 
              variant="h5" 
              sx={{ 
                color: 'primary.main', 
                fontWeight: 'bold',
                letterSpacing: '-0.5px'
              }}
            >
              ControlAcceso
            </Typography>
          </Box>
        </Box>

        {/* Navigation Menu */}
        <List sx={{ px: 0 }}>
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  sx={{
                    borderRadius: 1,
                    py: 1.5,
                    px: 2,
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'white' : 'text.primary',
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'action.hover',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  <ListItemIcon 
                    sx={{ 
                      color: isActive ? 'white' : 'text.secondary',
                      minWidth: 40
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText 
                    primary={item.label}
                    primaryTypographyProps={{
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.95rem'
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Drawer>
  );
}
