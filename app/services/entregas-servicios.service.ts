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
  tipo_entrega?: string;
  ubicacion_destino?: string;
  fecha_entrada: string;
  hora_entrada?: string;
  fecha_salida?: string;
  hora_salida?: string;
  estado: 'activa' | 'completada' | 'cancelada';
  observaciones?: string;
  foto_entregante?: string;
  vehiculo_placa?: string;
  vehiculo_modelo?: string;
  vehiculo_color?: string;
  ingreso_vehiculo?: boolean;
  requiere_autorizacion?: boolean;
  tipo_autorizacion?: string;
  nombre_autoriza?: string;
  requiere_equipamiento?: boolean;
  destino_torre?: string;
  destino_apartamento?: string;
  autorizado_por?: string;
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
   * Registrar salida de entrega/servicio
   */
  async registrarSalida(id: number, token: string) {
    return apiClient.patch(
      `/api/entregas-servicios/${id}`,
      {
        fecha_salida: new Date().toISOString().split('T')[0],
        hora_salida: new Date().toTimeString().split(' ')[0],
        estado: 'completada',
      },
      token
    );
  },
};

