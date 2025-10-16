'use client';
import { Box, Card, Typography, useTheme, useMediaQuery, Grid, Table } from '@mui/material';
import { useState, useEffect } from 'react';


export function ResponsiveTest() {
  const [screenWidth, setScreenWidth] = useState(0);
  const [screenHeight, setScreenHeight] = useState(0);
  const theme = useTheme();
  const muiMobile = useMediaQuery(theme.breakpoints.down('md'));
  const muiTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  const muiDesktop = useMediaQuery(theme.breakpoints.up('lg'));

  useEffect(() => {
    const updateDimensions = () => {
      setScreenWidth(window.innerWidth);
      setScreenHeight(window.innerHeight);
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const getDeviceType = () => {
    if (muiMobile) return 'Móvil';
    if (muiTablet) return 'Tablet';
    if (muiDesktop) return 'Desktop';
    return 'Widescreen';
  };

  return (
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
              Tipo de dispositivo:
            </Typography>
            <Typography variant="h6">{getDeviceType()}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Material-UI:
            </Typography>
            <Typography variant="h6">
              {muiMobile ? 'Móvil' : muiTablet ? 'Tablet' : 'Desktop'}
            </Typography>
          </Box>
        </Box>
      </Card>

      {/* Test de componentes responsivos */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Test de Componentes Responsivos
        </Typography>
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, 
          gap: 2 
        }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <Card key={item} sx={{ p: 3, textAlign: 'center', bgcolor: 'primary.light', color: 'white' }}>
              <Typography variant="h4" sx={{ fontSize: { xs: '1.5rem', sm: '2rem' } }}>
                Card {item}
              </Typography>
              <Typography variant="body2" sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
                Este es un card de prueba responsivo
              </Typography>
            </Card>
          ))}
        </Box>
      </Card>

      {/* Test de texto responsivo */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Test de Texto Responsivo
        </Typography>
        <Typography 
          variant="h1" 
          gutterBottom
          sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' } }}
        >
          Título H1 Responsivo
        </Typography>
        <Typography 
          variant="h2" 
          gutterBottom
          sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem' } }}
        >
          Título H2 Responsivo
        </Typography>
        <Typography 
          variant="body1" 
          gutterBottom
          sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}
        >
          Este es un párrafo de texto responsivo que debería adaptarse al tamaño de pantalla.
        </Typography>
        <Typography 
          variant="body2"
          sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
        >
          Texto pequeño responsivo para detalles menores.
        </Typography>
      </Card>

      {/* Test de breakpoints específicos */}
      <Card sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Test de Breakpoints Específicos
        </Typography>
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, 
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
  );
}
