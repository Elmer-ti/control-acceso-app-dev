/**
 * Cliente API
 * Utilidades para realizar llamadas HTTP desde el cliente
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
  status?: number;
}

export interface ApiError {
  success: false;
  error: string;
  message: string;
  statusCode: number;
}

/**
 * Realiza una petición HTTP con manejo de errores
 */
async function fetchWithErrorHandling<T = any>(
  url: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    // Solo mostrar logs detallados en desarrollo
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 ApiClient: Iniciando petición a:', url);
    }
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    
    // Solo mostrar logs detallados en desarrollo
    if (process.env.NODE_ENV === 'development') {
      console.log('📝 ApiClient: Respuesta recibida:', response.status, response.statusText);
    }

    // Verificar si la respuesta es JSON válido
    let data;
    const contentType = response.headers.get('content-type');
    
    if (contentType && contentType.includes('application/json')) {
      try {
        data = await response.json();
        if (process.env.NODE_ENV === 'development') {
          console.log('📝 ApiClient: JSON parseado exitosamente');
        }
      } catch (jsonError) {
        console.error('❌ ApiClient: Error parseando JSON:', jsonError);
        return {
          success: false,
          error: 'Respuesta del servidor no es JSON válido',
          message: 'Error interno del servidor',
        };
      }
    } else {
      // Si no es JSON, leer como texto
      const textResponse = await response.text();
      console.error('❌ ApiClient: Respuesta no JSON del servidor:', textResponse);
      return {
        success: false,
        error: 'Servidor devolvió respuesta no válida',
        message: 'Error interno del servidor',
      };
    }

    if (!response.ok) {
      console.error('❌ ApiClient: Respuesta no OK:', response.status, response.statusText);
      
      // Solo mostrar datos de error si existen y no están vacíos
      if (data && Object.keys(data).length > 0) {
        console.error('❌ ApiClient: Datos de error:', data);
      } else {
        console.error('❌ ApiClient: Sin datos de error disponibles');
      }
      
      // Manejar diferentes tipos de errores
      let errorMessage = 'Error en la petición';
      let errorCode = 'UNKNOWN_ERROR';
      
      if (response.status === 401) {
        errorMessage = 'No autorizado. Por favor, inicia sesión nuevamente.';
        errorCode = 'UNAUTHORIZED';
        
        // Limpiar token del localStorage y cookies
        if (typeof window !== 'undefined') {
          console.log('🔄 Token expirado, limpiando localStorage y cookies...');
          localStorage.removeItem('token');
          document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        }
      } else if (response.status === 403) {
        errorMessage = 'Acceso denegado. No tienes permisos para esta acción.';
        errorCode = 'FORBIDDEN';
      } else if (response.status === 404) {
        errorMessage = 'Recurso no encontrado.';
        errorCode = 'NOT_FOUND';
      } else if (response.status >= 500) {
        errorMessage = 'Error interno del servidor.';
        errorCode = 'SERVER_ERROR';
      }
      
      return {
        success: false,
        error: data?.error || data?.message || errorMessage,
        message: data?.message || errorMessage,
        code: errorCode,
        status: response.status,
      };
    }

    const finalResponse = {
      success: data.success !== false, // Si no hay success o es true, considerar exitoso
      data: data.data || data,
      message: data.message,
      error: data.error,
    };
    
    // Solo mostrar logs detallados en desarrollo
    if (process.env.NODE_ENV === 'development') {
      console.log('📝 ApiClient: Respuesta procesada exitosamente');
    }
    
    return finalResponse;
  } catch (error) {
    console.error('Error en la petición:', error);
    return {
      success: false,
      error: 'Error de red o servidor no disponible',
      message: 'No se pudo conectar con el servidor',
    };
  }
}

/**
 * Cliente API con métodos HTTP
 */
export const apiClient = {
  /**
   * GET request
   */
  async get<T = any>(url: string, token?: string): Promise<ApiResponse<T>> {
    return fetchWithErrorHandling<T>(url, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  /**
   * POST request
   */
  async post<T = any>(url: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return fetchWithErrorHandling<T>(url, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(body),
    });
  },

  /**
   * PUT request
   */
  async put<T = any>(url: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return fetchWithErrorHandling<T>(url, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(body),
    });
  },

  /**
   * DELETE request
   */
  async delete<T = any>(url: string, token?: string): Promise<ApiResponse<T>> {
    return fetchWithErrorHandling<T>(url, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },

  /**
   * PATCH request
   */
  async patch<T = any>(url: string, body: any, token?: string): Promise<ApiResponse<T>> {
    return fetchWithErrorHandling<T>(url, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: JSON.stringify(body),
    });
  },
};

export default apiClient;

