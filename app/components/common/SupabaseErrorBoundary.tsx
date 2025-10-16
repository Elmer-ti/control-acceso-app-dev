'use client';

import React, { Component, ReactNode } from 'react';
import { 
  Box, 
  Alert, 
  Typography, 
  Button, 
  Paper,
  Stack,
  Divider
} from '@mui/material';
import {
  Error as ErrorIcon,
  Refresh as RefreshIcon,
  Home as HomeIcon,
  Settings as SettingsIcon
} from '@mui/icons-material';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
}

class SupabaseErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null
    };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error capturado por SupabaseErrorBoundary:', error, errorInfo);
    this.setState({
      error,
      errorInfo
    });
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  isSupabaseConfigError = (error: Error | null): boolean => {
    if (!error) return false;
    return error.message.includes('supabaseKey is required') || 
           error.message.includes('SUPABASE_SERVICE_ROLE_KEY is required') ||
           error.message.includes('Variables de entorno de Supabase no configuradas');
  };

  render() {
    if (this.state.hasError) {
      const { error } = this.state;
      const isConfigError = this.isSupabaseConfigError(error);

      if (isConfigError) {
        return (
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: '100vh',
            p: 3,
            bgcolor: 'grey.50'
          }}>
            <Paper 
              elevation={3}
              sx={{ 
                p: 4, 
                maxWidth: 600, 
                width: '100%',
                textAlign: 'center'
              }}
            >
              <ErrorIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
              
              <Typography variant="h4" color="error" gutterBottom>
                Configuración de Supabase Requerida
              </Typography>
              
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Para usar la sincronización bidireccional, necesitas configurar las variables de entorno de Supabase.
              </Typography>

              <Alert severity="warning" sx={{ mb: 3, textAlign: 'left' }}>
                <Typography variant="body2" component="div">
                  <strong>Pasos para solucionar:</strong>
                  <br />
                  1. Crea un archivo <code>.env.local</code> en la raíz del proyecto
                  <br />
                  2. Agrega las siguientes variables:
                  <br />
                  <code>
                    NEXT_PUBLIC_SUPABASE_URL=tu_url_de_supabase<br />
                    NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima<br />
                    SUPABASE_SERVICE_ROLE_KEY=tu_clave_de_servicio
                  </code>
                  <br />
                  3. Reinicia el servidor de desarrollo
                </Typography>
              </Alert>

              <Stack direction="row" spacing={2} justifyContent="center">
                <Button
                  variant="contained"
                  startIcon={<RefreshIcon />}
                  onClick={this.handleRetry}
                >
                  Reintentar
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<HomeIcon />}
                  onClick={this.handleGoHome}
                >
                  Ir al Dashboard
                </Button>
              </Stack>

              <Divider sx={{ my: 3 }} />

              <Typography variant="caption" color="text.secondary">
                Si necesitas ayuda con la configuración, revisa la documentación en{' '}
                <code>SINCRONIZACION_BIDIRECCIONAL.md</code>
              </Typography>
            </Paper>
          </Box>
        );
      }

      // Error genérico
      return (
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '100vh',
          p: 3,
          bgcolor: 'grey.50'
        }}>
          <Paper 
            elevation={3}
            sx={{ 
              p: 4, 
              maxWidth: 500, 
              width: '100%',
              textAlign: 'center'
            }}
          >
            <ErrorIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
            
            <Typography variant="h4" color="error" gutterBottom>
              ¡Oops! Algo salió mal
            </Typography>
            
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Ha ocurrido un error inesperado. Por favor, intenta nuevamente.
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3, textAlign: 'left' }}>
                <Typography variant="body2" component="div">
                  <strong>Detalles del Error:</strong>
                  <br />
                  <strong>ID del Error:</strong> error_{Date.now()}_{Math.random().toString(36).substr(2, 9)}
                  <br />
                  <strong>Mensaje:</strong> {error.message}
                </Typography>
              </Alert>
            )}

            <Stack direction="row" spacing={2} justifyContent="center">
              <Button
                variant="contained"
                startIcon={<RefreshIcon />}
                onClick={this.handleRetry}
              >
                Reintentar
              </Button>
              <Button
                variant="outlined"
                startIcon={<HomeIcon />}
                onClick={this.handleGoHome}
              >
                Ir al Dashboard
              </Button>
              <Button
                variant="text"
                onClick={this.handleReload}
              >
                Recargar Página
              </Button>
            </Stack>
          </Paper>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default SupabaseErrorBoundary;
