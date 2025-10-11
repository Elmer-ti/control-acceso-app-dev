/**
 * Tipos relacionados con usuarios y autenticación
 */

import type { EstadoUsuario } from './database';

// =====================================================
// TIPOS DE AUTENTICACIÓN
// =====================================================

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  telefono?: string;
  rol_id: number;
  perfil_id: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: UserProfile;
}

export interface UserProfile {
  id: number;
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  telefono: string | null;
  foto_perfil: string | null;
  estado: EstadoUsuario;
  rol: {
    id: number;
    nombre: string;
    nivel_acceso: number;
    color: string;
    icono: string;
  };
  perfil: {
    id: number;
    nombre: string;
    permisos: Record<string, any>;
    nivel_seguridad: number;
    modulos_acceso: string[];
    color: string;
    icono: string;
  };
  ultimo_acceso: string | null;
}

// =====================================================
// TIPOS PARA FORMULARIOS
// =====================================================

export interface CreateUserForm {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  telefono?: string;
  direccion?: string;
  rol_id: number;
  perfil_id: number;
}

export interface UpdateUserForm {
  nombre?: string;
  apellido?: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  foto_perfil?: string;
  rol_id?: number;
  perfil_id?: number;
  estado?: EstadoUsuario;
}

export interface ChangePasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

// =====================================================
// TIPOS DE PERMISOS
// =====================================================

export interface UserPermissions {
  canViewUsers: boolean;
  canCreateUsers: boolean;
  canEditUsers: boolean;
  canDeleteUsers: boolean;
  canViewAreas: boolean;
  canManageAreas: boolean;
  canViewReports: boolean;
  canViewAudit: boolean;
  canManageSystem: boolean;
}

// =====================================================
// TIPOS DE LISTADOS
// =====================================================

export interface UserListItem {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  rol_nombre: string;
  rol_color: string;
  perfil_nombre: string;
  estado: EstadoUsuario;
  ultimo_acceso: string | null;
  created_at: string;
}

export interface UserFilters {
  search?: string;
  rol_id?: number;
  perfil_id?: number;
  estado?: EstadoUsuario;
  page?: number;
  limit?: number;
  sortBy?: 'nombre' | 'email' | 'created_at' | 'ultimo_acceso';
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedUsers {
  users: UserListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// =====================================================
// TIPOS DE SESIÓN
// =====================================================

export interface SessionData {
  user: UserProfile;
  token: string;
  expiresAt: string;
}

export interface SessionInfo {
  id: number;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_activity: string;
  is_active: boolean;
}

