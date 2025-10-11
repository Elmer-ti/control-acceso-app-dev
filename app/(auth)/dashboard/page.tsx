'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { dashboardService } from '@/app/services/dashboard.service';
import {
  Box,
  Card,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Button,
  Divider,
  Skeleton,
} from '@mui/material';
import {
  People as PeopleIcon,
  Home as HomeIcon,
  Book as BookIcon,
  MeetingRoom as MeetingRoomIcon,
  Login as LoginIcon,
  Logout as LogoutIcon,
  Event as EventIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import Link from 'next/link';

interface StatCardProps {
  title: string;
  value: number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

function StatCard({ title, value, subtitle, icon, color, bgColor }: StatCardProps) {
  return (
    <Card 
      sx={{ 
        p: 2.5, 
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
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {title}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
            {value}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            width: 56,
            height: 56,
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
}

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState({
    totalUsuarios: 0,
    totalResidentes: 0,
    visitasHoy: 0,
    visitasActivas: 0,
    visitasExternasHoy: 0,
    visitasExternasActivas: 0,
  });
  const [actividad, setActividad] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingActividad, setLoadingActividad] = useState(true);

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

  useEffect(() => {
    const loadActividad = async () => {
      if (!token) return;

      try {
        const response = await dashboardService.getActividad(token, 10);
        if (response.success && response.data) {
          setActividad(response.data);
        }
      } catch (error) {
        console.error('Error al cargar actividad:', error);
      } finally {
        setLoadingActividad(false);
      }
    };

    loadActividad();
  }, [token]);

  // 🚀 No bloquear toda la página, mostrar skeleton por secciones

  return (
    <Box>
      {/* Título */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'text.primary', mb: 1 }}>
          Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Bienvenido, {user?.nombre} {user?.apellido}
        </Typography>
      </Box>

      {/* Estadísticas */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        {loadingStats ? (
          // 🚀 Skeleton mientras carga
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} sx={{ p: 2.5, height: '100%' }}>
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
          <>
            <StatCard
              title="Total Usuarios"
              value={stats.totalUsuarios}
              icon={<PeopleIcon sx={{ fontSize: 32 }} />}
              color="#9333ea"
              bgColor="rgba(147, 51, 234, 0.1)"
            />
            <StatCard
              title="Total Residentes"
              value={stats.totalResidentes}
              icon={<HomeIcon sx={{ fontSize: 32 }} />}
              color="#1976d2"
              bgColor="rgba(25, 118, 210, 0.1)"
            />
            <StatCard
              title="Visitas Hoy"
              value={stats.visitasHoy}
              subtitle={`${stats.visitasActivas} activas`}
              icon={<BookIcon sx={{ fontSize: 32 }} />}
              color="#4caf50"
              bgColor="rgba(76, 175, 80, 0.1)"
            />
            <StatCard
              title="Visitas Externas"
              value={stats.visitasExternasHoy}
              subtitle={`${stats.visitasExternasActivas} activas`}
              icon={<MeetingRoomIcon sx={{ fontSize: 32 }} />}
              color="#ff9800"
              bgColor="rgba(255, 152, 0, 0.1)"
            />
          </>
        )}
      </Box>

      {/* Actividad Reciente */}
      <Paper 
        sx={{ 
          p: 3, 
          mb: 4,
          borderRadius: 2,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Actividad Reciente
          </Typography>
          <Button 
            size="small" 
            sx={{ textTransform: 'none' }}
            endIcon={<ArrowForwardIcon />}
          >
            Ver todo
          </Button>
        </Box>

        {loadingActividad ? (
          // 🚀 Skeleton mientras carga actividad
          <List sx={{ p: 0 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <ListItem key={i} sx={{ px: 0, py: 2 }}>
                <ListItemAvatar>
                  <Skeleton variant="circular" width={40} height={40} />
                </ListItemAvatar>
                <ListItemText
                  primary={<Skeleton variant="text" width="60%" />}
                  secondary={<Skeleton variant="text" width="40%" />}
                />
              </ListItem>
            ))}
          </List>
        ) : actividad.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
            <Typography>No hay actividad reciente</Typography>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {actividad.map((item, index) => (
              <Box key={item.id}>
                <ListItem sx={{ px: 0, py: 2 }}>
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        bgcolor:
                          item.tipo === 'entrada' ? 'rgba(76, 175, 80, 0.1)' :
                          item.tipo === 'salida' ? 'rgba(244, 67, 54, 0.1)' :
                          item.tipo === 'visita' ? 'rgba(25, 118, 210, 0.1)' :
                          'rgba(158, 158, 158, 0.1)',
                        color:
                          item.tipo === 'entrada' ? '#4caf50' :
                          item.tipo === 'salida' ? '#f44336' :
                          item.tipo === 'visita' ? '#1976d2' :
                          '#9e9e9e',
                      }}
                    >
                      {item.tipo === 'entrada' && <LoginIcon />}
                      {item.tipo === 'salida' && <LogoutIcon />}
                      {item.tipo === 'visita' && <BookIcon />}
                      {item.tipo === 'registro' && <EventIcon />}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {item.descripcion}
                      </Typography>
                    }
                    secondary={
                      item.usuario ? (
                        <Typography variant="caption" color="text.secondary">
                          Por: {item.usuario}
                        </Typography>
                      ) : null
                    }
                  />
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" color="text.secondary">
                      {item.fecha}
                    </Typography>
                    {item.hora && (
                      <Typography variant="caption" display="block" color="text.secondary">
                        {item.hora}
                      </Typography>
                    )}
                  </Box>
                </ListItem>
                {index < actividad.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        )}
      </Paper>

      {/* Accesos Rápidos */}
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Accesos Rápidos
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3 }}>
        <Card
          component={Link}
          href="/usuarios"
          sx={{
            background: 'linear-gradient(135deg, #9333ea 0%, #7c3aed 100%)',
            color: 'white',
            textDecoration: 'none',
            p: 3,
            '&:hover': {
              boxShadow: '0 6px 16px rgba(147, 51, 234, 0.4)',
              transform: 'translateY(-4px)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                Gestionar Usuarios
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Crear y administrar usuarios del sistema
              </Typography>
            </Box>
            <PeopleIcon sx={{ fontSize: 40, opacity: 0.8 }} />
          </Box>
        </Card>

        <Card
          component={Link}
          href="/residentes"
          sx={{
            background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
            color: 'white',
            textDecoration: 'none',
            p: 3,
            '&:hover': {
              boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)',
              transform: 'translateY(-4px)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                Gestionar Residentes
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Administrar información de residentes
              </Typography>
            </Box>
            <HomeIcon sx={{ fontSize: 40, opacity: 0.8 }} />
          </Box>
        </Card>

        <Card
          component={Link}
          href="/visitas"
          sx={{
            background: 'linear-gradient(135deg, #4caf50 0%, #43a047 100%)',
            color: 'white',
            textDecoration: 'none',
            p: 3,
            '&:hover': {
              boxShadow: '0 6px 16px rgba(76, 175, 80, 0.4)',
              transform: 'translateY(-4px)',
            },
            transition: 'all 0.3s ease',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                Gestionar Visitas
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Programar y controlar visitas
              </Typography>
            </Box>
            <BookIcon sx={{ fontSize: 40, opacity: 0.8 }} />
          </Box>
        </Card>
      </Box>
    </Box>
  );
}
