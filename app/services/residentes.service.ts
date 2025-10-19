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
   * Crear nuevo residente
   */
  async create(residente: Residente, token: string) {
    console.log('🔍 Residentes Service: Creando residente...', { residente, token: !!token });
    const response = await apiClient.post<Residente>('/api/residentes', residente, token);
    console.log('📊 Respuesta de creación:', response);
    return response;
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

