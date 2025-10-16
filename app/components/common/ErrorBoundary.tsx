'use client';
import { useErrorHandler } from '@/app/lib/hooks/useErrorHandler';
import { Error as ErrorIcon, Refresh as RefreshIcon, Home as HomeIcon, RefreshIcon, HomeIcon, ErrorIcon } from '@mui/icons-material';
import { Box, Button, Typography, Paper, Alert, AlertTitle, Stack } from '@mui/material';
import { Component, ReactNode, ErrorInfo } from 'react';


interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
}

/**
 * 🚀 OPTIMIZACIÓN: Error Boundary robusto para manejo de errores
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private resetTimeoutId: number | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Generar ID único para el error
    const errorId = `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      hasError: true,
      error,
      errorId,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // 🚀 OPTIMIZACIÓN: Log del error para debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // 🚀 OPTIMIZACIÓN: Callback personalizado para manejo de errores
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // 🚀 OPTIMIZACIÓN: Reportar error a servicio de monitoreo (opcional)
    this.reportError(error, errorInfo);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    const { resetKeys, resetOnPropsChange } = this.props;
    const { hasError } = this.state;

    // 🚀 OPTIMIZACIÓN: Reset automático cuando cambian las props
    if (hasError && resetOnPropsChange) {
      if (resetKeys && prevProps.resetKeys) {
        const hasResetKeyChanged = resetKeys.some((key, index) => 
          key !== prevProps.resetKeys?.[index]
        );
        
        if (hasResetKeyChanged) {
          this.resetErrorBoundary();
        }
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  private reportError = (error: Error, errorInfo: ErrorInfo) => {
    // 🚀 OPTIMIZACIÓN: Aquí se puede integrar con servicios como Sentry, LogRocket, etc.
    try {
      // Ejemplo de reporte básico
      const errorReport = {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };
      
      console.log('Error Report:', errorReport);
      
      // Aquí se enviaría a un servicio de monitoreo
      // sendToMonitoringService(errorReport);
    } catch (reportingError) {
      console.error('Error reporting failed:', reportingError);
    }
  };

  private resetErrorBoundary = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
    });
  };

  private handleRetry = () => {
    this.resetErrorBoundary();
  };

  private handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    const { hasError, error, errorId } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      // 🚀 OPTIMIZACIÓN: Fallback personalizado
      if (fallback) {
        return fallback;
      }

      // 🚀 OPTIMIZACIÓN: UI de error por defecto
      return (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: { xs: '300px', sm: '400px' },
            p: { xs: 2, sm: 3 },
            gap: { xs: 1.5, sm: 2 },
          }}
        >
          <Paper
            elevation={2}
            sx={{
              p: { xs: 2, sm: 3, md: 4 },
              maxWidth: { xs: '100%', sm: 600 },
              width: '100%',
              textAlign: 'center',
              mx: { xs: 1, sm: 0 }
            }}
          >
            <ErrorIcon sx={{ 
              fontSize: { xs: 48, sm: 64 }, 
              color: 'error.main', 
              mb: { xs: 1.5, sm: 2 } 
            }} />
            
            <Typography 
              variant="h5" 
              gutterBottom 
              color="error"
              sx={{ 
                fontSize: { xs: '1.25rem', sm: '1.5rem' },
                mb: { xs: 1, sm: 1.5 }
              }}
            >
              ¡Oops! Algo salió mal
            </Typography>
            
            <Typography 
              variant="body1" 
              color="text.secondary" 
              sx={{ 
                mb: { xs: 2, sm: 3 },
                fontSize: { xs: '0.875rem', sm: '1rem' }
              }}
            >
              Ha ocurrido un error inesperado. Por favor, intenta nuevamente.
            </Typography>

            <Alert severity="error" sx={{ 
              mb: { xs: 2, sm: 3 }, 
              textAlign: 'left',
              fontSize: { xs: '0.75rem', sm: '0.875rem' }
            }}>
              <AlertTitle>Detalles del Error</AlertTitle>
              <Typography variant="caption" component="div">
                <strong>ID del Error:</strong> {errorId}
              </Typography>
              {error && (
                <Typography variant="caption" component="div">
                  <strong>Mensaje:</strong> {error.message}
                </Typography>
              )}
            </Alert>

            <Box sx={{ 
              display: 'flex', 
              gap: { xs: 1, sm: 2 }, 
              justifyContent: 'center', 
              flexWrap: 'wrap',
              flexDirection: { xs: 'column', sm: 'row' }
            }}>
              <Button
                variant="contained"
                startIcon={<RefreshIcon />}
                onClick={this.handleRetry}
                color="primary"
                sx={{ 
                  width: { xs: '100%', sm: 'auto' },
                  fontSize: { xs: '0.875rem', sm: '1rem' }
                }}
              >
                Reintentar
              </Button>
              
              <Button
                variant="outlined"
                startIcon={<HomeIcon />}
                onClick={this.handleGoHome}
                sx={{ 
                  width: { xs: '100%', sm: 'auto' },
                  fontSize: { xs: '0.875rem', sm: '1rem' }
                }}
              >
                Ir al Dashboard
              </Button>
              
              <Button
                variant="text"
                onClick={this.handleReload}
                sx={{ 
                  width: { xs: '100%', sm: 'auto' },
                  fontSize: { xs: '0.875rem', sm: '1rem' }
                }}
              >
                Recargar Página
              </Button>
            </Box>
          </Paper>
        </Box>
      );
    }

    return children;
  }
}

/**
 * 🚀 OPTIMIZACIÓN: Hook para usar Error Boundary en componentes funcionales
 */
export function useErrorHandler() {
  return (error: Error, errorInfo?: { componentStack?: string }) => {
    console.error('Error caught by useErrorHandler:', error, errorInfo);
    
    // Aquí se puede integrar con servicios de monitoreo
    // reportError(error, errorInfo);
  };
}

/**
 * 🚀 OPTIMIZACIÓN: HOC para envolver componentes con Error Boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}

export default ErrorBoundary;
