'use client';
import { Box } from '@mui/material';
import { Backdrop, Fade } from '@mui/material';

import { memo } from 'react';
interface SidebarBackdropProps {
  open: boolean;
  onClose: () => void;
  zIndex?: number;
  blur?: boolean;
  opacity?: number;
}

/**
 * Componente backdrop/overlay para el sidebar mobile
 * Incluye animaciones de fade y blur opcional
 */
function SidebarBackdrop({ 
  open, 
  onClose, 
  zIndex = 1200,
  blur = true,
  opacity = 0.5
}: SidebarBackdropProps) {
  if (!open) return null;

  return (
    <Fade in={open} timeout={300}>
      <Backdrop
        open={open}
        onClick={onClose}
        sx={{
          zIndex,
          backgroundColor: `rgba(0, 0, 0, ${opacity})`,
          backdropFilter: blur ? 'blur(4px)' : 'none',
          WebkitBackdropFilter: blur ? 'blur(4px)' : 'none',
          
          // Transición suave
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          
          // Animación de entrada
          animation: 'fadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          '@keyframes fadeIn': {
            '0%': {
              opacity: 0,
            },
            '100%': {
              opacity: 1,
            },
          },
          
          // Asegurar que cubra toda la pantalla
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
        aria-hidden="true"
        data-testid="sidebar-backdrop"
      >
        {/* Contenido invisible para asegurar que el backdrop sea clickeable */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
          }}
        />
      </Backdrop>
    </Fade>
  );
}

export default memo(SidebarBackdrop);

