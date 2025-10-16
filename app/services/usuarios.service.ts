/**
 * Servicio de Usuarios
 * Funciones para interactuar con el API de usuarios
 */

// import { apiClient } from '@/app/lib/api-client'; // Comentado: imports no utilizados

export interface Usuario {
  id?: number;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password?: string;
  rol_id: number;
  perfil_id: number;
  activo?: boolean;
  rol?: {
    id: number;
    nombre: string;
  };
  perfil?: {
    id: number;
    nombre: string;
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

export const usuariosService = {
  /**
   * Obtener lista de usuarios con paginación
   */
  async getAll(token: string, page = 1, limit = 10, search = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
    });

    return apiClient.get<PaginatedResponse<Usuario>>(
      `/api/users?${params.toString()}`,
      token
    );
  },

  /**
   * Obtener usuario por ID
   */
  async getById(id: number, token: string) {
    return apiClient.get<Usuario>(`/api/users/${id}`, token);
  },

  /**
   * Crear nuevo usuario
   */
  async create(usuario: Usuario, token: string) {
    return apiClient.post<Usuario>('/api/users', usuario, token);
  },

  /**
   * Actualizar usuario
   */
  async update(id: number, usuario: Partial<Usuario>, token: string) {
    return apiClient.put<Usuario>(`/api/users/${id}`, usuario, token);
  },

  /**
   * Eliminar usuario
   */
  async delete(id: number, token: string) {
    return apiClient.delete(`/api/users/${id}`, token);
  },

  /**
   * Cambiar estado de usuario (activo/inactivo)
   */
  async changeStatus(id: number, activo: boolean, token: string) {
    return apiClient.patch(`/api/users/${id}/status`, { activo }, token);
  },

  /**
   * Obtener roles disponibles
   */
  async getRoles(token: string) {
    return apiClient.get('/api/roles', token);
  },

  /**
   * Obtener perfiles disponibles
   */
  async getPerfiles(token: string) {
    return apiClient.get('/api/perfiles', token);
  },
};

