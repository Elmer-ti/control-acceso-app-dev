'use client';
import { People as PeopleIcon, Home as HomeIcon, Book as BookIcon, MeetingRoom as MeetingRoomIcon, HomeIcon } from '@mui/icons-material';
import { Box, Card, Typography, Paper, Skeleton } from '@mui/material';
import { useEffect, useMemo, useState, memo } from 'react';

import dynamic from 'next/dynamic';
// import { useAuth } from '@/app/context/AuthContext'; // Comentado: imports no utilizados
// import { dashboardService } from '@/app/services/dashboard.service'; // Comentado: imports no utilizados
// Lazy-load del HeatMap para reducir el bundle inicial del dashboard
const HeatMap = dynamic(() => import('@/app/components/dashboard/HeatMap'), { ssr: false });

interface StatCardProps {
  title: string;
  value: number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

// 🚀 OPTIMIZACIÓN: Memoizar StatCard para evitar re-renderizados
const StatCard = memo(function StatCard({ title, value, subtitle, icon, color, bgColor }: StatCardProps) {
  return (
    <Card 
      sx={{ 
        p: { xs: 2, sm: 2.5 }, 
        height: '100%',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          transform: 'translateY(-2px)',
        },
        transition: 'all 0.3s ease',
      }}
    >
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
            {title}
          </Typography>
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 'bold', 
              mb: 0.5,
              fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
            }}
          >
            {value}
          </Typography>
          {subtitle && (
            <Typography 
              variant="caption" 
              color="text.secondary"
              sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            width: { xs: 48, sm: 56 },
            height: { xs: 48, sm: 56 },
            borderRadius: 2,
            bgcolor: bgColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: color,
          }}
        >
          {icon}
        </Box>
      </Box>
    </Card>
  );
});

export default function DashboardPage() {
  const { token } = useAuth();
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
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>

      {/* Estadísticas */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, 
        gap: { xs: 1.5, sm: 2 }, 
        mb: { xs: 2, sm: 2.5 } 
      }}>
        {loadingStats ? (
          // 🚀 Skeleton mientras carga
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton variant="text" width="60%" height={20} />
                    <Skeleton variant="text" width="40%" height={40} sx={{ mt: 1 }} />
                  </Box>
                  <Skeleton variant="circular" width={56} height={56} />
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
            />
          ))
        )}
      </Box>

      {/* Mapa de Calor de Actividad */}
      <Paper 
        sx={{ 
          p: { xs: 1.5, sm: 2 }, 
          mb: { xs: 2, sm: 2.5 },
          borderRadius: 2,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <HeatMap token={token || ''} />
      </Paper>

    </Box>
  );
}
