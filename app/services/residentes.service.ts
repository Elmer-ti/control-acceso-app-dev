/**
 * Servicio de Residentes
 * Funciones para interactuar con el API de residentes
 */

// import { apiClient } from '@/app/lib/api-client'; // Comentado: imports no utilizados

export interface Residente {
  id?: number;
  nombre: string;
  apellido: string;
  documento: string;
  tipo_documento: string;
  telefono?: string;
  email?: string;
  torre?: string;
  apartamento: string;
  foto_url?: string;
  huella_digital?: any;
  activo?: boolean;
  hora_entrada?: string;
  hora_salida?: string;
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

    return apiClient.get<PaginatedResponse<Residente>>(
      `/api/residentes?${params.toString()}`,
      token
    );
  },

  /**
   * Obtener residente por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<Residente>(`/api/residentes/${id}`, token);
  },

  /**
   * Crear nuevo residente
   */
  async create(residente: Residente, token: string) {
    return apiClient.post<Residente>('/api/residentes', residente, token);
  },

  /**
   * Actualizar residente
   */
  async update(id: number, residente: Partial<Residente>, token: string) {
    return apiClient.put<Residente>(`/api/residentes/${id}`, residente, token);
  },

  /**
   * Eliminar residente
   */
  async delete(id: number, token: string) {
    return apiClient.delete(`/api/residentes/${id}`, token);
  },
};

