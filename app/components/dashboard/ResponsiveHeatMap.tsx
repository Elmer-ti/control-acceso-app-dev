'use client';
import { Box, Typography, Tooltip, Alert, useTheme, useMediaQuery, Chip, IconButton } from '@mui/material';
import { Refresh as RefreshIcon } from '@mui/icons-material';
import { useEffect, useState, memo } from 'react';
import { heatmapService, HeatMapData, HeatMapStats } from '@/app/services/heatmap.service';
import { obtenerIntensidadColor, obtenerClaseColor } from '@/app/utils/heatmap.utils';
interface ResponsiveHeatMapProps {
  token: string;
}

// Interface ya importada desde el servicio

/**
 * Componente HeatMap completamente responsivo
 * Optimizado para mobile, tablet y desktop
 */
const ResponsiveHeatMap = memo(function ResponsiveHeatMap({ token }: ResponsiveHeatMapProps) {
  console.log('🎯 ResponsiveHeatMap renderizado, token:', token ? 'presente' : 'ausente');
  
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [heatMapData, setHeatMapData] = useState<HeatMapData[]>([]);
  const [stats, setStats] = useState<HeatMapStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Días de la semana con fechas reales
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  
  // Obtener fechas de los datos del heatmap
  const obtenerFechasDelHeatmap = () => {
    if (heatMapData.length === 0) {
      return days.map((dia, index) => ({
        dia,
        fecha: '',
        fechaFormateada: ''
      }));
    }
    
    // Obtener fechas únicas de los datos del heatmap, ordenadas por día
    const fechasPorDia = {};
    heatMapData.forEach(item => {
      if (!fechasPorDia[item.day]) {
        fechasPorDia[item.day] = {
          fecha: item.fechaReal,
          fechaFormateada: item.fechaFormateada
        };
      }
    });
    
    return days.map(dia => ({
      dia,
      fecha: fechasPorDia[dia]?.fecha || '',
      fechaFormateada: fechasPorDia[dia]?.fechaFormateada || ''
    }));
  };
  
  const fechasSemana = obtenerFechasDelHeatmap();
  
  // Debug: Monitorear cambios en el token
  useEffect(() => {
    console.log('🔍 Token cambió:', token ? 'presente' : 'ausente');
  }, [token]);

  // Debug: Monitorear cambios en los datos del heatmap
  useEffect(() => {
    if (heatMapData.length > 0) {
      console.log('🔍 [HEATMAP] Datos del heatmap actualizados:', heatMapData.length, 'celdas');
      
      // Mostrar datos del miércoles en el bloque 20:00-23:59
      const datosMiercoles = heatMapData.filter(d => d.day === 'Mié' && d.timeBlock === '20:00-23:59');
      if (datosMiercoles.length > 0) {
        console.log('🔍 [DEBUG] Datos del miércoles 20:00-23:59:', datosMiercoles[0]);
      }
      
      // Mostrar fechas calculadas
      console.log('🔍 [HEATMAP] Fechas calculadas:', fechasSemana);
    }
  }, [heatMapData]);

  // Función principal de actualización del heatmap
  const actualizarHeatmapAccesos = async () => {
    try {
      console.log('🔄 [HEATMAP] Iniciando actualización automática...');
      
      if (!token) {
        console.warn('⚠️ [HEATMAP] No hay token disponible');
        return;
      }

      setLoading(true);
      const response = await heatmapService.getHeatMapData(token);
      
      if (response.success && response.data) {
        setHeatMapData(response.data);
        setStats(response.stats || null);
        setError(false);
        setLastUpdate(new Date());
        console.log('✅ [HEATMAP] Actualización automática completada');
      } else {
        console.error('❌ [HEATMAP] Error en respuesta:', response.error);
        setError(true);
      }
    } catch (error) {
      console.error('❌ [HEATMAP] Error en actualización automática:', error);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  // Función para recargar manualmente con actualización automática
  const handleManualRefresh = async () => {
    if (!token) {
      console.log('⚠️ [HEATMAP] No hay token, saltando recarga manual');
      return;
    }
    
    try {
      setRefreshing(true);
      console.log('🔄 [HEATMAP] Recarga manual iniciada...');
      console.log('🔍 [HEATMAP] Token presente:', !!token);
      
      const response = await heatmapService.getHeatMapData(token);
      
      if (response.success && response.data) {
        console.log('📊 [HEATMAP] Datos recibidos en recarga manual:', response.data.length, 'celdas');
        console.log('📊 [HEATMAP] Stats recibidos:', response.stats);
        
        // Verificar si hay cambios en los datos
        const celdasConActividad = response.data.filter(cell => cell.activity > 0);
        console.log('🔍 [HEATMAP] Celdas con actividad en recarga manual:', celdasConActividad.length);
        
        setHeatMapData(response.data);
        setStats(response.stats || null);
        setError(false);
        setLastUpdate(new Date());
        console.log('✅ [HEATMAP] Recarga manual exitosa:', response.data.length, 'celdas');
        console.log('📊 [HEATMAP] Total accesos:', response.stats?.totalAccesos || 0);
        console.log('🕐 [HEATMAP] Última actualización manual:', new Date().toISOString());
      } else {
        console.error('❌ [HEATMAP] Error al recargar:', response.error);
        setError(true);
      }
    } catch (error) {
      console.error('❌ [HEATMAP] Error al recargar:', error);
      setError(true);
    } finally {
      setRefreshing(false);
    }
  };

  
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

  // Cargar datos al montar el componente
  useEffect(() => {
    console.log('🔍 [HEATMAP] ResponsiveHeatMap useEffect ejecutado, token:', token ? 'presente' : 'ausente');
    
    const loadHeatMapData = async () => {
      if (!token) {
        console.log('⚠️ [HEATMAP] No hay token, saltando carga del heatmap');
        return;
      }

      try {
        console.log('🔄 [HEATMAP] Cargando datos del heatmap...');
        setLoading(true);
        const response = await heatmapService.getHeatMapData(token);
        
        if (response.success && response.data) {
          setHeatMapData(response.data);
          setStats(response.stats || null);
          setError(false);
          setLastUpdate(new Date());
          console.log('✅ [HEATMAP] Heatmap cargado exitosamente con', response.data.length, 'celdas');
          console.log('📊 [HEATMAP] Total accesos:', response.stats?.totalAccesos || 0);
        } else {
          console.error('❌ [HEATMAP] Error al cargar datos del mapa de calor:', response.error);
          setError(true);
        }
      } catch (error) {
        console.error('❌ [HEATMAP] Error al cargar datos del mapa de calor:', error);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    // Cargar inicialmente
    console.log('🚀 [HEATMAP] Cargando heatmap inicialmente...');
    loadHeatMapData();
  }, [token]);

  // Actualización automática cada 10 segundos (para pruebas)
  useEffect(() => {
    if (!token) {
      console.log('⚠️ [HEATMAP] No hay token, saltando configuración de actualización automática');
      return;
    }

    console.log('⏰ [HEATMAP] Configurando actualización automática cada 60 segundos...');
    console.log('🔍 [HEATMAP] Token presente para actualización automática:', !!token);
    
    const intervalo = setInterval(() => {
      console.log('🔄 [HEATMAP] Ejecutando actualización automática...');
      console.log('🕐 [HEATMAP] Timestamp de actualización automática:', new Date().toISOString());
      actualizarHeatmapAccesos();
    }, 60000); // 60000ms = 60 segundos
    
    return () => {
      console.log('🧹 [HEATMAP] Limpiando intervalo de actualización automática');
      clearInterval(intervalo);
    };
  }, [token]);

  // Función para obtener clase de color según la intensidad (especificación exacta)
  const obtenerClaseColor = (valor: number): string => {
    if (valor === 0) return 'color-0';
    if (valor <= 20) return 'color-20';
    if (valor <= 50) return 'color-50';
    if (valor <= 100) return 'color-100';
    if (valor <= 150) return 'color-150';
    return 'color-200';
  };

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

  // Función mejorada para colores del heatmap usando utilidades
  const getHeatmapColor = (activity: number, maxActivity: number) => {
    const intensidad = obtenerIntensidadColor(activity, maxActivity);
    const clase = obtenerClaseColor(activity);
    
    // Mapear clases a colores específicos
    const colores = {
      'color-0': '#f8f9fa',
      'color-20': '#e3f2fd',
      'color-50': '#bbdefb',
      'color-100': '#90caf9',
      'color-150': '#64b5f6',
      'color-200': '#2196f3'
    };
    
    return colores[clase as keyof typeof colores] || '#f8f9fa';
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
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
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
          {lastUpdate && (
            <Typography 
              variant="caption" 
              color="text.secondary"
              sx={{ fontSize: '0.7rem' }}
            >
              Actualizado: {lastUpdate.toLocaleTimeString()}
            </Typography>
          )}
          <Tooltip title="Recargar datos del heatmap">
            <IconButton 
              size="small" 
              onClick={handleManualRefresh}
              disabled={refreshing || loading}
              sx={{ 
                width: 24, 
                height: 24,
                color: 'primary.main',
                '&:hover': {
                  backgroundColor: 'primary.light',
                  color: 'white'
                }
              }}
            >
              <RefreshIcon 
                fontSize="small" 
                sx={{ 
                  animation: refreshing ? 'spin 1s linear infinite' : 'none',
                  '@keyframes spin': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' }
                  }
                }}
              />
            </IconButton>
          </Tooltip>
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
            {fechasSemana.map((diaInfo, index) => (
              <Box 
                key={diaInfo.dia} 
                sx={{ 
                  textAlign: 'center', 
                  fontWeight: 600, 
                  py: { xs: 0.25, sm: 0.5 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem' },
                  color: 'text.secondary',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.25
                }}
              >
                <Box sx={{ fontWeight: 600 }}>
                  {diaInfo.dia}
                </Box>
                <Box sx={{ 
                  fontSize: { xs: '0.6rem', sm: '0.65rem' },
                  color: 'text.disabled',
                  fontWeight: 500
                }}>
                  {diaInfo.fechaFormateada}
                </Box>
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
                        {data && data.detalles ? (
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                              Total: {data.detalles.total} accesos
                            </Typography>
                            <Typography variant="caption" display="block">
                              {data.detalles.entradasalida} accesos automáticos
                            </Typography>
                            <Typography variant="caption" display="block">
                              {data.detalles.visita} visitas
                            </Typography>
                            <Typography variant="caption" display="block">
                              {data.detalles.entrega_servicio} entregas
                            </Typography>
                            {data.detalles.sincronizados > 0 && (
                              <Typography variant="caption" display="block" sx={{ color: 'success.main', fontWeight: 'bold' }}>
                                {data.detalles.sincronizados} sincronizados
                              </Typography>
                            )}
                          </Box>
                        ) : (
                          <Typography variant="body2">
                            {activity} accesos totales
                          </Typography>
                        )}
                      </Box>
                    }
                    arrow
                    enterDelay={300}
                    leaveDelay={100}
                    disableHoverListener={false}
                    disableFocusListener={false}
                    disableTouchListener={false}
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
