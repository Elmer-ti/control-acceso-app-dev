'use client';

import React, { useMemo, memo } from 'react';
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
  Tooltip,
  IconButton,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Home as HomeIcon,
  Book as BookIcon,
  Assessment as AssessmentIcon,
  Security as SecurityIcon,
  MeetingRoom as MeetingRoomIcon,
  BarChart as BarChartIcon,
  Settings as SettingsIcon,
  Menu as MenuIcon,
  Close as CloseIcon
} from '@mui/icons-material';

const drawerWidth = 280;
const collapsedWidth = 80;

// 🚀 OPTIMIZACIÓN: Memoizar items del menú para evitar re-creación
const menuItems = [
  { icon: <DashboardIcon />, label: 'Dashboard', href: '/dashboard' },
  { icon: <PeopleIcon />, label: 'Usuarios', href: '/usuarios' },
  { icon: <HomeIcon />, label: 'Residentes', href: '/residentes' },
  { icon: <BookIcon />, label: 'Visitas', href: '/visitas' },
  { icon: <MeetingRoomIcon />, label: 'Visitas Externas', href: '/visitas-externas' },
  { icon: <AssessmentIcon />, label: 'Bitácora', href: '/bitacora' },
  { icon: <SecurityIcon />, label: 'Enrolamiento', href: '/enrolamiento' },
  { icon: <BarChartIcon />, label: 'Reportería', href: '/reporteria' },
  { icon: <SettingsIcon />, label: 'Configuración', href: '/configuracion' },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileToggle?: () => void;
}

function Sidebar({ mobileOpen = false, onMobileToggle }: SidebarProps) {
  const pathname = usePathname();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));

  // 🚀 OPTIMIZACIÓN: Memoizar estilos del drawer para evitar re-creación
  const drawerStyles = useMemo(() => ({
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
  }), []);

  return (
    <Drawer
      variant="permanent"
      sx={drawerStyles}
    >
      <Box sx={{ overflow: 'auto', pt: 0, px: { xs: 1, sm: 2 } }}>
        {/* Botón hamburguesa - SOLO EN MOBILE */}
        {isMobile && onMobileToggle && (
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'flex-end', 
            p: 1,
            borderBottom: '1px solid',
            borderColor: 'divider',
            // 🎨 TRANSICIÓN SUAVE DEL CONTENEDOR
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}>
            <IconButton
              onClick={onMobileToggle}
              sx={{ 
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': { 
                  bgcolor: 'primary.dark',
                  transform: 'scale(1.1)',
                  boxShadow: 4,
                },
                '&:active': {
                  transform: 'scale(0.95)',
                },
                // 🎨 TRANSICIÓN SUAVE DEL ICONO
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                p: 1,
                '& .MuiSvgIcon-root': {
                  transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }
              }}
            >
              <Box sx={{
                transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: mobileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              }}>
                {mobileOpen ? <CloseIcon /> : <MenuIcon />}
              </Box>
            </IconButton>
          </Box>
        )}

        {/* Logo */}
        <Box sx={{ 
          mb: { xs: 1, sm: 1.5 }, 
          px: { xs: 1.5, sm: 2 }, 
          py: { xs: 1, sm: 1.5 } 
        }}>
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: { xs: 0.5, sm: 1 }
          }}>
            <SecurityIcon sx={{ 
              color: 'primary.main', 
              fontSize: { xs: 24, sm: 28, lg: 32 } 
            }} />
            <Typography 
              variant="h5" 
              sx={{ 
                color: 'primary.main', 
                fontWeight: 'bold',
                letterSpacing: '-0.5px',
                fontSize: { xs: '1.1rem', sm: '1.25rem', lg: '1.5rem' }
              }}
            >
              ControlAcceso
            </Typography>
          </Box>
          {/* Línea de unión con el navbar */}
          <Box 
            sx={{ 
              height: '1px', 
              bgcolor: 'divider', 
              mt: { xs: 1, sm: 1.5 },
              mx: { xs: -1.5, sm: -2 }
            }} 
          />
        </Box>

        {/* Navigation Menu */}
        <List sx={{ px: 0, pt: 0 }}>
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <ListItem key={item.href} disablePadding sx={{ mb: 0.25 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  sx={{
                    borderRadius: 1,
                    py: { xs: 0.75, sm: 1 },
                    px: { xs: 1.5, sm: 2 },
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'white' : 'text.primary',
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'action.hover',
                      transform: 'translateX(4px)',
                      boxShadow: isActive ? 2 : 1,
                    },
                    // 🎨 TRANSICIONES SUAVES DE LOS ELEMENTOS DEL MENÚ
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: isActive ? '4px' : '0px',
                      bgcolor: 'primary.main',
                      borderRadius: '0 2px 2px 0',
                      transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    },
                  }}
                >
                  <ListItemIcon 
                    sx={{ 
                      color: isActive ? 'white' : 'text.secondary',
                      minWidth: { xs: 32, sm: 40 },
                      '& .MuiSvgIcon-root': {
                        fontSize: { xs: '1.1rem', sm: '1.25rem' }
                      }
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText 
                    primary={item.label}
                    primaryTypographyProps={{
                      fontWeight: isActive ? 600 : 500,
                      fontSize: { xs: '0.85rem', sm: '0.95rem' }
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

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(Sidebar);
