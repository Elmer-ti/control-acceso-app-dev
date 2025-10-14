'use client';

import { useState, useEffect, memo } from 'react';
import { Box, Typography, Tooltip, Alert } from '@mui/material';

interface HeatMapProps {
  token: string;
}

interface HeatMapData {
  day: string;
  timeBlock: string;
  activity: number;
  period: string;
}

// 🚀 OPTIMIZACIÓN: Memoizar el componente HeatMap
const HeatMap = memo(function HeatMap({ token }: HeatMapProps) {
  const [heatMapData, setHeatMapData] = useState<HeatMapData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Días de la semana
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  
  // Bloques de 4 horas
  const timeBlocks = [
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
        // Simular datos del mapa de calor con datos realistas como en la imagen
        const mockData: HeatMapData[] = [];
        
        // Datos de ejemplo basados en la imagen
        const sampleData = [
          // 00:00-03:59
          [8, 4, 12, 7, 15, 3, 1],
          // 04:00-07:59
          [25, 25, 26, 29, 33, 11, 7],
          // 08:00-11:59
          [189, 201, 185, 210, 217, 60, 45],
          // 12:00-15:59
          [178, 189, 168, 183, 200, 53, 35],
          // 16:00-19:59
          [177, 185, 173, 196, 217, 55, 42],
          // 20:00-23:59
          [51, 61, 42, 68, 83, 16, 11]
        ];

        timeBlocks.forEach((block, blockIndex) => {
          days.forEach((day, dayIndex) => {
            mockData.push({
              day,
              timeBlock: block.period,
              activity: sampleData[blockIndex][dayIndex],
              period: block.period
            });
          });
        });

        setHeatMapData(mockData);
        setError(false);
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
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Typography>Cargando mapa de calor...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Título y período */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: '1rem' }}>
          Mapa de Calor - Accesos Registrados (Agrupados cada 4 horas)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
          Última semana
        </Typography>
      </Box>

      {/* Alerta de error si hay datos de ejemplo */}
      {error && (
        <Alert severity="warning" sx={{ mb: 1, py: 0.5 }}>
          <Typography variant="caption">
            Error al cargar los datos del dashboard. Mostrando datos de ejemplo.
          </Typography>
        </Alert>
      )}

      {/* Mapa de calor */}
      <Box sx={{ overflowX: 'auto' }}>
        <Box sx={{ minWidth: 450, maxWidth: '100%' }}>
          {/* Encabezados de días */}
          <Box sx={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 0.5, mb: 0.5 }}>
            <Box></Box> {/* Espacio para etiquetas de tiempo */}
            {days.map((day) => (
              <Box key={day} sx={{ textAlign: 'center', fontWeight: 600, py: 0.5, fontSize: '0.75rem' }}>
                {day}
              </Box>
            ))}
          </Box>

          {/* Filas de tiempo */}
          {timeBlocks.map((block, blockIndex) => (
            <Box key={blockIndex} sx={{ display: 'grid', gridTemplateColumns: '80px repeat(7, 1fr)', gap: 0.5, mb: 0.5 }}>
              {/* Etiqueta de tiempo */}
              <Box sx={{ display: 'flex', alignItems: 'center', fontWeight: 500, fontSize: '0.7rem' }}>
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
                          {activity} accesos registrados
                        </Typography>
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
                        borderRadius: 0.5,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        minHeight: 40,
                        maxHeight: 44,
                        width: '100%',
                        '&:hover': {
                          transform: 'scale(1.05)',
                          boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                        },
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color: getTextColor(activity),
                          fontSize: '0.8rem',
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

      {/* Leyenda */}
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Typography variant="caption" sx={{ mb: 1, fontWeight: 600, display: 'block', fontSize: '0.75rem' }}>
          Leyenda
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 0.25, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', gap: 0.25, alignItems: 'center' }}>
            {[0, 20, 50, 100, 150, 200].map((value, index) => (
              <Box
                key={index}
                sx={{
                  width: 28,
                  height: 24,
                  borderRadius: 0.25,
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
                    fontSize: '0.7rem',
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

export default HeatMap;
