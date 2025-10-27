'use client';
import { Box, Typography, Button, Alert, Paper, CircularProgress, TextField, Container, InputAdornment } from '@mui/material';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { Email as EmailIcon, Person as PersonIcon, LockReset as LockResetIcon, ArrowForward as ArrowForwardIcon, Security as SecurityIcon } from '@mui/icons-material';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { forgotPassword } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await forgotPassword(identifier);

      if (result.success) {
        setSuccess(result.message || 'Si existe una cuenta asociada, recibirás un email con instrucciones');
      } else {
        setError(result.message || 'Error al procesar la solicitud');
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
      <Container maxWidth="sm">
        <Paper
          elevation={3}
          sx={{
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {/* Panel Superior - Gradiente Azul */}
            <Box
              sx={{
                background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 50%, #0d47a1 100%)',
                position: 'relative',
                overflow: 'hidden',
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

              {/* Contenido */}
              <Box sx={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255, 255, 255, 0.2)',
                    mb: 3,
                    mx: 'auto',
                  }}
                >
                  <LockResetIcon sx={{ fontSize: 50, color: 'white' }} />
                </Box>
                <Typography
                  variant="h4"
                  sx={{
                    color: 'white',
                    fontWeight: 'bold',
                    mb: 2,
                  }}
                >
                  Recuperar Contraseña
                </Typography>
                <Typography
                  variant="body1"
                  sx={{
                    color: 'white',
                    opacity: 0.9,
                  }}
                >
                  Ingresa tu email o nombre de usuario para recibir instrucciones
                </Typography>
              </Box>
            </Box>

            {/* Panel Inferior - Formulario */}
            <Box
              sx={{
                p: { xs: 4, md: 6 },
              }}
            >
              {/* Mensajes */}
              {error && (
                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                  {error}
                </Alert>
              )}
              {success && (
                <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
                  {success}
                </Alert>
              )}

              {/* Formulario */}
              <Box component="form" onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Email o Usuario"
                  variant="outlined"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  sx={{ mb: 3 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        {identifier.includes('@') ? (
                          <EmailIcon sx={{ color: 'grey.500' }} />
                        ) : (
                          <PersonIcon sx={{ color: 'grey.500' }} />
                        )}
                      </InputAdornment>
                    ),
                  }}
                  helperText="Ingresa tu email o nombre de usuario"
                />

                {/* Botón */}
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loading}
                  sx={{
                    background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)',
                    borderRadius: 2,
                    textTransform: 'none',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    py: 1.5,
                    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                    mb: 2,
                    '&:hover': {
                      background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                      boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)',
                    },
                  }}
                >
                  {loading ? (
                    <>
                      <CircularProgress size={24} sx={{ mr: 1, color: 'white' }} />
                      Enviando...
                    </>
                  ) : (
                    'Enviar Instrucciones'
                  )}
                </Button>
              </Box>

              {/* Enlace de vuelta */}
              <Box sx={{ textAlign: 'center' }}>
                <Typography
                  variant="body2"
                  onClick={() => router.push('/login')}
                  sx={{
                    color: 'primary.main',
                    cursor: 'pointer',
                    '&:hover': {
                      textDecoration: 'underline',
                    },
                  }}
                >
                  ← Volver a Iniciar Sesión
                </Typography>
              </Box>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

