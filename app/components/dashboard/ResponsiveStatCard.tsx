'use client';
import { Card, Typography, Box, useTheme, useMediaQuery, Skeleton } from '@mui/material';
import { CardContent } from '@mui/material';

import { memo } from 'react';
interface ResponsiveStatCardProps {
  title: string;
  value: number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  loading?: boolean;
}

/**
 * Componente StatCard completamente responsivo
 * Optimizado para mobile, tablet y desktop
 */
const ResponsiveStatCard = memo(function ResponsiveStatCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color, 
  bgColor,
  loading = false 
}: ResponsiveStatCardProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  if (loading) {
    return (
      <Card 
        sx={{ 
          height: '100%',
          borderRadius: { xs: 1, sm: 1.5 },
          boxShadow: { xs: 1, sm: 2 },
          transition: 'all 0.3s ease',
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton variant="text" width="70%" height={20} />
              <Skeleton variant="text" width="50%" height={40} sx={{ mt: 1 }} />
              {subtitle && <Skeleton variant="text" width="40%" height={16} sx={{ mt: 0.5 }} />}
            </Box>
            <Skeleton variant="circular" width={48} height={48} />
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      sx={{ 
        height: '100%',
        minHeight: { xs: 100, sm: 120, md: 140 },
        borderRadius: { xs: 1, sm: 1.5 },
        boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
        transition: 'all 0.3s ease',
        cursor: 'pointer',
        // Optimizaciones para mobile
        ...(isMobile && {
          minHeight: 100,
          height: 'auto',
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.8) 100%)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        }),
        '&:hover': {
          transform: { xs: 'none', sm: 'translateY(-4px)' },
          boxShadow: { xs: '0 4px 16px rgba(0,0,0,0.15)', sm: '0 8px 24px rgba(0,0,0,0.2)' },
        },
      }}
    >
      <CardContent sx={{ 
        p: { xs: 1, sm: 1.5, md: 1.5, lg: 2 },
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        // Optimizaciones para mobile
        ...(isMobile && {
          minHeight: 100,
          p: 1,
        }),
        // Optimizaciones para desktop
        ...(isTablet && {
          p: 1.5,
        }),
        ...(!isMobile && !isTablet && {
          p: 1.5,
        }),
      }}>
        {/* Contenido principal */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: { xs: 'flex-start', sm: 'flex-start' },
          mb: { xs: 0.5, sm: 1, md: 1.5 },
          // Optimizaciones para mobile
          ...(isMobile && {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 0.5,
            width: '100%',
          }),
        }}>
          <Box sx={{ 
            flexGrow: 1, 
            minWidth: 0,
            // Optimizaciones para mobile
            ...(isMobile && {
              width: '100%',
            }),
          }}>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                mb: { xs: 0.25, sm: 0.5, md: 1 },
                fontSize: { xs: '0.65rem', sm: '0.7rem', md: '0.75rem', lg: '0.875rem' },
                fontWeight: 600,
                lineHeight: 1.2,
                // Optimizaciones para mobile
                ...(isMobile && {
                  textTransform: 'uppercase',
                  letterSpacing: '0.3px',
                  fontSize: '0.6rem',
                }),
              }}
            >
              {title}
            </Typography>
            <Typography 
              variant="h4" 
              sx={{ 
                fontWeight: 'bold', 
                mb: { xs: 0.25, sm: 0.5 },
                fontSize: { xs: '1.1rem', sm: '1.3rem', md: '1.5rem', lg: '1.75rem' },
                lineHeight: 1.1,
                color: 'text.primary',
                // Optimizaciones para mobile
                ...(isMobile && {
                  fontSize: '1.2rem',
                  fontWeight: 700,
                }),
                // Optimizaciones para desktop
                ...(!isMobile && {
                  fontSize: '1.5rem',
                  fontWeight: 700,
                }),
              }}
            >
              {value.toLocaleString()}
            </Typography>
            {subtitle && (
              <Typography 
                variant="caption" 
                color="text.secondary"
                sx={{ 
                  fontSize: { xs: '0.55rem', sm: '0.6rem', md: '0.65rem', lg: '0.75rem' },
                  fontWeight: 500,
                  display: 'block',
                  mt: { xs: 0.25, sm: 0.5 },
                  // Optimizaciones para mobile
                  ...(isMobile && {
                    fontSize: '0.55rem',
                    opacity: 0.7,
                    fontWeight: 500,
                  }),
                }}
              >
                {subtitle}
              </Typography>
            )}
          </Box>
          
          {/* Icono responsivo */}
          <Box
            sx={{
              width: { xs: 32, sm: 36, md: 40, lg: 44 },
              height: { xs: 32, sm: 36, md: 40, lg: 44 },
              borderRadius: { xs: 1, sm: 1.5, md: 2 },
              bgcolor: bgColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: color,
              flexShrink: 0,
              ml: { xs: 1, sm: 1.5, md: 1.5 },
              // Optimizaciones para mobile
              ...(isMobile && {
                width: 32,
                height: 32,
                borderRadius: 0.75,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                ml: 1,
              }),
              // Optimizaciones para desktop
              ...(!isMobile && {
                width: 40,
                height: 40,
                ml: 1.5,
              }),
            }}
          >
            {icon}
          </Box>
        </Box>

        {/* Indicador de tendencia (opcional) */}
        {!isMobile && (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            mt: 'auto',
            pt: 1,
            borderTop: '1px solid',
            borderColor: 'divider',
            opacity: 0.7,
          }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
              Última actualización
            </Typography>
            <Box sx={{ 
              width: 8, 
              height: 8, 
              borderRadius: '50%', 
              bgcolor: 'success.main' 
            }} />
          </Box>
        )}
      </CardContent>
    </Card>
  );
});

export default ResponsiveStatCard;
