'use client';
import { Box, Typography, Button, Alert, Paper, CircularProgress, TextField, Container, InputAdornment } from '@mui/material';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { Person as PersonIcon, Lock as LockIcon, Security as SecurityIcon, ArrowForward as ArrowForwardIcon } from '@mui/icons-material';
export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirigir si ya está autenticado
  useEffect(() => {
    // 🚀 Solo redirigir si realmente está autenticado Y no está cargando
    // Y tiene tanto user como token (doble verificación)
    if (isAuthenticated && !authLoading) {
      // Pequeño delay para evitar redirección durante logout
      const timer = setTimeout(() => {
        router.push('/dashboard');
      }, 200);
      
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(formData.username, formData.password);

      if (result.success) {
        router.push('/dashboard');
      } else {
        setError(result.message || 'Error al iniciar sesión');
      }
    } catch (err) {
      setError('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Container maxWidth="lg">
        <Paper
          elevation={3}
          sx={{
            minHeight: '80vh',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' }, minHeight: '80vh' }}>
            {/* Panel Izquierdo - Gradiente Azul */}
            <Box
              sx={{
                background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 50%, #0d47a1 100%)',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                p: { xs: 4, md: 6 },
              }}
            >
              {/* Formas abstractas de fondo */}
              <Box
                sx={{
                  position: 'absolute',
                  top: -50,
                  left: -50,
                  width: 200,
                  height: 200,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255, 255, 255, 0.1)',
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  bottom: -30,
                  right: -30,
                  width: 150,
                  height: 150,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255, 255, 255, 0.1)',
                }}
              />

              {/* Contenido del panel izquierdo */}
              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Typography
                  variant="h3"
                  sx={{
                    color: 'white',
                    fontWeight: 'bold',
                    mb: 2,
                    textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                  }}
                >
                  BIENVENIDO
                </Typography>
                <Box
                  sx={{
                    width: 60,
                    height: 4,
                    bgcolor: 'white',
                    mb: 3,
                  }}
                />
                <Typography
                  variant="h6"
                  sx={{
                    color: 'white',
                    opacity: 0.9,
                    lineHeight: 1.6,
                    mb: 4,
                  }}
                >
                  Sistema de Control de Acceso moderno y seguro.
                  Gestiona usuarios, permisos y monitorea accesos de manera
                  eficiente y confiable.
                </Typography>

                {/* Icono Security */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 100,
                    height: 100,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255, 255, 255, 0.2)',
                    mt: 4,
                  }}
                >
                  <SecurityIcon sx={{ fontSize: 80, color: 'white', opacity: 0.7 }} />
                </Box>
              </Box>
            </Box>

            {/* Panel Derecho - Formulario */}
            <Box
              sx={{
                bgcolor: 'background.paper',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: { xs: 4, md: 6 },
              }}
            >
              <Box sx={{ width: '100%', maxWidth: 400 }}>
                {/* Título */}
                <Typography
                  variant="h4"
                  sx={{
                    color: 'primary.main',
                    fontWeight: 'bold',
                    mb: 4,
                  }}
                >
                  Iniciar Sesión
                </Typography>

                {/* Mensajes */}
                {error && (
                  <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                    {error}
                  </Alert>
                )}

                {/* Formulario */}
                <Box component="form" onSubmit={handleSubmit}>
                  {/* Campo Usuario */}
                  <TextField
                    fullWidth
                    label="Usuario"
                    variant="outlined"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    required
                    sx={{ mb: 2 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <PersonIcon sx={{ color: 'grey.500' }} />
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Campo Contraseña */}
                  <TextField
                    fullWidth
                    label="Contraseña"
                    type="password"
                    variant="outlined"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required
                    sx={{ mb: 3 }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockIcon sx={{ color: 'grey.500' }} />
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Botón de Iniciar Sesión */}
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    disabled={loading}
                    endIcon={loading ? undefined : <ArrowForwardIcon />}
                    sx={{
                      background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                      borderRadius: 2,
                      textTransform: 'none',
                      fontSize: '1.1rem',
                      fontWeight: 'bold',
                      py: 1.5,
                      boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                        boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)',
                      },
                    }}
                  >
                    {loading ? (
                      <>
                        <CircularProgress size={24} sx={{ mr: 1, color: 'white' }} />
                        Iniciando sesión...
                      </>
                    ) : (
                      'Iniciar Sesión'
                    )}
                  </Button>
                </Box>

                {/* Enlaces */}
                <Box sx={{ mt: 3, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                    ¿No tienes una cuenta?{' '}
                    <Typography
                      component="span"
                      onClick={() => router.push('/register')}
                      sx={{
                        color: 'primary.main',
                        fontWeight: 600,
                        textDecoration: 'none',
                        cursor: 'pointer',
                        '&:hover': {
                          textDecoration: 'underline',
                        },
                      }}
                    >
                      Registrarse
                    </Typography>
                  </Typography>
                  <Typography
                    variant="body2"
                    onClick={() => router.push('/forgot-password')}
                    sx={{
                      color: 'primary.main',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      '&:hover': {
                        textDecoration: 'underline',
                      },
                    }}
                  >
                    ¿Olvidaste tu contraseña?
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
