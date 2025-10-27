/**
 * Servicio de Entregas y Servicios
 * Funciones para interactuar con el API de entregas y servicios externos
 */

import { apiClient } from '@/app/lib/api-client';
export interface EntregaServicio {
  id?: number;
  nombre_completo: string;
  documento: string;
  tipo_documento: string;
  telefono?: string;
  email?: string;
  empresa?: string;
  motivo_entrega?: string;
  motivo_visita?: string; // Campo de la BD
  tipo_entrega?: string;
  tipo_visita?: string; // Campo de la BD
  ubicacion_destino?: string;
  fecha_entrada: string;
  hora_entrada?: string;
  fecha_salida?: string;
  hora_salida?: string;
  estado: 'activa' | 'completada';
  observaciones?: string;
  foto_entregante?: string;
  vehiculo_placa?: string;
  vehiculo_modelo?: string;
  vehiculo_color?: string;
  ingreso_vehiculo?: boolean;
  requiere_autorizacion?: boolean;
  tipo_autorizacion?: string;
  nombre_autoriza?: string;
  autorizado_por?: string; // Campo de la BD
  requiere_equipamiento?: boolean;
  destino_torre?: string;
  destino_apartamento?: string;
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

export const entregasServiciosService = {
  /**
   * Obtener lista de entregas y servicios con paginación
   */
  async getAll(token: string, page = 1, limit = 10, search = '', estado = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(estado && { estado }),
    });

    return apiClient.get<PaginatedResponse<EntregaServicio>>(
      `/api/entregas-servicios?${params.toString()}`,
      token
    );
  },

  /**
   * Obtener entrega/servicio por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<EntregaServicio>(`/api/entregas-servicios/${id}`, token);
  },

  /**
   * Crear nueva entrega/servicio
   */
  async create(entregaServicio: EntregaServicio, token: string) {
    return apiClient.post<EntregaServicio>('/api/entregas-servicios', entregaServicio, token);
  },

  /**
   * Actualizar entrega/servicio
   */
  async update(id: number, entregaServicio: Partial<EntregaServicio>, token: string) {
    return apiClient.put<EntregaServicio>(`/api/entregas-servicios/${id}`, entregaServicio, token);
  },

  /**
   * Eliminar entrega/servicio
   */
  async delete(id: number, token: string) {
    return apiClient.delete(`/api/entregas-servicios/${id}`, token);
  },

  /**
   * Registrar salida de entrega/servicio
   */
  async registrarSalida(id: number, token: string) {
    return apiClient.patch(
      `/api/entregas-servicios/${id}`,
      {
        fecha_salida: new Date().toISOString().split('T')[0],
        hora_salida: new Date().toTimeString().split(' ')[0].split('.')[0], // HH:MM:SS
        estado: 'completada',
      },
      token
    );
  },

  /**
   * Sincronizar entregas desde entradasalida
   */
  async syncFromEntradasalida(token: string) {
    console.log('🔄 Entregas Service: Sincronizando desde entradasalida...');
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: {
        entregas_creadas: number;
        ruts_procesados: number;
        ruts_totales_entradasalida: number;
        entregas: any[];
      };
    }>('/api/entregas-servicios/sync', {}, token);
    console.log('✅ Sincronización de entregas completada:', response);
    return response;
  },

  /**
   * Obtener estadísticas de sincronización de entregas
   */
  async getSyncStats(token: string) {
    console.log('📊 Entregas Service: Obteniendo estadísticas de sincronización...');
    const response = await apiClient.get<{
      success: boolean;
      data: {
        estadisticas: {
          ruts_totales_entradasalida: number;
          entregas_sincronizadas: number;
          ruts_pendientes_sincronizacion: number;
          entregas_pendientes_edicion: number;
        };
        ruts_pendientes: string[];
        entregas_pendientes_edicion: any[];
      };
    }>('/api/entregas-servicios/sync', token);
    console.log('📈 Estadísticas de entregas obtenidas:', response);
    return response;
  },
};

