/**
 * Servicio de Visitas
 * Funciones para interactuar con el API de visitas
 */

import { apiClient } from '@/app/lib/api-client';
import { getCurrentLocalDateTime } from '@/app/utils/date.utils';
export interface Visita {
  id?: number;
  residente_id: number;
  nombre_visitante: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  documento_visitante: string;
  tipo_documento?: string;
  telefono_visitante?: string;
  fecha_visita: string;
  hora_entrada?: string;
  hora_salida?: string;
  estado: 'activa' | 'completada' | 'cancelada';
  observaciones?: string;
  foto_visitante?: string;
  vehiculo_placa?: string;
  vehiculo_modelo?: string;
  vehiculo_color?: string;
  departamento_visita?: string;
  ingreso_vehiculo?: boolean;
  residente?: {
    id: number;
    nombre: string;
    apellido_paterno: string;
    apellido_materno?: string;
    numero_residencia?: string;
    direccion_residencia?: string;
  };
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

export const visitasService = {
  /**
   * Obtener lista de visitas con paginación
   */
  async getAll(token: string, page = 1, limit = 10, search = '', estado = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(estado && { estado }),
    });

    return apiClient.get<PaginatedResponse<Visita>>(
      `/api/visitas?${params.toString()}`,
      token
    );
  },

  /**
   * Obtener visita por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<Visita>(`/api/visitas/${id}`, token);
  },

  /**
   * Crear nueva visita
   */
  async create(visita: Visita, token: string) {
    return apiClient.post<Visita>('/api/visitas', visita, token);
  },

  /**
   * Actualizar visita
   */
  async update(id: number, visita: Partial<Visita>, token: string) {
    return apiClient.put<Visita>(`/api/visitas/${id}`, visita, token);
  },

  /**
   * Eliminar visita
   */
  async delete(id: number, token: string) {
    return apiClient.delete(`/api/visitas/${id}`, token);
  },

  /**
   * Registrar salida de visita
   */
  async registrarSalida(id: number, token: string) {
    // ← CORREGIDO: Usar utilidades de fechas normalizadas
    const { hora } = getCurrentLocalDateTime();
    return apiClient.patch(
      `/api/visitas/${id}`,
      {
        hora_salida: hora,
        estado: 'completada',
      },
      token
    );
  },

  /**
   * Sincronizar visitas desde entradasalida
   */
  async syncFromEntradasalida(token: string) {
    console.log('🔄 Visitas Service: Sincronizando desde entradasalida...');
    const response = await apiClient.post<{
      success: boolean;
      message: string;
      data: {
        visitas_creadas: number;
        ruts_procesados: number;
        ruts_totales_entradasalida: number;
        visitas: any[];
      };
    }>('/api/visitas/sync', {}, token);
    console.log('✅ Sincronización de visitas completada:', response);
    return response;
  },

  /**
   * Obtener estadísticas de sincronización de visitas
   */
  async getSyncStats(token: string) {
    console.log('📊 Visitas Service: Obteniendo estadísticas de sincronización...');
    const response = await apiClient.get<{
      success: boolean;
      data: {
        estadisticas: {
          ruts_totales_entradasalida: number;
          visitas_sincronizadas: number;
          ruts_pendientes_sincronizacion: number;
          visitas_pendientes_edicion: number;
        };
        ruts_pendientes: string[];
        visitas_pendientes_edicion: any[];
      };
    }>('/api/visitas/sync', token);
    console.log('📈 Estadísticas de visitas obtenidas:', response);
    return response;
  },
};

