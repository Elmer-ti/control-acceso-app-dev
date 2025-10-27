'use client';
import { Box, Typography, Button, Alert, Paper, CircularProgress, TextField, Container, InputAdornment } from '@mui/material';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { Lock as LockIcon, LockReset as LockResetIcon } from '@mui/icons-material';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);
  const [token, setToken] = useState<string>('');

  useEffect(() => {
    // Obtener token de la URL
    const tokenParam = searchParams.get('token');
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      setError('Token inválido o faltante');
    }
  }, [searchParams]);

  const validatePassword = (pass: string) => {
    const errors: string[] = [];
    if (pass.length < 8) {
      errors.push('Mínimo 8 caracteres');
    }
    if (!/[A-Z]/.test(pass)) {
      errors.push('Al menos una mayúscula');
    }
    if (!/[a-z]/.test(pass)) {
      errors.push('Al menos una minúscula');
    }
    if (!/[0-9]/.test(pass)) {
      errors.push('Al menos un número');
    }
    return errors;
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pass = e.target.value;
    setPassword(pass);
    setPasswordErrors(validatePassword(pass));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
      setError('Token inválido o faltante');
      return;
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const errors = validatePassword(password);
    if (errors.length > 0) {
      setError(`La contraseña debe tener: ${errors.join(', ')}`);
      return;
    }

    setLoading(true);

    try {
      const result = await resetPassword(token, password);

      if (result.success) {
        setSuccess('Contraseña actualizada exitosamente. Redirigiendo...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      } else {
        setError(result.message || 'Error al actualizar la contraseña');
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
                  Nueva Contraseña
                </Typography>
                <Typography
                  variant="body1"
                  sx={{
                    color: 'white',
                    opacity: 0.9,
                  }}
                >
                  Ingresa tu nueva contraseña para restablecer el acceso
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
                  label="Nueva Contraseña"
                  type="password"
                  variant="outlined"
                  value={password}
                  onChange={handlePasswordChange}
                  required
                  sx={{ mb: 2 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockIcon sx={{ color: 'grey.500' }} />
                      </InputAdornment>
                    ),
                  }}
                />

                {/* Indicador de requisitos */}
                {passwordErrors.length > 0 && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    Requisitos: {passwordErrors.join(', ')}
                  </Alert>
                )}

                <TextField
                  fullWidth
                  label="Confirmar Contraseña"
                  type="password"
                  variant="outlined"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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

                {/* Botón */}
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loading || !token}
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
                      Actualizando...
                    </>
                  ) : (
                    'Actualizar Contraseña'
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

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <Container maxWidth="sm" sx={{ mt: 8, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
          <CircularProgress />
        </Paper>
      </Container>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}

