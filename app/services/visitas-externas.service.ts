/**
 * Servicio de Visitas Externas
 * Funciones para interactuar con el API de visitas externas (no programadas)
 */

// import { apiClient } from '@/app/lib/api-client'; // Comentado: imports no utilizados

export interface VisitaExterna {
  id?: number;
  nombre_completo: string;
  documento: string;
  tipo_documento: string;
  telefono?: string;
  empresa?: string;
  motivo_visita?: string;
  fecha_entrada: string;
  hora_entrada?: string;
  fecha_salida?: string;
  hora_salida?: string;
  estado: 'activa' | 'completada' | 'cancelada';
  observaciones?: string;
  foto_visitante?: string;
  vehiculo_placa?: string;
  vehiculo_modelo?: string;
  vehiculo_color?: string;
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

export const visitasExternasService = {
  /**
   * Obtener lista de visitas externas con paginación
   */
  async getAll(token: string, page = 1, limit = 10, search = '', estado = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(estado && { estado }),
    });

    return apiClient.get<PaginatedResponse<VisitaExterna>>(
      `/api/visitas-externas?${params.toString()}`,
      token
    );
  },

  /**
   * Obtener visita externa por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<VisitaExterna>(`/api/visitas-externas/${id}`, token);
  },

  /**
   * Crear nueva visita externa
   */
  async create(visitaExterna: VisitaExterna, token: string) {
    return apiClient.post<VisitaExterna>('/api/visitas-externas', visitaExterna, token);
  },

  /**
   * Actualizar visita externa
   */
  async update(id: number, visitaExterna: Partial<VisitaExterna>, token: string) {
    return apiClient.put<VisitaExterna>(`/api/visitas-externas/${id}`, visitaExterna, token);
  },

  /**
   * Registrar salida de visita externa
   */
  async registrarSalida(id: number, token: string) {
    return apiClient.patch(
      `/api/visitas-externas/${id}`,
      {
        fecha_salida: new Date().toISOString().split('T')[0],
        hora_salida: new Date().toTimeString().split(' ')[0],
        estado: 'completada',
      },
      token
    );
  },
};

