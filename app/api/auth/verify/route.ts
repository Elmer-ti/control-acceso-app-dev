/**
 * API Route: Verificar Token y Obtener Usuario Actual
 * Migrado desde backend/src/controllers/authController.js (getCurrentUser)
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { verifyToken } from '@/app/lib/auth';
import type { UserProfile } from '@/app/types/user';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: 'Token de autenticación requerido',
        },
        { status: 401 }
      );
    }

    // Verificar token
    const decoded = verifyToken(token);

    if (!decoded) {
      return NextResponse.json(
        {
          success: false,
          message: 'Token inválido o expirado',
        },
        { status: 401 }
      );
    }

    const supabase = supabaseAdmin();

    // Buscar usuario
    const { data: user, error: userError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', decoded.userId)
      .eq('is_active', true)
      .single();

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Usuario no encontrado',
        },
        { status: 404 }
      );
    }

    const userData = user as any;

    // Buscar rol y perfil
    const { data: role } = await supabase.from('roles').select('*').eq('id', userData.rol_id).single();

    const { data: profile } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', userData.perfil_id)
      .single();

    if (!role || !profile) {
      return NextResponse.json(
        {
          success: false,
          message: 'Error al cargar datos del usuario',
        },
        { status: 500 }
      );
    }

    const roleData = role as any;
    const profileData = profile as any;

    // Construir respuesta del usuario
    const userResponse: UserProfile = {
      id: userData.id,
      uuid: userData.uuid,
      nombre: userData.nombre,
      apellido: userData.apellido,
      email: userData.email,
      username: userData.username,
      telefono: userData.telefono,
      foto_perfil: userData.foto_perfil,
      estado: userData.estado,
      rol: {
        id: roleData.id,
        nombre: roleData.nombre,
        nivel_acceso: roleData.nivel_acceso,
        color: roleData.color,
        icono: roleData.icono,
      },
      perfil: {
        id: profileData.id,
        nombre: profileData.nombre,
        permisos: profileData.permisos,
        nivel_seguridad: profileData.nivel_seguridad,
        modulos_acceso: profileData.modulos_acceso,
        color: profileData.color,
        icono: profileData.icono,
      },
      ultimo_acceso: userData.ultimo_acceso,
    };

    return NextResponse.json(
      {
        success: true,
        user: userResponse,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('❌ Error al verificar usuario:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Error interno del servidor',
      },
      { status: 500 }
    );
  }
}

