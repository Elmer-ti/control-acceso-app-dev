'use client';
import { Box, Toolbar, Drawer, useMediaQuery, useTheme } from '@mui/material';
import { useState, useEffect } from 'react';

import Navbar from '@/app/components/layout/Navbar';
import Sidebar from '@/app/components/layout/Sidebar';
import HamburgerButton from '@/app/components/layout/HamburgerButton';
import SidebarBackdrop from '@/app/components/layout/SidebarBackdrop';
import ProtectedRoute from '@/app/components/auth/ProtectedRoute';
import ErrorBoundary from '@/app/components/common/ErrorBoundary';
import { useSidebar } from '@/app/lib/hooks/useSidebar';
import { useAuth } from '@/app/context/AuthContext';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const { user } = useAuth();
  
  // Hook personalizado para manejar el sidebar
  const { isOpen, toggle, close } = useSidebar();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
    toggle();
  };

  // Cerrar sidebar en mobile cuando se cambia de tamaño de pantalla
  useEffect(() => {
    if (!isMobile && (mobileOpen || isOpen)) {
      setMobileOpen(false);
      close();
    }
  }, [isMobile, mobileOpen, isOpen, close]);


  return (
    <ProtectedRoute>
      <Box sx={{ display: 'flex', minHeight: '100vh' }} data-testid="main-layout">
        {/* Sidebar - SOLO MOBILE DRAWER */}
        <Box
          component="nav"
          sx={{ 
            width: { lg: 280 }, // Desktop: sidebar fijo
            flexShrink: { lg: 0 }
          }}
        >
          {/* Desktop Sidebar - SIEMPRE VISIBLE */}
          <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
            <Sidebar user={user} />
          </Box>
          
          {/* Mobile Drawer - SOLO EN MOBILE */}
          <Drawer
            variant="temporary"
            open={mobileOpen || isOpen}
            onClose={handleDrawerToggle}
            ModalProps={{
              keepMounted: true,
            }}
            sx={{
              display: { xs: 'block', lg: 'none' },
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: { xs: '100vw', sm: 280 },
                maxWidth: 280,
                borderTopRightRadius: { xs: 0, sm: 2 },
                borderBottomRightRadius: { xs: 0, sm: 2 },
                boxShadow: { xs: 'none', sm: 4 },
                zIndex: 1300,
                // 🎨 TRANSICIONES SUAVES
                transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                transform: (mobileOpen || isOpen) ? 'translateX(0)' : 'translateX(-100%)',
              },
            }}
          >
            <Sidebar 
              mobileOpen={mobileOpen || isOpen}
              onMobileToggle={handleDrawerToggle}
              user={user}
            />
          </Drawer>
        </Box>

        {/* Mobile Backdrop */}
        <SidebarBackdrop
          open={isMobile && (mobileOpen || isOpen)}
          onClose={handleDrawerToggle}
          zIndex={1200}
          blur={true}
          opacity={0.5}
        />

        {/* Hamburger Button - SOLO EN MOBILE */}
        {isMobile && !(mobileOpen || isOpen) && (
          <HamburgerButton
            isOpen={mobileOpen || isOpen}
            onToggle={handleDrawerToggle}
            position="fixed"
            size="medium"
            showTooltip={true}
          />
        )}

        {/* Main Content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            bgcolor: 'background.default',
            width: { lg: 'calc(100% - 280px)' }, // Desktop: sidebar fijo de 280px
            px: { xs: 2, sm: 3, lg: 4 },
            py: { xs: 1, sm: 1.5 },
          }}
        >
          <Navbar />
          <Toolbar />
          <Box sx={{ mt: { xs: 1, sm: 1.5 } }}>
            <ErrorBoundary
              resetOnPropsChange={true}
              onError={(error, errorInfo) => {
                console.error('Layout Error:', error, errorInfo);
              }}
            >
              {children}
            </ErrorBoundary>
          </Box>
        </Box>
      </Box>
    </ProtectedRoute>
  );
}

