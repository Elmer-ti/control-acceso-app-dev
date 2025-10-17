'use client';
import { People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon } from '@mui/icons-material';
import { Box, Typography, Paper, useTheme, useMediaQuery } from '@mui/material';
import { useEffect, useMemo, useState, memo } from 'react';

import dynamic from 'next/dynamic';
import { useAuth } from '@/app/context/AuthContext';
import { dashboardService } from '@/app/services/dashboard.service';
import ResponsiveStatCard from '@/app/components/dashboard/ResponsiveStatCard';
// Lazy-load del HeatMap responsivo
const ResponsiveHeatMap = dynamic(() => import('@/app/components/dashboard/ResponsiveHeatMap'), { ssr: false });


export default function DashboardPage() {
  const { token } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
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

    loadStats();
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
      title: "Visitas Externas",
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
        gridTemplateColumns: { 
          xs: '1fr', 
          sm: 'repeat(2, 1fr)', 
          lg: 'repeat(4, 1fr)' 
        }, 
        gap: { xs: 1, sm: 1.5, md: 2, lg: 3 }, 
        mb: { xs: 1.5, sm: 2, md: 2.5 },
        // Optimizaciones para mobile
        ...(isMobile && {
          gap: 0.75,
          mb: 1,
        }),
      }}>
        {loadingStats ? (
          // Skeleton loading responsivo
          <>
            {[1, 2, 3, 4].map((i) => (
              <ResponsiveStatCard
                key={i}
                title=""
                value={0}
                icon={<div />}
                color="#000"
                bgColor="#fff"
                loading={true}
              />
            ))}
          </>
        ) : (
          statsCards.map((card, index) => (
            <ResponsiveStatCard
              key={index}
              title={card.title}
              value={card.value}
              subtitle={card.subtitle}
              icon={card.icon}
              color={card.color}
              bgColor={card.bgColor}
              loading={false}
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
