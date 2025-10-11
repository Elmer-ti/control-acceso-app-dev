/**
 * Tipos de la base de datos
 * Estos tipos se generarán automáticamente desde Supabase en el futuro
 */

export type Database = any; // Tipo placeholder hasta generar tipos automáticos

export type EstadoUsuario = 'activo' | 'inactivo' | 'bloqueado' | 'pendiente';
export type EstadoVisita = 'programada' | 'en_curso' | 'finalizada' | 'cancelada';
export type TipoAcceso = 'entrada' | 'salida';
export type EstadoAcceso = 'permitido' | 'denegado' | 'pendiente';

// Interfaces principales
export interface Usuario {
  id: number;
  uuid: string;
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password_hash: string;
  rol_id: number;
  perfil_id: number;
  telefono?: string;
  direccion?: string;
  foto_perfil?: string;
  estado: EstadoUsuario;
  ultimo_acceso?: string;
  created_at: string;
  updated_at: string;
  created_by?: number;
  updated_by?: number;
}

export interface Rol {
  id: number;
  nombre: string;
  descripcion?: string;
  nivel_acceso: number;
  color?: string;
  icono?: string;
  is_active: boolean;
  created_at: string;
}

export interface Perfil {
  id: number;
  nombre: string;
  descripcion?: string;
  permisos: any;
  nivel_seguridad: number;
  modulos_acceso: string[];
  color?: string;
  icono?: string;
  is_active: boolean;
  created_at: string;
}

export interface Area {
  id: number;
  nombre: string;
  descripcion?: string;
  capacidad_maxima?: number;
  requiere_autorizacion: boolean;
  nivel_seguridad: number;
  is_active: boolean;
  created_at: string;
}

export interface Dispositivo {
  id: number;
  nombre: string;
  tipo: string;
  ubicacion: string;
  ip_address?: string;
  puerto?: number;
  is_active: boolean;
  ultimo_ping?: string;
  created_at: string;
}

export interface PermisoAcceso {
  id: number;
  usuario_id: number;
  area_id: number;
  fecha_inicio: string;
  fecha_fin?: string;
  dias_semana: number[];
  hora_inicio?: string;
  hora_fin?: string;
  is_active: boolean;
  created_at: string;
}

export interface LogAcceso {
  id: number;
  usuario_id: number;
  area_id: number;
  dispositivo_id?: number;
  tipo: TipoAcceso;
  estado: EstadoAcceso;
  metodo_verificacion?: string;
  foto_captura?: string;
  temperatura?: number;
  observaciones?: string;
  created_at: string;
}

export interface Sesion {
  id: number;
  usuario_id: number;
  token: string;
  ip_address?: string;
  user_agent?: string;
  fecha_expiracion: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Auditoria {
  id: number;
  usuario_id?: number;
  accion: string;
  tabla_afectada?: string;
  registro_id?: number;
  datos_anteriores?: any;
  datos_nuevos?: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface ConfiguracionSistema {
  id: number;
  clave: string;
  valor: string;
  tipo_dato: string;
  descripcion?: string;
  categoria?: string;
  is_publico: boolean;
  updated_at: string;
  updated_by?: number;
}

export interface Residente {
  id: number;
  nombre: string;
  apellido: string;
  documento: string;
  tipo_documento: string;
  telefono?: string;
  email?: string;
  unidad_residencial?: string;
  foto?: string;
  estado: string;
  created_at: string;
  updated_at: string;
}

export interface Visita {
  id: number;
  residente_id: number;
  nombre_visitante: string;
  documento_visitante?: string;
  telefono_visitante?: string;
  fecha_programada: string;
  hora_entrada?: string;
  hora_salida?: string;
  estado: EstadoVisita;
  observaciones?: string;
  created_at: string;
  updated_at: string;
}

export interface VisitaExterna {
  id: number;
  nombre: string;
  documento?: string;
  empresa?: string;
  motivo: string;
  fecha_hora_entrada: string;
  fecha_hora_salida?: string;
  autorizado_por?: number;
  estado: string;
  observaciones?: string;
  created_at: string;
}

export interface Enrolamiento {
  id: number;
  usuario_id: number;
  tipo: string;
  datos_biometricos?: any;
  fecha_enrolamiento: string;
  estado: string;
  created_at: string;
  updated_at: string;
}

export interface Bitacora {
  id: number;
  usuario_id?: number;
  tipo_evento: string;
  descripcion: string;
  nivel: string;
  metadata?: any;
  created_at: string;
}
