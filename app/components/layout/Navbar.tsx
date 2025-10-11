'use client';

import { useState } from 'react';
import {
  AppBar,
  Box,
  Toolbar,
  IconButton,
  Typography,
  InputBase,
  Avatar,
  Menu,
  MenuItem,
  alpha,
  Button,
  Divider,
  ListItemIcon,
} from '@mui/material';
import {
  Search as SearchIcon,
  Notifications as NotificationsIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  AccountCircle,
  Settings,
  Logout,
  Language as LanguageIcon,
} from '@mui/icons-material';
import { useAuth } from '@/app/context/AuthContext';

const drawerWidth = 280;

export default function Navbar() {
  const { user, logout } = useAuth(); // 🚀 Importar logout del AuthContext
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [langAnchorEl, setLangAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLangMenu = (event: React.MouseEvent<HTMLElement>) => {
    setLangAnchorEl(event.currentTarget);
  };

  const handleLangClose = () => {
    setLangAnchorEl(null);
  };

  const handleLogout = async () => {
    handleClose();
    // 🚀 Usar el logout del AuthContext que maneja todo correctamente
    await logout();
  };

  // Obtener iniciales del usuario
  const getUserInitials = () => {
    if (!user?.nombre) return 'U';
    const names = user.nombre.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return user.nombre[0].toUpperCase();
  };

  return (
    <AppBar 
      position="fixed" 
      elevation={1}
      sx={{ 
        width: `calc(100% - ${drawerWidth}px)`, 
        ml: `${drawerWidth}px`,
        bgcolor: 'background.paper',
        color: 'text.primary',
        zIndex: 2,
      }}
    >
      <Toolbar>
        {/* Barra de búsqueda */}
        <Box
          sx={{
            position: 'relative',
            borderRadius: 1,
            bgcolor: (theme) => alpha(theme.palette.grey[500], 0.10),
            '&:hover': {
              bgcolor: (theme) => alpha(theme.palette.grey[500], 0.15),
            },
            mr: 2,
            ml: 0,
            width: '100%',
            maxWidth: 400,
          }}
        >
          <Box
            sx={{
              padding: (theme) => theme.spacing(0, 2),
              height: '100%',
              position: 'absolute',
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SearchIcon sx={{ color: 'grey.500' }} />
          </Box>
          <InputBase
            placeholder="Buscar..."
            sx={{
              color: 'inherit',
              width: '100%',
              '& .MuiInputBase-input': {
                padding: (theme) => theme.spacing(1, 1, 1, 0),
                paddingLeft: (theme) => `calc(1em + ${theme.spacing(4)})`,
                transition: (theme) => theme.transitions.create('width'),
                width: '100%',
              },
            }}
          />
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        {/* Selector de idioma */}
        <Button
          onClick={handleLangMenu}
          startIcon={<LanguageIcon />}
          endIcon={<KeyboardArrowDownIcon />}
          sx={{ 
            color: 'text.primary',
            textTransform: 'none',
            mr: 2,
          }}
        >
          Español
        </Button>
        <Menu
          anchorEl={langAnchorEl}
          open={Boolean(langAnchorEl)}
          onClose={handleLangClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        >
          <MenuItem onClick={handleLangClose}>
            <Typography>Español</Typography>
          </MenuItem>
          <MenuItem onClick={handleLangClose}>
            <Typography>English</Typography>
          </MenuItem>
        </Menu>

        {/* Notificaciones */}
        <IconButton
          size="large"
          color="inherit"
          sx={{ mr: 1 }}
        >
          <NotificationsIcon />
        </IconButton>

        {/* Perfil de usuario */}
        <Box
          onClick={handleMenu}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            cursor: 'pointer',
            p: 1,
            borderRadius: 2,
            '&:hover': {
              bgcolor: 'action.hover',
            },
          }}
        >
          <Avatar
            sx={{
              width: 40,
              height: 40,
              bgcolor: 'primary.main',
              fontSize: '1rem',
              fontWeight: 'bold',
            }}
          >
            {getUserInitials()}
          </Avatar>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
              {user?.nombre || 'Usuario'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {user?.perfil?.nombre || 'Usuario'}
            </Typography>
          </Box>
          <KeyboardArrowDownIcon sx={{ color: 'text.secondary' }} />
        </Box>

        {/* Menú desplegable */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            sx: {
              mt: 1.5,
              minWidth: 200,
            },
          }}
        >
          <MenuItem onClick={handleClose}>
            <ListItemIcon>
              <AccountCircle fontSize="small" />
            </ListItemIcon>
            Mi Perfil
          </MenuItem>
          <MenuItem onClick={handleClose}>
            <ListItemIcon>
              <Settings fontSize="small" />
            </ListItemIcon>
            Configuración
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleLogout}>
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
