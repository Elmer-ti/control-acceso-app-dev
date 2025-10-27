'use client';
import { Dashboard as DashboardIcon, People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon, Assessment as AssessmentIcon, Security as SecurityIcon, Settings as SettingsIcon, BarChart as BarChartIcon, Close as CloseIcon } from '@mui/icons-material';
import { Box, Drawer, Typography, useMediaQuery, useTheme, IconButton } from '@mui/material';
import { useMemo, memo, useRef } from 'react';
import { usePathname } from 'next/navigation';
import SidebarItem from './SidebarItem';
import { useSidebar } from '@/app/lib/hooks/useSidebar';
import { useOnClickOutside } from '@/app/lib/hooks/useOnClickOutside';
import { useKeyPress } from '@/app/lib/hooks/useKeyPress';
import { useLockBodyScroll } from '@/app/lib/hooks/useLockBodyScroll';
const drawerWidth = 280;

// 🚀 OPTIMIZACIÓN: Memoizar items del menú para evitar re-creación
const menuItems = [
  { icon: <DashboardIcon />, label: 'Dashboard', href: '/dashboard' },
  { icon: <PeopleIcon />, label: 'Usuarios', href: '/usuarios' },
  { icon: <HomeIcon />, label: 'Residentes', href: '/residentes' },
  { icon: <BookIcon />, label: 'Libro de Visitas', href: '/visitas' },
  { icon: <MeetingRoomIcon />, label: 'Entregas y Servicios', href: '/entregas-servicios' },
  { icon: <AssessmentIcon />, label: 'Bitácora', href: '/bitacora' },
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
  const sidebarRef = useRef<HTMLDivElement>(null);
  
  // Hooks personalizados
  const { isOpen, close } = useSidebar();
  
  // Bloquear scroll del body en mobile cuando está abierto
  useLockBodyScroll(isMobile && (mobileOpen || isOpen));
  
  // Cerrar al hacer click fuera
  useOnClickOutside(sidebarRef, () => {
    if (isMobile && (mobileOpen || isOpen)) {
      close();
      if (onMobileToggle) onMobileToggle();
    }
  });
  
  // Cerrar con tecla Escape
  useKeyPress('Escape', () => {
    if (isMobile && (mobileOpen || isOpen)) {
      close();
      if (onMobileToggle) onMobileToggle();
    }
  });

  // Función para manejar click en ítem del menú
  const handleItemClick = () => {
    if (isMobile) {
      close();
      if (onMobileToggle) onMobileToggle();
    }
  };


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
      // 📱 OPTIMIZACIONES MOBILE
      touchAction: 'pan-y', // Permitir scroll vertical en mobile
      WebkitOverflowScrolling: 'touch', // Scroll suave en iOS
      overscrollBehavior: 'contain', // Evitar scroll del body
      // 🎨 TRANSICIONES SUAVES
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    },
  }), []);

  return (
    <Drawer
      variant="permanent"
      sx={drawerStyles}
      data-testid="sidebar"
    >
      <Box 
        ref={sidebarRef}
        sx={{ 
          overflow: 'auto', 
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header del Sidebar */}
        <Box sx={{ 
          px: 2,
          py: 0,
          borderBottom: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          minHeight: 64, // Altura mínima para alineación con Toolbar
        }}>
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            gap: 1,
            py: 1.5, // Padding vertical interno
            height: '100%',
          }}>
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 1
            }}>
              <SecurityIcon sx={{ 
                color: 'primary.main', 
                fontSize: 32 
              }} />
              <Typography 
                variant="h5" 
                sx={{ 
                  color: 'primary.main', 
                  fontWeight: 'bold',
                  letterSpacing: '-0.5px',
                  fontSize: '1.5rem'
                }}
              >
                AccessHub
              </Typography>
            </Box>
            
            {/* Botón de cerrar - Solo en mobile */}
            {isMobile && onMobileToggle && (
              <IconButton
                onClick={onMobileToggle}
                sx={{ 
                  color: 'text.secondary',
                  '&:hover': {
                    bgcolor: 'action.hover',
                    color: 'text.primary',
                  },
                  transition: 'all 0.3s ease',
                }}
                aria-label="Cerrar menú"
              >
                <CloseIcon />
              </IconButton>
            )}
          </Box>
        </Box>

        {/* Navigation Menu */}
        <Box sx={{ 
          flexGrow: 1, 
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}>
          {menuItems.map((item) => (
            <SidebarItem
              key={item.href}
              icon={item.icon}
              label={item.label}
              href={item.href}
              onClick={handleItemClick}
              isActive={pathname === item.href}
            />
          ))}
        </Box>

        {/* Logo Elmer-TI en la parte inferior */}
        <Box sx={{ 
          px: 2,
          py: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1,
            opacity: 0.7,
            transition: 'opacity 0.3s ease',
            '&:hover': {
              opacity: 1,
            }
          }}>
            <Typography 
              variant="body2" 
              sx={{ 
                color: 'text.secondary',
                fontWeight: 500,
                fontSize: '0.875rem',
                letterSpacing: '0.5px',
              }}
            >
              Powered by
            </Typography>
            <Typography 
              variant="h6" 
              sx={{ 
                color: 'primary.main', 
                fontWeight: 'bold',
                fontSize: '1rem',
                letterSpacing: '-0.25px',
              }}
            >
              Elmer-TI
            </Typography>
          </Box>
        </Box>

      </Box>
    </Drawer>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(Sidebar);
