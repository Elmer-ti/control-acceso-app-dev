'use client';
import { 
  IconButton, 
  Box,
  Tooltip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  Close as CloseIcon 
} from '@mui/icons-material';
import { memo } from 'react';

interface HamburgerButtonProps {
  isOpen: boolean;
  onToggle: () => void;
  position?: 'fixed' | 'absolute' | 'relative';
  size?: 'small' | 'medium' | 'large';
  showTooltip?: boolean;
  className?: string;
}

/**
 * Componente botón hamburguesa con animaciones suaves
 * Se transforma de hamburguesa a X cuando está abierto
 */
function HamburgerButton({ 
  isOpen, 
  onToggle, 
  position = 'fixed',
  size = 'medium',
  showTooltip = true,
  className
}: HamburgerButtonProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const getSizeProps = () => {
    switch (size) {
      case 'small':
        return { p: 0.5, minWidth: 36, minHeight: 36 };
      case 'large':
        return { p: 2, minWidth: 56, minHeight: 56 };
      default:
        return { p: 1.5, minWidth: 48, minHeight: 48 };
    }
  };

  const getIconSize = () => {
    switch (size) {
      case 'small':
        return 20;
      case 'large':
        return 28;
      default:
        return 24;
    }
  };

  const buttonContent = (
    <IconButton
      onClick={onToggle}
      className={className}
      sx={{
        position,
        top: position === 'fixed' ? 20 : 'auto',
        left: position === 'fixed' ? 20 : 'auto',
        zIndex: 1300,
        bgcolor: 'primary.main',
        color: 'white',
        boxShadow: 3,
        ...getSizeProps(),
        
        // Animaciones de hover y active
        '&:hover': { 
          bgcolor: 'primary.dark',
          transform: 'scale(1.1)',
          boxShadow: 6,
        },
        '&:active': {
          transform: 'scale(0.95)',
        },
        
        // Transiciones suaves
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        
        // Animación de entrada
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
        
        // Responsive positioning - Alineado con navbar
        ...(isMobile && {
          position: 'fixed',
          top: 8, // Alineado con el Toolbar del navbar (64px - 48px / 2 = 8px)
          left: 16,
          // Asegurar que esté al mismo nivel que el contenido del navbar
          transform: 'translateY(0)',
          // Z-index para estar sobre el navbar
          zIndex: 1301,
        }),
      }}
      aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
      aria-expanded={isOpen}
    >
      <Box
        sx={{
          position: 'relative',
          width: getIconSize(),
          height: getIconSize(),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Línea superior */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: 2,
            bgcolor: 'currentColor',
            borderRadius: 1,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: isOpen 
              ? 'rotate(45deg) translateY(6px)' 
              : 'rotate(0deg) translateY(-6px)',
            opacity: isOpen ? 0 : 1,
          }}
        />
        
        {/* Línea media */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: 2,
            bgcolor: 'currentColor',
            borderRadius: 1,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: isOpen 
              ? 'rotate(-45deg)' 
              : 'rotate(0deg)',
            opacity: isOpen ? 0 : 1,
          }}
        />
        
        {/* Línea inferior */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: 2,
            bgcolor: 'currentColor',
            borderRadius: 1,
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: isOpen 
              ? 'rotate(45deg) translateY(-6px)' 
              : 'rotate(0deg) translateY(6px)',
            opacity: isOpen ? 0 : 1,
          }}
        />
        
        {/* X cuando está abierto */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: isOpen ? 1 : 0,
            transform: isOpen ? 'scale(1)' : 'scale(0.8)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <CloseIcon sx={{ fontSize: getIconSize() }} />
        </Box>
      </Box>
    </IconButton>
  );

  // Envolver con tooltip si está habilitado
  if (showTooltip) {
    return (
      <Tooltip 
        title={isOpen ? 'Cerrar menú' : 'Abrir menú'}
        placement="right"
        arrow
        enterDelay={500}
        leaveDelay={200}
      >
        {buttonContent}
      </Tooltip>
    );
  }

  return buttonContent;
}

export default memo(HamburgerButton);
