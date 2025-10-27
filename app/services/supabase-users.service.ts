/**
 * Servicio de Usuarios con Supabase
 * Sincronización bidireccional y tiempo real
 */

import { supabaseAdmin } from '@/app/lib/supabase';

export interface SupabaseUser {
  id: number;
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  rol_id: number;
  perfil_id: number;
  estado: 'activo' | 'inactivo';
  telefono?: string;
  direccion?: string;
  foto_perfil?: string;
  ultimo_acceso?: string;
  created_at: string;
  updated_at: string;
  created_by?: number;
  updated_by?: number;
  roles?: {
    id: number;
    nombre: string;
    descripcion?: string;
    nivel_acceso: number;
    color?: string;
    icono?: string;
  };
  perfiles?: {
    id: number;
    nombre: string;
    descripcion?: string;
    permisos: any;
    nivel_seguridad: number;
    color?: string;
    icono?: string;
  };
}

export interface CreateUserData {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  rol_id: number;
  perfil_id: number;
  telefono?: string;
  direccion?: string;
}

export interface UpdateUserData {
  nombre?: string;
  apellido?: string;
  email?: string;
  username?: string;
  password?: string;
  rol_id?: number;
  perfil_id?: number;
  telefono?: string;
  direccion?: string;
  estado?: 'activo' | 'inactivo';
}

