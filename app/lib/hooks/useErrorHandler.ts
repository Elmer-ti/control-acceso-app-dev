/**
 * Hook para manejo centralizado de errores
 * Proporciona funciones para manejar diferentes tipos de errores
 */

import { useErrorHandler } from '@/app/lib/hooks/useErrorHandler';
// import { useCallback, useState } from 'react'; // Comentado: imports no utilizados
// import { useToast } from '@/app/components/common/Toast'; // Comentado: imports no utilizados

export interface ErrorInfo {
  message: string;
  code?: string;
  details?: any;
  timestamp: Date;
}

export interface ErrorHandlerOptions {
  showToast?: boolean;
  logToConsole?: boolean;
  fallbackMessage?: string;
}

export function useErrorHandler() {
  const { showToast } = useToast();
  const [errors, setErrors] = useState<ErrorInfo[]>([]);

  const handleError = useCallback((
    error: any,
    options: ErrorHandlerOptions = {}
  ) => {
    const {
      showToast: shouldShowToast = true,
      logToConsole = true,
      fallbackMessage = 'Ha ocurrido un error inesperado'
    } = options;

    // Extraer información del error
    const errorInfo: ErrorInfo = {
      message: error?.message || error?.error || fallbackMessage,
      code: error?.code || error?.status?.toString(),
      details: error,
      timestamp: new Date()
    };

    // Agregar a la lista de errores
    setErrors(prev => [errorInfo, ...prev.slice(0, 9)]); // Mantener solo los últimos 10

    // Log a consola si está habilitado
    if (logToConsole) {
      console.error('Error manejado:', errorInfo);
    }

    // Mostrar toast si está habilitado
    if (shouldShowToast) {
      showToast(errorInfo.message, 'error');
    }

    return errorInfo;
  }, [showToast]);

  const handleApiError = useCallback((
    error: any,
    context: string = 'operación'
  ) => {
    let message = `Error en ${context}`;
    
    if (error?.response?.data?.message) {
      message = error.response.data.message;
    } else if (error?.message) {
      message = error.message;
    } else if (typeof error === 'string') {
      message = error;
    }

    return handleError({ message, details: error }, {
      showToast: true,
      logToConsole: true
    });
  }, [handleError]);

  const handleNetworkError = useCallback(() => {
    return handleError({
      message: 'Error de conexión. Verifica tu conexión a internet.',
      code: 'NETWORK_ERROR'
    }, {
      showToast: true,
      logToConsole: true
    });
  }, [handleError]);

  const handleValidationError = useCallback((
    field: string,
    message: string
  ) => {
    return handleError({
      message: `${field}: ${message}`,
      code: 'VALIDATION_ERROR'
    }, {
      showToast: true,
      logToConsole: false
    });
  }, [handleError]);

  const handleAuthError = useCallback(() => {
    return handleError({
      message: 'Sesión expirada. Por favor inicia sesión nuevamente.',
      code: 'AUTH_ERROR'
    }, {
      showToast: true,
      logToConsole: true
    });
  }, [handleError]);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const clearError = useCallback((index: number) => {
    setErrors(prev => prev.filter((_, i) => i !== index));
  }, []);

  const getLastError = useCallback(() => {
    return errors[0] || null;
  }, [errors]);

  return {
    errors,
    handleError,
    handleApiError,
    handleNetworkError,
    handleValidationError,
    handleAuthError,
    clearErrors,
    clearError,
    getLastError
  };
}

