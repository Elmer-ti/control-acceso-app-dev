'use client';

import React, { Suspense, ReactNode, memo } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';

interface LazyPageProps {
  children: ReactNode;
  fallback?: ReactNode;
  errorFallback?: ReactNode;
}

function LazyPage({ children, fallback }: LazyPageProps) {
  // 🚀 OPTIMIZACIÓN: Fallback mejorado con mensaje
  const defaultFallback = (
    <Box 
      sx={{ 
        display: 'flex', 
        flexDirection: 'column',
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: { xs: '300px', sm: '400px' },
        gap: { xs: 1.5, sm: 2 },
        p: { xs: 2, sm: 3 }
      }}
    >
      <CircularProgress size={{ xs: 32, sm: 40 }} />
      <Typography 
        variant="body2" 
        color="text.secondary"
        sx={{ 
          fontSize: { xs: '0.875rem', sm: '1rem' },
          textAlign: 'center'
        }}
      >
        Cargando contenido...
      </Typography>
    </Box>
  );


  return (
    <Suspense fallback={fallback || defaultFallback}>
      {children}
    </Suspense>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar para evitar re-renders
export default memo(LazyPage);

