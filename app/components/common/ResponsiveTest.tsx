'use client';

import React from 'react';
import { Box, Card, Typography, useTheme, useMediaQuery } from '@mui/material';
import { ResponsiveContainer } from './ResponsiveContainer';
import { ResponsiveGrid } from './ResponsiveGrid';
import { ResponsiveText } from './ResponsiveText';
import { useResponsive } from '@/app/lib/hooks/useResponsive';

export function ResponsiveTest() {
  const { isMobile, isTablet, isDesktop, screenWidth, screenHeight } = useResponsive();
  const theme = useTheme();
  const muiMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <ResponsiveContainer maxWidth="full" padding={true}>
      <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
        <Typography 
          variant="h4" 
          gutterBottom
          sx={{ 
            fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' },
            mb: { xs: 2, sm: 3 }
          }}
        >
          Test de Diseño Responsivo
        </Typography>

        {/* Información del dispositivo */}
        <Card sx={{ p: { xs: 2, sm: 3 }, mb: { xs: 2, sm: 3 } }}>
          <Typography 
            variant="h6" 
            gutterBottom
            sx={{ 
              fontSize: { xs: '1.1rem', sm: '1.25rem' },
              mb: { xs: 1.5, sm: 2 }
            }}
          >
            Información del Dispositivo
          </Typography>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            gap: { xs: 1.5, sm: 2 }
          }}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Ancho de pantalla:
              </Typography>
              <Typography variant="h6">{screenWidth}px</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Alto de pantalla:
              </Typography>
              <Typography variant="h6">{screenHeight}px</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Hook personalizado:
              </Typography>
              <Typography variant="h6">
                {isMobile ? 'Móvil' : isTablet ? 'Tablet' : isDesktop ? 'Desktop' : 'Widescreen'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Material-UI:
              </Typography>
              <Typography variant="h6">
                {muiMobile ? 'Móvil' : 'Desktop'}
              </Typography>
            </Box>
          </Box>
        </Card>

        {/* Test de componentes responsivos */}
        <Card sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Test de Componentes Responsivos
          </Typography>

          <ResponsiveGrid cols={4} gap="md">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <Card key={item} sx={{ p: 3, textAlign: 'center', bgcolor: 'primary.light', color: 'white' }}>
                <ResponsiveText variant="h4">Card {item}</ResponsiveText>
                <ResponsiveText variant="body">
                  Este es un card de prueba responsivo
                </ResponsiveText>
              </Card>
            ))}
          </ResponsiveGrid>
        </Card>

        {/* Test de texto responsivo */}
        <Card sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Test de Texto Responsivo
          </Typography>
          <ResponsiveText variant="h1" gutterBottom>
            Título H1 Responsivo
          </ResponsiveText>
          <ResponsiveText variant="h2" gutterBottom>
            Título H2 Responsivo
          </ResponsiveText>
          <ResponsiveText variant="body" gutterBottom>
            Este es un párrafo de texto responsivo que debería adaptarse al tamaño de pantalla.
          </ResponsiveText>
          <ResponsiveText variant="small">
            Texto pequeño responsivo para detalles menores.
          </ResponsiveText>
        </Card>

        {/* Test de breakpoints específicos */}
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Test de Breakpoints Específicos
          </Typography>
          <Box sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
              lg: 'repeat(4, 1fr)'
            },
            gap: 2
          }}>
            <Box sx={{ bgcolor: 'success.light', p: 2, borderRadius: 1 }}>
              <Typography>xs: 1 columna</Typography>
              <Typography variant="caption">sm: 2 columnas</Typography>
            </Box>
            <Box sx={{ bgcolor: 'warning.light', p: 2, borderRadius: 1 }}>
              <Typography>md: 3 columnas</Typography>
              <Typography variant="caption">lg: 4 columnas</Typography>
            </Box>
            <Box sx={{ bgcolor: 'info.light', p: 2, borderRadius: 1 }}>
              <Typography>Breakpoint</Typography>
              <Typography variant="caption">Test</Typography>
            </Box>
            <Box sx={{ bgcolor: 'error.light', p: 2, borderRadius: 1 }}>
              <Typography>Component</Typography>
              <Typography variant="caption">Grid</Typography>
            </Box>
          </Box>
        </Card>
      </Box>
    </ResponsiveContainer>
  );
}
