'use client';
import { People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon, CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import { Box, Paper, Card, Typography, useTheme, useMediaQuery, Fade, Zoom, CircularProgress } from '@mui/material';
import { useMemo, memo } from 'react';

import dynamic from 'next/dynamic';
import { useAuth } from '@/app/context/AuthContext';
import { useOptimizedDashboard } from '@/app/hooks/useOptimizedDashboard';
// Lazy-load del HeatMap responsivo
const ResponsiveHeatMap = dynamic(() => import('@/app/components/dashboard/ResponsiveHeatMap'), { ssr: false });


export default function DashboardPage() {
  const { token } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // 🚀 OPTIMIZACIÓN: Usar hook optimizado para evitar re-renders innecesarios
  const { stats, loadingStats, isUpdating, updateStatus } = useOptimizedDashboard(token);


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
        transition: 'all 0.3s ease',
        // Remover transformaciones visuales que causan parpadeo
        '&:hover': {
          transform: 'scale(1.02)',
          boxShadow: 4,
        }
      }}>
        {/* Indicador de actualización - solo mostrar en carga inicial */}
        {isUpdating && !loadingStats && (
          <Box sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1,
            opacity: 0.6
          }}>
            <CircularProgress size={12} thickness={3} />
          </Box>
        )}
        
        {/* Indicador de estado - solo mostrar brevemente */}
        {updateStatus === 'success' && !isUpdating && (
          <Fade in={true} timeout={500}>
            <Box sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 1
            }}>
              <CheckCircleIcon sx={{ color: '#4caf50', fontSize: 14 }} />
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
            // Remover cambios de opacidad que causan parpadeo
            transition: 'all 0.3s ease'
          }}>
            {icon}
          </Box>
          <Typography variant="h6" sx={{ 
            fontWeight: 'bold', 
            color: '#333',
            transition: 'all 0.3s ease'
          }}>
            {title}
          </Typography>
        </Box>

        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <Typography variant="h3" sx={{ 
            fontWeight: 'bold', 
            color: color,
            mb: 0.5,
            transition: 'all 0.3s ease'
          }}>
            {loadingStats ? '...' : value}
          </Typography>
          
          {subtitle && (
            <Typography variant="body2" sx={{ 
              color: 'text.secondary',
              transition: 'all 0.3s ease'
            }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {/* Remover barra de progreso que causa parpadeo visual */}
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
