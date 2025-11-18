'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Box, BottomNavigation, BottomNavigationAction, Paper, Badge, ThemeProvider } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import EventIcon from '@mui/icons-material/Event';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import NotificationsIcon from '@mui/icons-material/Notifications';
import PersonIcon from '@mui/icons-material/Person';
import mobileTheme from '@/app/lib/mobile-theme';
import { getNotificacionesNoLeidas } from '@/app/mock-data/resident-data';

const navigationItems = [
  { label: 'Inicio', value: '/resident/dashboard', icon: HomeIcon },
  { label: 'Visitas', value: '/resident/visitas', icon: EventIcon },
  { label: 'Aprobar', value: '/resident/autorizaciones', icon: CheckCircleIcon },
  { label: 'Alertas', value: '/resident/notificaciones', icon: NotificationsIcon },
  { label: 'Perfil', value: '/resident/perfil', icon: PersonIcon },
];

export default function ResidentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  // Número de notificaciones no leídas (mock)
  const unreadNotifications = getNotificacionesNoLeidas().length;

  const handleNavigationChange = (_event: React.SyntheticEvent, newValue: string) => {
    router.push(newValue);
  };

  return (
    <ThemeProvider theme={mobileTheme}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          bgcolor: 'background.default',
        }}
      >
        {/* Contenido principal */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            pb: 9, // Espacio para el bottom navigation
            overflowY: 'auto',
          }}
        >
          {children}
        </Box>

        {/* Bottom Navigation */}
        <Paper
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1000,
          }}
          elevation={3}
        >
          <BottomNavigation
            value={pathname}
            onChange={handleNavigationChange}
            showLabels
          >
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isNotificationTab = item.value === '/resident/notificaciones';

              return (
                <BottomNavigationAction
                  key={item.value}
                  label={item.label}
                  value={item.value}
                  icon={
                    isNotificationTab && unreadNotifications > 0 ? (
                      <Badge badgeContent={unreadNotifications} color="error">
                        <Icon />
                      </Badge>
                    ) : (
                      <Icon />
                    )
                  }
                />
              );
            })}
          </BottomNavigation>
        </Paper>
      </Box>
    </ThemeProvider>
  );
}

