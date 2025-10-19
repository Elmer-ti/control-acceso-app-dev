'use client';
import { People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon } from '@mui/icons-material';
import { Box, Paper, Card, Typography, useTheme, useMediaQuery } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';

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

  // 🚀 Optimización: Cargar stats y actividad por separado (no bloquear)
  useEffect(() => {
    const loadStats = async () => {
      if (!token) return;

      try {
        const response = await dashboardService.getStats(token);
        
        if (response.success && response.data) {
          setStats(response.data);
        }
      } catch (error) {
        console.error('Error al cargar stats:', error);
      } finally {
        setLoadingStats(false);
      }
    };

    // Cargar inicialmente
    loadStats();

    // 🚀 Sincronización automática cada 15 segundos
    const interval = setInterval(() => {
      if (token) {
        loadStats();
      }
    }, 15000); // 15 segundos

    // Limpiar intervalo al desmontar
    return () => clearInterval(interval);
  }, [token]);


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
            <Card key={index} sx={{ p: { xs: 2, sm: 3 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography 
                    variant="body2" 
                    color="text.secondary" 
                    sx={{ 
                      mb: 1,
                      fontSize: { xs: '0.75rem', sm: '0.875rem' }
                    }}
                  >
                    {card.title}
                  </Typography>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 'bold', 
                      mb: 0.5,
                      fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                    }}
                  >
                    {card.value}
                  </Typography>
                  {card.subtitle && (
                    <Typography 
                      variant="caption" 
                      color="text.secondary"
                      sx={{ 
                        fontSize: { xs: '0.65rem', sm: '0.75rem' },
                        display: 'block',
                        mt: 0.5
                      }}
                    >
                      {card.subtitle}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ 
                  width: { xs: 48, sm: 56 }, 
                  height: { xs: 48, sm: 56 }, 
                  borderRadius: 2, 
                  bgcolor: card.bgColor, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  color: card.color
                }}>
                  {card.icon}
                </Box>
              </Box>
            </Card>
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
