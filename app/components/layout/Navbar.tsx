'use client';
import { Logout, KeyboardArrowDown } from '@mui/icons-material';
import { AppBar, Box, Toolbar, Typography, Avatar, Menu, MenuItem, ListItemIcon } from '@mui/material';
import { useState, memo, useCallback } from 'react';

import { useAuth } from '@/app/context/AuthContext';

const drawerWidth = 280;

function Navbar() {
  const { user, logout } = useAuth(); // 🚀 Importar logout del AuthContext
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación de funciones
  const handleMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  }, []);

  const handleClose = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const handleLogout = useCallback(async () => {
    // Cerrar el menú primero
    setAnchorEl(null);
    // Luego ejecutar logout
    await logout();
  }, [logout]);

  // 🚀 OPTIMIZACIÓN: useCallback para getUserInitials
  const getUserInitials = useCallback(() => {
    if (!user) return 'U';
    
    // Obtener iniciales del nombre y apellido
    const nombreInicial = user.nombre ? user.nombre.trim()[0] : '';
    const apellidoInicial = user.apellido ? user.apellido.trim()[0] : '';
    
    // Si tenemos ambos, combinarlos
    if (nombreInicial && apellidoInicial) {
      return `${nombreInicial}${apellidoInicial}`.toUpperCase();
    }
    
    // Si solo tenemos nombre
    if (nombreInicial) {
      return nombreInicial.toUpperCase();
    }
    
    // Fallback
    return 'U';
  }, [user]);

  return (
    <AppBar 
      position="fixed" 
      elevation={1}
      data-testid="navbar"
      sx={{ 
        width: { xs: '100%', lg: `calc(100% - ${drawerWidth}px)` }, 
        ml: { xs: 0, lg: `${drawerWidth}px` },
        bgcolor: 'background.paper',
        color: 'text.primary',
        zIndex: { xs: 1, lg: 2 }, // Z-index menor en mobile para que no interfiera con el botón hamburguesa
      }}
    >
      <Toolbar>
        <Box sx={{ flexGrow: 1 }} />

        {/* Perfil de usuario */}
        <Box
          onClick={handleMenu}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 0.5, sm: 1.5 },
            cursor: 'pointer',
            p: { xs: 0.5, sm: 1 },
            borderRadius: 2,
            '&:hover': {
              bgcolor: 'action.hover',
            },
          }}
        >
          <Avatar
            sx={{
              width: { xs: 32, sm: 40 },
              height: { xs: 32, sm: 40 },
              bgcolor: 'primary.main',
              fontSize: { xs: '0.8rem', sm: '1rem' },
              fontWeight: 'bold',
            }}
          >
            {getUserInitials()}
          </Avatar>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Typography 
              variant="body2" 
              sx={{ 
                fontWeight: 600, 
                lineHeight: 1.2,
                fontSize: { xs: '0.8rem', sm: '0.875rem' }
              }}
            >
              {user?.nombre && user?.apellido 
                ? `${user.nombre} ${user.apellido}` 
                : user?.nombre || 'Usuario'}
            </Typography>
            <Typography 
              variant="caption" 
              sx={{ 
                color: 'text.secondary',
                fontSize: { xs: '0.7rem', sm: '0.75rem' }
              }}
            >
              {user?.rol?.nombre || 'Usuario'}
            </Typography>
          </Box>
          <KeyboardArrowDown 
            sx={{ 
              color: 'text.secondary',
              fontSize: { xs: '1rem', sm: '1.25rem' }
            }} 
          />
        </Box>

        {/* Menú desplegable */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          disableAutoFocusItem
          PaperProps={{
            sx: {
              mt: 1.5,
              minWidth: { xs: 180, sm: 200 },
              maxWidth: { xs: '90vw', sm: 'none' },
            },
          }}
        >
          <MenuItem 
            onClick={handleLogout}
            sx={{
              '&:hover': {
                bgcolor: 'action.hover',
              },
              '&.Mui-selected': {
                bgcolor: 'transparent',
              },
              '&.Mui-focusVisible': {
                bgcolor: 'action.hover',
              }
            }}
          >
            <ListItemIcon>
              <Logout fontSize="small" />
            </ListItemIcon>
            Cerrar Sesión
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(Navbar);
