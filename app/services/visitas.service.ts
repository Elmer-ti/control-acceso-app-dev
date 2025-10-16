/**
 * Servicio de Visitas
 * Funciones para interactuar con el API de visitas
 */

// import { apiClient } from '@/app/lib/api-client'; // Comentado: imports no utilizados

export interface Visita {
  id?: number;
  residente_id: number;
  nombre_visitante: string;
  documento_visitante: string;
  tipo_documento?: string;
  telefono_visitante?: string;
  fecha_visita: string;
  hora_entrada?: string;
  hora_salida?: string;
  estado: 'programada' | 'activa' | 'completada' | 'cancelada';
  observaciones?: string;
  foto_visitante?: string;
  vehiculo_placa?: string;
  vehiculo_modelo?: string;
  residente?: {
    id: number;
    nombre: string;
    apellido: string;
    apartamento: string;
    torre?: string;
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
};

