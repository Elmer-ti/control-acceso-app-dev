'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/app/components/layout/Navbar';
import Sidebar from '@/app/components/layout/Sidebar';
import ProtectedRoute from '@/app/components/auth/ProtectedRoute';
import ErrorBoundary from '@/app/components/common/ErrorBoundary';
import { Box, Toolbar, IconButton, Drawer, useMediaQuery, useTheme, Typography, Backdrop } from '@mui/material';
import { Menu as MenuIcon, Close as CloseIcon } from '@mui/icons-material';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleSidebarToggle = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  // Cerrar sidebar en mobile cuando se cambia de tamaño de pantalla
  useEffect(() => {
    if (!isMobile && mobileOpen) {
      setMobileOpen(false);
    }
  }, [isMobile, mobileOpen]);

  // Auto-colapsar sidebar en tablet
  useEffect(() => {
    if (isTablet) {
      setSidebarCollapsed(true);
    }
  }, [isTablet]);

  return (
    <ProtectedRoute>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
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
            <Sidebar />
          </Box>
          
          {/* Mobile Drawer - SOLO EN MOBILE */}
          <Drawer
            variant="temporary"
            open={mobileOpen}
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
                transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
              },
            }}
          >
            <Sidebar 
              mobileOpen={mobileOpen}
              onMobileToggle={handleDrawerToggle}
            />
          </Drawer>
        </Box>

        {/* Mobile Overlay */}
        {mobileOpen && isMobile && (
          <Backdrop
            open={mobileOpen}
            onClick={handleDrawerToggle}
            sx={{
              zIndex: 1200,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(4px)',
              // 🎨 TRANSICIÓN SUAVE DEL OVERLAY
              transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              opacity: mobileOpen ? 1 : 0,
            }}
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
          {/* Botón para abrir sidebar - SOLO EN MOBILE cuando está cerrado */}
          {isMobile && !mobileOpen && (
            <Box sx={{ 
              position: 'fixed',
              top: 20,
              left: 20,
              zIndex: 1300,
              // 🎨 TRANSICIÓN DE ENTRADA/SUALIDA DEL BOTÓN
              animation: 'fadeInScale 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '@keyframes fadeInScale': {
                '0%': {
                  opacity: 0,
                  transform: 'scale(0.8) translateY(-10px)',
                },
                '100%': {
                  opacity: 1,
                  transform: 'scale(1) translateY(0)',
                },
              },
            }}>
              <IconButton
                onClick={handleDrawerToggle}
                sx={{ 
                  bgcolor: 'primary.main',
                  color: 'white',
                  boxShadow: 3,
                  '&:hover': { 
                    bgcolor: 'primary.dark',
                    transform: 'scale(1.1)',
                    boxShadow: 6,
                  },
                  '&:active': {
                    transform: 'scale(0.95)',
                  },
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  p: 1.5,
                  minWidth: 48,
                  minHeight: 48,
                }}
              >
                <MenuIcon sx={{ fontSize: 24 }} />
              </IconButton>
            </Box>
          )}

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

