/**
 * API Route: Verificar Token de Autenticación
 * Endpoint para verificar si un token JWT es válido
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { verifyToken } from '@/app/lib/auth'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(request: NextRequest) {
  try {
    // Obtener token del header Authorization o de la cookie
    const authHeader = request.headers.get('authorization');
    const tokenFromHeader = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    const tokenFromCookie = request.cookies.get('token')?.value;
    
    const token = tokenFromHeader || tokenFromCookie;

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

    // Buscar usuario en la base de datos para obtener datos actualizados
    const supabase = supabaseAdmin();
    const { data: user, error: userError } = await supabase
      .from('usuarios')
      .select(`
        id,
        uuid,
        nombre,
        apellido,
        email,
        username,
        telefono,
        foto_perfil,
        estado,
        ultimo_acceso,
        rol_id,
        perfil_id,
        roles!inner(nombre, nivel_acceso, color, icono),
        perfiles!inner(nombre, permisos, nivel_seguridad, modulos_acceso, color, icono)
      `)
      .eq('id', decoded.userId)
      .eq('is_active', true)
      .eq('estado', 'activo')
      .single();

    if (userError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Usuario no encontrado o inactivo',
        },
        { status: 401 }
      );
    }

    const userData = user as any;

    // Construir respuesta del usuario
    const userResponse = {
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
        id: userData.rol_id,
        nombre: userData.roles.nombre,
        nivel_acceso: userData.roles.nivel_acceso,
        color: userData.roles.color,
        icono: userData.roles.icono,
      },
      perfil: {
        id: userData.perfil_id,
        nombre: userData.perfiles.nombre,
        permisos: userData.perfiles.permisos,
        nivel_seguridad: userData.perfiles.nivel_seguridad,
        modulos_acceso: userData.perfiles.modulos_acceso,
        color: userData.perfiles.color,
        icono: userData.perfiles.icono,
      },
      ultimo_acceso: userData.ultimo_acceso,
    };

    return NextResponse.json(
      {
        success: true,
        data: {
          user: userResponse,
          token: token,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('❌ Error verificando token:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Error interno del servidor',
        error: process.env.NODE_ENV === 'development' ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}