export interface UserFilters {
  search?: string;
  rol_id?: number;
  estado?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedUsersResponse {
  data: SupabaseUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SupabaseResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class SupabaseUsersService {
  private supabase = supabaseAdmin();

  /**
   * Obtener usuarios con filtros y paginación
   */
  async getUsers(filters: UserFilters = {}): Promise<SupabaseResponse<PaginatedUsersResponse>> {
    try {
      const {
        search = '',
        rol_id,
        estado,
        page = 1,
        limit = 10,
        sortBy = 'created_at',
        sortOrder = 'desc'
      } = filters;

      const offset = (page - 1) * limit;

      // Construir query base
      let query = this.supabase
        .from('usuarios')
        .select(`
          *,
          roles!usuarios_rol_id_fkey(
            id,
            nombre,
            descripcion,
            nivel_acceso,
            color,
            icono
          ),
          perfiles!usuarios_perfil_id_fkey(
            id,
            nombre,
            descripcion,
            permisos,
            nivel_seguridad,
            color,
            icono
          )
        `, { count: 'exact' })
        .eq('is_active', true);

      // Aplicar filtros
      if (search) {
        query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%,email.ilike.%${search}%,username.ilike.%${search}%`);
      }

      if (rol_id) {
        query = query.eq('rol_id', rol_id);
      }

      if (estado) {
        query = query.eq('estado', estado);
      }

      // Aplicar ordenamiento y paginación
      query = query
        .order(sortBy, { ascending: sortOrder === 'asc' })
        .range(offset, offset + limit - 1);

      const { data: users, error, count } = await query;

      if (error) {
        console.error('Error obteniendo usuarios:', error);
        return {
          success: false,
          error: 'Error al obtener usuarios de la base de datos'
        };
      }

      // Calcular información de paginación
      const totalPages = Math.ceil((count || 0) / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;

      return {
        success: true,
        data: {
          data: users || [],
          total: count || 0,
          page,
          limit,
          totalPages,
          hasNextPage,
          hasPrevPage
        }
      };
    } catch (error) {
      console.error('Error en getUsers:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Obtener usuario por ID
   */
  async getUserById(id: number): Promise<SupabaseResponse<SupabaseUser>> {
    try {
      const { data: user, error } = await this.supabase
        .from('usuarios')
        .select(`
          *,
          roles!usuarios_rol_id_fkey(
            id,
            nombre,
            descripcion,
            nivel_acceso,
            color,
            icono
          ),
          perfiles!usuarios_perfil_id_fkey(
            id,
            nombre,
            descripcion,
            permisos,
            nivel_seguridad,
            color,
            icono
          )
        `)
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Error obteniendo usuario:', error);
        return {
          success: false,
          error: 'Usuario no encontrado'
        };
      }

      return {
        success: true,
        data: user
      };
    } catch (error) {
      console.error('Error en getUserById:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Crear nuevo usuario
   */
  async createUser(userData: CreateUserData, createdBy?: number): Promise<SupabaseResponse<SupabaseUser>> {
    try {
      // Verificar si el email ya existe
      const { data: existingEmail } = await this.supabase
        .from('usuarios')
        .select('id')
        .eq('email', userData.email)
        .single();

      if (existingEmail) {
        return {
          success: false,
          error: 'El email ya está registrado'
        };
      }

      // Verificar si el username ya existe
      const { data: existingUsername } = await this.supabase
        .from('usuarios')
        .select('id')
        .eq('username', userData.username)
        .single();

      if (existingUsername) {
        return {
          success: false,
          error: 'El nombre de usuario ya está en uso'
        };
      }

      // Hashear contraseña
      const { hashPassword } = await import('@/app/lib/auth');
      const password_hash = await hashPassword(userData.password);

      // Crear usuario
      const { data: newUser, error: insertError } = await (this.supabase as any)
        .from('usuarios')
        .insert({
          nombre: userData.nombre,
          apellido: userData.apellido,
          email: userData.email,
          username: userData.username,
          password_hash,
          rol_id: userData.rol_id,
          perfil_id: userData.perfil_id,
          telefono: userData.telefono || null,
          direccion: userData.direccion || null,
          estado: 'activo',
          created_by: createdBy,
        })
        .select(`
          *,
          roles!usuarios_rol_id_fkey(
            id,
            nombre,
            descripcion,
            nivel_acceso,
            color,
            icono
          ),
          perfiles!usuarios_perfil_id_fkey(
            id,
            nombre,
            descripcion,
            permisos,
            nivel_seguridad,
            color,
            icono
          )
        `)
        .single();

      if (insertError) {
        console.error('Error creando usuario:', insertError);
        return {
          success: false,
          error: 'Error al crear usuario en la base de datos'
        };
      }

      // Registrar auditoría
      if (createdBy) {
        await (this.supabase as any).from('auditoria').insert({
          usuario_id: createdBy,
          accion: `Usuario creó nuevo usuario: ${userData.username}`,
          tabla_afectada: 'usuarios',
          registro_id: newUser.id,
          datos_nuevos: newUser,
        });
      }

      return {
        success: true,
        data: newUser,
        message: 'Usuario creado exitosamente'
      };
    } catch (error) {
      console.error('Error en createUser:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Actualizar usuario
   */
  async updateUser(id: number, userData: UpdateUserData, updatedBy?: number): Promise<SupabaseResponse<SupabaseUser>> {
    try {
      // Verificar si el usuario existe
      const { data: existingUser } = await this.supabase
        .from('usuarios')
        .select('id, email, username')
        .eq('id', id)
        .single();

      if (!existingUser) {
        return {
          success: false,
          error: 'Usuario no encontrado'
        };
      }

      // Verificar email único si se está cambiando
      if (userData.email && userData.email !== existingUser.email) {
        const { data: emailExists } = await this.supabase
          .from('usuarios')
          .select('id')
          .eq('email', userData.email)
          .neq('id', id)
          .single();

        if (emailExists) {
          return {
            success: false,
            error: 'El email ya está registrado por otro usuario'
          };
        }
      }

      // Verificar username único si se está cambiando
      if (userData.username && userData.username !== existingUser.username) {
        const { data: usernameExists } = await this.supabase
          .from('usuarios')
          .select('id')
          .eq('username', userData.username)
          .neq('id', id)
          .single();

        if (usernameExists) {
          return {
            success: false,
            error: 'El nombre de usuario ya está en uso por otro usuario'
          };
        }
      }

      // Preparar datos para actualización
      const updateData: any = { ...userData };
      
      // Hashear nueva contraseña si se proporciona
      if (userData.password) {
        const { hashPassword } = await import('@/app/lib/auth');
        updateData.password_hash = await hashPassword(userData.password);
        delete updateData.password; // No guardar password en texto plano
      }

      updateData.updated_by = updatedBy;

      // Actualizar usuario
      const { data: updatedUser, error: updateError } = await (this.supabase as any)
        .from('usuarios')
        .update(updateData)
        .eq('id', id)
        .select(`
          *,
          roles!usuarios_rol_id_fkey(
            id,
            nombre,
            descripcion,
            nivel_acceso,
            color,
            icono
          ),
          perfiles!usuarios_perfil_id_fkey(
            id,
            nombre,
            descripcion,
            permisos,
            nivel_seguridad,
            color,
            icono
          )
        `)
        .single();

      if (updateError) {
        console.error('Error actualizando usuario:', updateError);
        return {
          success: false,
          error: 'Error al actualizar usuario en la base de datos'
        };
      }

      // Registrar auditoría
      if (updatedBy) {
        await (this.supabase as any).from('auditoria').insert({
          usuario_id: updatedBy,
          accion: `Usuario actualizó usuario: ${updatedUser.username}`,
          tabla_afectada: 'usuarios',
          registro_id: updatedUser.id,
          datos_nuevos: updatedUser,
        });
      }

      return {
        success: true,
        data: updatedUser,
        message: 'Usuario actualizado exitosamente'
      };
    } catch (error) {
      console.error('Error en updateUser:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Eliminar usuario (soft delete)
   */
  async deleteUser(id: number, deletedBy?: number): Promise<SupabaseResponse<boolean>> {
    try {
      // Verificar si el usuario existe
      const { data: existingUser } = await this.supabase
        .from('usuarios')
        .select('id, username')
        .eq('id', id)
        .single();

      if (!existingUser) {
        return {
          success: false,
          error: 'Usuario no encontrado'
        };
      }

      // Soft delete - marcar como inactivo
      const { error: deleteError } = await this.supabase
        .from('usuarios')
        .update({ 
          is_active: false,
          estado: 'inactivo',
          updated_by: deletedBy
        })
        .eq('id', id);

      if (deleteError) {
        console.error('Error eliminando usuario:', deleteError);
        return {
          success: false,
          error: 'Error al eliminar usuario de la base de datos'
        };
      }

      // Registrar auditoría
      if (deletedBy) {
        await (this.supabase as any).from('auditoria').insert({
          usuario_id: deletedBy,
          accion: `Usuario eliminó usuario: ${existingUser.username}`,
          tabla_afectada: 'usuarios',
          registro_id: id,
        });
      }

      return {
        success: true,
        data: true,
        message: 'Usuario eliminado exitosamente'
      };
    } catch (error) {
      console.error('Error en deleteUser:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Cambiar estado de usuario
   */
  async changeUserStatus(id: number, estado: 'activo' | 'inactivo', updatedBy?: number): Promise<SupabaseResponse<SupabaseUser>> {
    try {
      console.log('changeUserStatus - Parámetros:', { id, estado, updatedBy });
      
      const { data: updatedUser, error } = await (this.supabase as any)
        .from('usuarios')
        .update({ 
          estado,
          updated_by: updatedBy
        })
        .eq('id', id)
        .select(`
          *,
          roles!usuarios_rol_id_fkey(
            id,
            nombre,
            descripcion,
            nivel_acceso,
            color,
            icono
          ),
          perfiles!usuarios_perfil_id_fkey(
            id,
            nombre,
            descripcion,
            permisos,
            nivel_seguridad,
            color,
            icono
          )
        `)
        .single();
        
      console.log('changeUserStatus - Resultado:', { updatedUser, error });

      if (error) {
        console.error('Error cambiando estado:', error);
        return {
          success: false,
          error: 'Error al cambiar estado del usuario'
        };
      }

      // Registrar auditoría
      if (updatedBy) {
        await (this.supabase as any).from('auditoria').insert({
          usuario_id: updatedBy,
          accion: `Usuario cambió estado a: ${estado}`,
          tabla_afectada: 'usuarios',
          registro_id: id,
        });
      }

      return {
        success: true,
        data: updatedUser,
        message: `Usuario ${estado} exitosamente`
      };
    } catch (error) {
      console.error('Error en changeUserStatus:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Obtener roles disponibles
   */
  async getRoles(): Promise<SupabaseResponse<any[]>> {
    try {
      const { data: roles, error } = await this.supabase
        .from('roles')
        .select('*')
        .eq('is_active', true)
        .order('nivel_acceso', { ascending: false });

      if (error) {
        console.error('Error obteniendo roles:', error);
        return {
          success: false,
          error: 'Error al obtener roles'
        };
      }

      return {
        success: true,
        data: roles || []
      };
    } catch (error) {
      console.error('Error en getRoles:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Obtener perfiles disponibles
   */
  async getPerfiles(): Promise<SupabaseResponse<any[]>> {
    try {
      const { data: perfiles, error } = await this.supabase
        .from('perfiles')
        .select('*')
        .eq('is_active', true)
        .order('nivel_seguridad', { ascending: false });

      if (error) {
        console.error('Error obteniendo perfiles:', error);
        return {
          success: false,
          error: 'Error al obtener perfiles'
        };
      }

      return {
        success: true,
        data: perfiles || []
      };
    } catch (error) {
      console.error('Error en getPerfiles:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Suscribirse a cambios en tiempo real
   */
  subscribeToUsers(callback: (payload: any) => void) {
    return this.supabase
      .channel('usuarios_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'usuarios' 
        }, 
        callback
      )
      .subscribe();
  }

  /**
   * Obtener estadísticas de usuarios
   */
  async getUserStats(): Promise<SupabaseResponse<any>> {
    try {
      const { data: stats, error } = await this.supabase
        .rpc('get_users_by_role_stats');

      if (error) {
        console.error('Error obteniendo estadísticas:', error);
        return {
          success: false,
          error: 'Error al obtener estadísticas'
        };
      }

      return {
        success: true,
        data: stats || []
      };
    } catch (error) {
      console.error('Error en getUserStats:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }

  /**
   * Obtener estadísticas completas de usuarios (total, activos, inactivos, bloqueados)
   */
  async getUserStatusStats(): Promise<SupabaseResponse<{ total: number; activos: number; inactivos: number }>> {
    try {
      const { data, error } = await this.supabase
        .from('usuarios')
        .select('estado')
        .eq('is_active', true);

      if (error) {
        console.error('Error obteniendo estadísticas de usuarios:', error);
        return {
          success: false,
          error: 'Error al obtener estadísticas'
        };
      }

      // Calcular estadísticas desde los datos obtenidos
      const statsData = (data || []).reduce((acc, user) => {
        acc.total++;
        if (user.estado === 'activo') acc.activos++;
        else if (user.estado === 'inactivo') acc.inactivos++;
        return acc;
      }, { total: 0, activos: 0, inactivos: 0 });

      return {
        success: true,
        data: statsData
      };
    } catch (error) {
      console.error('Error en getUserStatusStats:', error);
      return {
        success: false,
        error: 'Error interno del servidor'
      };
    }
  }
}

// Exportar instancia singleton
export const supabaseUsersService = new SupabaseUsersService();
export default supabaseUsersService;

