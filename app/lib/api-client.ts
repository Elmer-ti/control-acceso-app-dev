/**
 * Cliente API
 * Utilidades para realizar llamadas HTTP desde el cliente
 */

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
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
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || data.message || 'Error en la petición',
        message: data.message || 'Ocurrió un error',
      };
    }

    return {
      success: true,
      data: data.data || data,
      message: data.message,
    };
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

