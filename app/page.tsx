'use client';
import { Security as SecurityIcon, SecurityIcon } from '@mui/icons-material';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useEffect } from 'react';

// import { useRouter } from 'next/navigation'; // Comentado: imports no utilizados

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // 🚀 LOGS DE IDENTIFICACIÓN DEL PROYECTO ACTUAL
    console.log('🚀 ===========================================');
    console.log('🚀 CONTROLACCESO V2 - PROYECTO ACTUAL');
    console.log('🚀 ===========================================');
    console.log('🚀 Versión: Next.js 15.5.4 + Supabase');
    console.log('🚀 Fecha: ' + new Date().toLocaleString());
    console.log('🚀 Entorno: ' + process.env.NODE_ENV);
    console.log('🚀 Supabase URL: ' + process.env.NEXT_PUBLIC_SUPABASE_URL);
    console.log('🚀 Redirigiendo a /dashboard...');
    console.log('🚀 ===========================================');
    
    // Redirigir después de un breve momento
    router.push('/dashboard');
  }, [router]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 50%, #0d47a1 100%)',
        gap: 3,
      }}
    >
      <SecurityIcon sx={{ fontSize: 80, color: 'white', mb: 2 }} />
      <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold', mb: 2 }}>
        ControlAcceso V2
      </Typography>
      <CircularProgress size={60} sx={{ color: 'white' }} />
      <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)', mt: 2 }}>
        Cargando sistema...
      </Typography>
    </Box>
  );
}
