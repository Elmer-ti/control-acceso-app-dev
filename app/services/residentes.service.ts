/**
 * Servicio de Residentes
 * Funciones para interactuar con el API de residentes
 */

import { apiClient } from '@/app/lib/api-client';
export interface Residente {
  id?: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno?: string;
  documento: string;
  tipo_documento: string;
  fecha_nacimiento?: string;
  telefono?: string;
  email?: string;
  direccion_residencia?: string;
  numero_residencia?: string;
  tipo_residencia?: string;
  fecha_ingreso?: string;
  estado: string;
  tipo_residente: string;
  vehiculos?: any[];
  mascotas?: any[];
  ocupantes?: any[];
  observaciones?: string;
  foto_url?: string;
  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const residentesService = {
  /**
   * Obtener lista de residentes con paginación
   */
  async getAll(token: string, page = 1, limit = 10, search = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
    });

    console.log('🔍 Residentes Service: Obteniendo residentes...', { page, limit, search });
    const response = await apiClient.get<PaginatedResponse<Residente>>(
      `/api/residentes?${params.toString()}`,
      token
    );
    console.log('📊 Respuesta de residentes:', response);
    return response;
  },

  /**
   * Obtener residente por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<Residente>(`/api/residentes/${id}`, token);
  },


  /**
   * Actualizar residente
   */
  async update(id: number, residente: Partial<Residente>, token: string) {
    return apiClient.put<Residente>(`/api/residentes/${id}`, residente, token);
  },

  /**
   * Cambiar estado de residente
   */
  async changeStatus(id: number, estado: 'activo' | 'inactivo', token: string) {
    return apiClient.put<Residente>(`/api/residentes/${id}/status`, { estado }, token);
  },

  /**
   * Eliminar residente (cambia estado a inactivo)
   */
  async delete(id: number, token: string) {
    return apiClient.delete(`/api/residentes/${id}`, token);
  },

  /**
   * Sincronizar residentes desde entradasalida
   */
  async syncFromEntradasalida(token: string) {
    console.log('🔄 Residentes Service: Sincronizando desde entradasalida...');
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: {
        residentes_creados: number;
        ruts_procesados: number;
        ruts_totales_entradasalida: number;
        residentes: any[];
      };
    }>('/api/residentes/sync', {}, token);
    console.log('✅ Sincronización completada:', response);
    return response;
  },

  /**
   * Obtener estadísticas de sincronización
   */
  async getSyncStats(token: string) {
    console.log('📊 Residentes Service: Obteniendo estadísticas de sincronización...');
    const response = await apiClient.get<{
      success: boolean;
      data: {
        estadisticas: {
          ruts_totales_entradasalida: number;
          residentes_sincronizados: number;
          ruts_pendientes_sincronizacion: number;
          residentes_pendientes_edicion: number;
        };
        ruts_pendientes: string[];
        residentes_pendientes_edicion: any[];
      };
    }>('/api/residentes/sync', token);
    console.log('📈 Estadísticas obtenidas:', response);
    return response;
  },
};

