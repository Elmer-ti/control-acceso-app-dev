'use client';
import { People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon, CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import { Box, Paper, Card, Typography, useTheme, useMediaQuery, Fade, Zoom, CircularProgress } from '@mui/material';
import { useEffect, useMemo, useState, memo, useCallback } from 'react';

import dynamic from 'next/dynamic';
import { useAuth } from '@/app/context/AuthContext';
import { dashboardService } from '@/app/services/dashboard.service';
// Lazy-load del HeatMap responsivo
const ResponsiveHeatMap = dynamic(() => import('@/app/components/dashboard/ResponsiveHeatMap'), { ssr: false });


export default function DashboardPage() {
  const { token } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  const [stats, setStats] = useState({
    totalUsuarios: 0,
    totalResidentes: 0,
    visitasHoy: 0,
    visitasActivas: 0,
    visitasExternasHoy: 0,
    visitasExternasActivas: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'updating' | 'success' | 'error'>('idle');

  // 🚀 Optimización: Cargar stats y actividad por separado (no bloquear)
  const loadStats = useCallback(async (isAutoUpdate = false) => {
    if (!token) {
      console.log('⚠️ [DASHBOARD] No hay token disponible');
      return;
    }

    try {
      console.log('🔄 [DASHBOARD] Cargando estadísticas...', { isAutoUpdate });
      if (isAutoUpdate) {
        setIsUpdating(true);
        setUpdateStatus('updating');
      }

      const response = await dashboardService.getStats(token);
      
      if (response.success && response.data) {
        console.log('📊 Datos recibidos del dashboard service:', response.data);
        
        // Verificar si los datos han cambiado para evitar actualizaciones visuales innecesarias
        const hasChanged = JSON.stringify(stats) !== JSON.stringify(response.data);
        
        if (hasChanged) {
          console.log('📊 Datos han cambiado, actualizando estado');
          setStats(response.data);
          setUpdateStatus('success');
          
          // Mostrar estado de éxito por 2 segundos solo si hay cambios
          if (isAutoUpdate) {
            setTimeout(() => setUpdateStatus('idle'), 2000);
          }
        } else {
          console.log('📊 Datos sin cambios, no actualizando estado visual');
          setUpdateStatus('idle');
        }
      } else {
        console.error('❌ Error en respuesta del dashboard service:', response);
        setUpdateStatus('error');
        setTimeout(() => setUpdateStatus('idle'), 3000);
      }
    } catch (error) {
      console.error('Error al cargar stats:', error);
      setUpdateStatus('error');
      setTimeout(() => setUpdateStatus('idle'), 3000);
    } finally {
      setLoadingStats(false);
      setIsUpdating(false);
    }
  }, [token]);

  useEffect(() => {
    // Cargar inicialmente
    loadStats();

    // 🚀 Sincronización automática cada 30 segundos para evitar actualizaciones excesivas
    const interval = setInterval(() => {
      if (token) {
        console.log('🔄 Actualizando stats del dashboard...');
        loadStats(true); // Marcar como actualización automática
      }
    }, 30000); // 30 segundos

    // Limpiar intervalo al desmontar
    return () => clearInterval(interval);
  }, [token, loadStats]);


  // Componente de Card con indicadores visuales - MEMOIZADO
  const StatCard = memo(({ title, value, subtitle, icon, color, bgColor, isUpdating }: any) => {
    console.log(`📋 Card "${title}": value=${value}, subtitle=${subtitle}`);
    return (
    <Zoom in={true} timeout={200}>
      <Card sx={{
        p: 2,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.1s ease',
        transform: isUpdating ? 'scale(1.005)' : 'scale(1)',
        boxShadow: isUpdating ? 2.5 : 2,
        '&:hover': {
          transform: 'scale(1.02)',
          boxShadow: 4,
        }
      }}>
        {/* Indicador de actualización */}
        {isUpdating && (
          <Box sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1
          }}>
            <CircularProgress size={16} thickness={4} />
          </Box>
        )}
        
        {/* Indicador de estado */}
        {updateStatus === 'success' && !isUpdating && (
          <Fade in={true}>
            <Box sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 1
            }}>
              <CheckCircleIcon sx={{ color: '#4caf50', fontSize: 16 }} />
            </Box>
          </Fade>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Box sx={{
            p: 1,
            borderRadius: '50%',
            backgroundColor: bgColor,
            color: color,
            mr: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: isUpdating ? 0.8 : 1,
            transition: 'opacity 0.2s ease'
          }}>
            {icon}
          </Box>
          <Typography variant="h6" sx={{ 
            fontWeight: 'bold', 
            color: '#333',
            opacity: isUpdating ? 0.8 : 1,
            transition: 'opacity 0.2s ease'
          }}>
            {title}
          </Typography>
        </Box>

        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Typography variant="h3" sx={{ 
            fontWeight: 'bold', 
            color: color,
            mb: 0.5,
            opacity: isUpdating ? 0.8 : 1,
            transition: 'opacity 0.2s ease'
          }}>
            {loadingStats ? '...' : value}
          </Typography>
          
          {subtitle && (
            <Typography variant="body2" sx={{ 
              color: 'text.secondary',
              opacity: isUpdating ? 0.7 : 1,
              transition: 'opacity 0.3s ease'
            }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {/* Barra de progreso de actualización */}
        {isUpdating && (
          <Box sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 3,
            backgroundColor: 'rgba(0,0,0,0.1)',
            overflow: 'hidden'
          }}>
            <Box sx={{
              height: '100%',
              backgroundColor: color,
              animation: 'loading 2s ease-in-out infinite',
              '@keyframes loading': {
                '0%': { transform: 'translateX(-100%)' },
                '100%': { transform: 'translateX(100%)' }
              }
            }} />
          </Box>
        )}
      </Card>
    </Zoom>
    );
  });

  // 🚀 OPTIMIZACIÓN: Memoizar las estadísticas para evitar re-renderizados
  const statsCards = useMemo(() => [
    {
      title: "Total Usuarios",
      value: stats.totalUsuarios,
      icon: <PeopleIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />,
      color: "#9333ea",
      bgColor: "rgba(147, 51, 234, 0.1)"
    },
    {
      title: "Total Residentes", 
      value: stats.totalResidentes,
      icon: <HomeIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />,
      color: "#1976d2",
      bgColor: "rgba(25, 118, 210, 0.1)"
    },
    {
      title: "Visitas Hoy",
      value: stats.visitasHoy,
      subtitle: `${stats.visitasActivas} activas`,
      icon: <BookIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />,
      color: "#4caf50",
      bgColor: "rgba(76, 175, 80, 0.1)"
    },
    {
      title: "Entregas y Servicios",
      value: stats.visitasExternasHoy,
      subtitle: `${stats.visitasExternasActivas} activas`,
      icon: <MeetingRoomIcon sx={{ fontSize: { xs: 24, sm: 32 } }} />,
      color: "#ff9800",
      bgColor: "rgba(255, 152, 0, 0.1)"
    }
  ], [stats]);

  return (
    <Box sx={{ 
      px: { xs: 0.5, sm: 1, md: 2 }, 
      py: { xs: 0.5, sm: 1, md: 2 },
      minHeight: '100vh',
      // Optimizaciones para mobile
      ...(isMobile && {
        px: 0.5,
        py: 0.5,
        mx: 0,
      }),
    }}>


      {/* Estadísticas Responsivas */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, 
        gap: { xs: 1.5, sm: 2 }, 
        mb: { xs: 2, sm: 2.5 } 
      }}>
        {loadingStats ? (
          // Skeleton loading responsivo
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} sx={{ p: { xs: 2, sm: 3 } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ 
                      width: '70%', 
                      height: 20, 
                      bgcolor: 'grey.300', 
                      borderRadius: 1, 
                      mb: 1 
                    }} />
                    <Box sx={{ 
                      width: '50%', 
                      height: 40, 
                      bgcolor: 'grey.300', 
                      borderRadius: 1, 
                      mb: 0.5 
                    }} />
                  </Box>
                  <Box sx={{ 
                    width: { xs: 48, sm: 56 }, 
                    height: { xs: 48, sm: 56 }, 
                    borderRadius: 2, 
                    bgcolor: 'grey.300' 
                  }} />
                </Box>
              </Card>
            ))}
          </>
        ) : (
          statsCards.map((card, index) => (
            <StatCard
              key={index}
              title={card.title}
              value={card.value}
              subtitle={card.subtitle}
              icon={card.icon}
              color={card.color}
              bgColor={card.bgColor}
              isUpdating={isUpdating}
            />
          ))
        )}
      </Box>

      {/* Mapa de Calor Responsivo */}
      <Paper 
        sx={{ 
          p: { xs: 1, sm: 1.5, md: 2 }, 
          borderRadius: { xs: 1.5, sm: 2, md: 3 },
          boxShadow: { xs: '0 1px 3px rgba(0,0,0,0.1)', sm: '0 2px 8px rgba(0,0,0,0.15)' },
          bgcolor: 'background.paper',
          border: { xs: 'none', sm: '1px solid' },
          borderColor: { xs: 'transparent', sm: 'divider' },
          // Optimizaciones para mobile
          ...(isMobile && {
            p: 1,
            borderRadius: 1.5,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            mx: -0.5, // Extender ligeramente los bordes
          }),
          // Optimizaciones para desktop
          ...(!isMobile && {
            p: 1.5,
          }),
        }}
      >
        <ResponsiveHeatMap token={token || ''} />
      </Paper>

    </Box>
  );
}
