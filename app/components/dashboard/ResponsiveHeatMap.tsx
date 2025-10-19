'use client';
import { Box, Typography, Tooltip, Alert, useTheme, useMediaQuery, Chip } from '@mui/material';
import { useEffect, useState, memo } from 'react';
import { heatmapService, HeatMapData, HeatMapStats } from '@/app/services/heatmap.service';
interface ResponsiveHeatMapProps {
  token: string;
}

// Interface ya importada desde el servicio

/**
 * Componente HeatMap completamente responsivo
 * Optimizado para mobile, tablet y desktop
 */
const ResponsiveHeatMap = memo(function ResponsiveHeatMap({ token }: ResponsiveHeatMapProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [heatMapData, setHeatMapData] = useState<HeatMapData[]>([]);
  const [stats, setStats] = useState<HeatMapStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Días de la semana
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  
  // Bloques de tiempo responsivos
  const timeBlocks = isMobile ? [
    { start: 0, end: 6, period: '00:00-05:59' },
    { start: 6, end: 12, period: '06:00-11:59' },
    { start: 12, end: 18, period: '12:00-17:59' },
    { start: 18, end: 24, period: '18:00-23:59' },
  ] : [
    { start: 0, end: 4, period: '00:00-03:59' },
    { start: 4, end: 8, period: '04:00-07:59' },
    { start: 8, end: 12, period: '08:00-11:59' },
    { start: 12, end: 16, period: '12:00-15:59' },
    { start: 16, end: 20, period: '16:00-19:59' },
    { start: 20, end: 24, period: '20:00-23:59' },
  ];

  useEffect(() => {
    const loadHeatMapData = async () => {
      if (!token) return;

      try {
        setLoading(true);
        const response = await heatmapService.getHeatMapData(token);
        
        if (response.success && response.data) {
          setHeatMapData(response.data);
          setStats(response.stats || null);
          setError(false);
        } else {
          console.error('Error al cargar datos del mapa de calor:', response.error);
          setError(true);
        }
      } catch (error) {
        console.error('Error al cargar datos del mapa de calor:', error);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    loadHeatMapData();
  }, [token]);

  const getIntensityColor = (activity: number) => {
    if (activity === 0) return '#f8f9fa';
    if (activity <= 20) return '#e3f2fd';
    if (activity <= 50) return '#bbdefb';
    if (activity <= 100) return '#90caf9';
    if (activity <= 150) return '#64b5f6';
    if (activity <= 200) return '#42a5f5';
    return '#2196f3';
  };

  const getTextColor = (activity: number) => {
    return activity > 100 ? '#ffffff' : '#333333';
  };

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: { xs: 300, sm: 400 },
        p: 2
      }}>
        <Typography variant="body2" color="text.secondary">
          Cargando mapa de calor...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header responsivo */}
      <Box sx={{ 
        display: 'flex', 
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between', 
        alignItems: { xs: 'flex-start', sm: 'center' },
        mb: { xs: 1.5, sm: 1.5, md: 2 },
        gap: { xs: 0.5, sm: 0 },
        // Optimizaciones para mobile
        ...(isMobile && {
          mb: 1,
          gap: 0.5,
        }),
        // Optimizaciones para desktop
        ...(!isMobile && {
          mb: 1.5,
        }),
      }}>
        <Typography 
          variant="subtitle1" 
          sx={{ 
            fontWeight: 600, 
            fontSize: { xs: '0.9rem', sm: '1rem' },
            lineHeight: 1.3,
          }}
        >
          {isMobile ? 'Actividad Semanal' : 'Mapa de Calor - Accesos por Bloque de Tiempo'}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {stats && (
            <Chip 
              label={`${stats.totalAccesos} accesos`}
              size="small" 
              sx={{ 
                fontSize: '0.7rem',
                height: 24,
                bgcolor: 'success.50',
                color: 'success.main',
              }} 
            />
          )}
          <Chip 
            label="Última semana" 
            size="small" 
            sx={{ 
              fontSize: '0.7rem',
              height: 24,
              bgcolor: 'primary.50',
              color: 'primary.main',
            }} 
          />
        </Box>
      </Box>

      {/* Alerta de error */}
      {error && (
        <Alert severity="warning" sx={{ mb: 2, py: 0.5 }}>
          <Typography variant="caption">
            Error al cargar los datos del mapa de calor. Verifica tu conexión.
          </Typography>
        </Alert>
      )}

      {/* Mapa de calor responsivo */}
      <Box sx={{ 
        overflowX: 'auto',
        overflowY: 'hidden',
        // Optimizaciones para mobile
        ...(isMobile && {
          padding: '0 8px',
          margin: '0 -8px',
        }),
        '&::-webkit-scrollbar': {
          height: { xs: 4, sm: 6 },
        },
        '&::-webkit-scrollbar-track': {
          bgcolor: 'grey.100',
          borderRadius: { xs: 1, sm: 1.5 },
        },
        '&::-webkit-scrollbar-thumb': {
          bgcolor: 'grey.400',
          borderRadius: { xs: 1, sm: 1.5 },
        },
        '&::-webkit-scrollbar-thumb:hover': {
          bgcolor: 'grey.600',
        },
      }}>
        <Box sx={{ 
          minWidth: { xs: 320, sm: 450 },
          maxWidth: '100%',
        }}>
          {/* Encabezados de días */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '60px repeat(7, 1fr)', sm: '80px repeat(7, 1fr)' },
            gap: { xs: 0.25, sm: 0.5 },
            mb: { xs: 0.25, sm: 0.5 }
          }}>
            <Box></Box>
            {days.map((day) => (
              <Box 
                key={day} 
                sx={{ 
                  textAlign: 'center', 
                  fontWeight: 600, 
                  py: { xs: 0.25, sm: 0.5 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem' },
                  color: 'text.secondary',
                }}
              >
                {day}
              </Box>
            ))}
          </Box>

          {/* Filas de tiempo */}
          {timeBlocks.map((block, blockIndex) => (
            <Box 
              key={blockIndex} 
              sx={{ 
                display: 'grid', 
                gridTemplateColumns: { xs: '60px repeat(7, 1fr)', sm: '80px repeat(7, 1fr)' },
                gap: { xs: 0.25, sm: 0.5 },
                mb: { xs: 0.25, sm: 0.5 }
              }}
            >
              {/* Etiqueta de tiempo */}
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                fontWeight: 500, 
                fontSize: { xs: '0.6rem', sm: '0.7rem' },
                color: 'text.secondary',
                lineHeight: 1.2,
              }}>
                {block.period}
              </Box>
              
              {/* Celdas de datos */}
              {days.map((day, _) => {
                const data = heatMapData.find(d => d.day === day && d.timeBlock === block.period);
                const activity = data?.activity || 0;
                
                return (
                  <Tooltip
                    key={`${day}-${block.period}`}
                    title={
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                          {day} - {block.period}
                        </Typography>
                        <Typography variant="body2">
                          {activity} accesos totales
                        </Typography>
                        {data && (
                          <>
                            <Typography variant="caption" display="block">
                              • {data.visitas} visitas
                            </Typography>
                            <Typography variant="caption" display="block">
                              • {data.entregas} entregas
                            </Typography>
                            <Typography variant="caption" display="block">
                              • {data.residentes} accesos residentes
                            </Typography>
                          </>
                        )}
                      </Box>
                    }
                    arrow
                  >
                    <Box
                      sx={{
                        aspectRatio: '1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: getIntensityColor(activity),
                        border: '1px solid #e0e0e0',
                        borderRadius: { xs: 0.25, sm: 0.5 },
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        minHeight: { xs: 28, sm: 32, md: 36 },
                        maxHeight: { xs: 32, sm: 36, md: 40 },
                        width: '100%',
                        // Optimizaciones para mobile
                        ...(isMobile && {
                          minHeight: 32,
                          maxHeight: 36,
                          borderRadius: 0.5,
                          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
                        }),
                        // Optimizaciones para desktop
                        ...(!isMobile && {
                          minHeight: 36,
                          maxHeight: 40,
                        }),
                        '&:hover': {
                          transform: { xs: 'scale(1.02)', sm: 'scale(1.05)' },
                          boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.15)', sm: '0 4px 12px rgba(0,0,0,0.2)' },
                        },
                        '&:active': {
                          transform: { xs: 'scale(0.98)', sm: 'scale(0.95)' },
                        },
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: getTextColor(activity),
                          fontSize: { xs: '0.7rem', sm: '0.8rem' },
                          lineHeight: 1,
                        }}
                      >
                        {activity}
                      </Typography>
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          ))}
        </Box>
      </Box>

      {/* Leyenda responsiva */}
      <Box sx={{ 
        mt: { xs: 1.5, sm: 1.5, md: 2 }, 
        textAlign: 'center',
        // Optimizaciones para mobile
        ...(isMobile && {
          mt: 1,
        }),
        // Optimizaciones para desktop
        ...(!isMobile && {
          mt: 1.5,
        }),
      }}>
        <Typography 
          variant="caption" 
          sx={{ 
            mb: 1, 
            fontWeight: 600, 
            display: 'block', 
            fontSize: { xs: '0.7rem', sm: '0.75rem' },
            color: 'text.secondary',
          }}
        >
          Leyenda
        </Typography>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          gap: { xs: 0.25, sm: 0.5 },
          flexWrap: 'wrap',
          overflowX: 'auto',
          pb: 1,
        }}>
          <Box sx={{ display: 'flex', gap: { xs: 0.25, sm: 0.5 }, alignItems: 'center' }}>
            {[0, 20, 50, 100, 150, 200].map((value, index) => (
              <Box
                key={index}
                sx={{
                  width: { xs: 24, sm: 28 },
                  height: { xs: 20, sm: 24 },
                  borderRadius: 0.125,
                  bgcolor: getIntensityColor(value),
                  border: '1px solid #e0e0e0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    fontSize: { xs: '0.6rem', sm: '0.7rem' },
                    fontWeight: 600,
                    color: 'inherit',
                    lineHeight: 1,
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {value === 0 ? '0' : value === 200 ? '200+' : value}
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

export default ResponsiveHeatMap;
