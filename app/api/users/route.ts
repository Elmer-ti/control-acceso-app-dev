/**
 * API Route: Usuarios (GET todos, POST crear)
 * Migrado desde backend/src/controllers/userController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados
// import { hashPassword } from '@/app/lib/auth'; // Comentado: imports no utilizados

// GET /api/users - Obtener todos los usuarios con paginación y filtros
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const rol = searchParams.get('rol') || '';
    const estado = searchParams.get('estado') || '';
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = (searchParams.get('sortOrder') || 'desc').toUpperCase();

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    // Construir query base
    let query = supabase
      .from('usuarios')
      .select('*, roles!usuarios_rol_id_fkey(id, nombre, descripcion, nivel_acceso), perfiles!usuarios_perfil_id_fkey(id, nombre, descripcion, permisos)', { count: 'exact' })
      .eq('is_active', true);

    // Aplicar filtros
    if (search) {
      query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%,email.ilike.%${search}%,username.ilike.%${search}%`);
    }

    if (rol) {
      query = query.eq('rol_id', parseInt(rol));
    }

    if (estado) {
      query = query.eq('estado', estado);
    }

    // Aplicar ordenamiento y paginación
    query = query
      .order(sortBy, { ascending: sortOrder === 'ASC' })
      .range(offset, offset + limit - 1);

    const { data: users, error, count } = await query;

    if (error) {
      console.error('Error obteniendo usuarios:', error);
      return NextResponse.json(
        { success: false, message: 'Error al obtener usuarios' },
        { status: 500 }
      );
    }

    // Calcular información de paginación
    const totalPages = Math.ceil((count || 0) / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    console.error('Error en GET /api/users:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

// POST /api/users - Crear nuevo usuario
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, apellido, email, username, password, rol_id, perfil_id, telefono, direccion } = body;

    // Validaciones básicas
    if (!nombre || !apellido || !email || !username || !password || !rol_id || !perfil_id) {
      return NextResponse.json(
        { success: false, message: 'Todos los campos requeridos deben ser proporcionados' },
        { status: 400 }
      );
    }

    const supabase = supabaseAdmin();

    // Verificar si el email ya existe
    const { data: existingEmail } = await supabase
      .from('usuarios')
      .select('id')
      .eq('email', email)
      .single();

    if (existingEmail) {
      return NextResponse.json(
        { success: false, message: 'El email ya está registrado' },
        { status: 400 }
      );
    }

    // Verificar si el username ya existe
    const { data: existingUsername } = await supabase
      .from('usuarios')
      .select('id')
      .eq('username', username)
      .single();

    if (existingUsername) {
      return NextResponse.json(
        { success: false, message: 'El nombre de usuario ya está en uso' },
        { status: 400 }
      );
    }

    // Hashear contraseña
    const password_hash = await hashPassword(password);

    // Obtener ID del usuario que crea (desde headers del middleware)
    const created_by = request.headers.get('x-user-id')
      ? parseInt(request.headers.get('x-user-id')!)
      : null;

    // Crear usuario
    const { data: newUser, error: insertError } = await (supabase as any)
      .from('usuarios')
      .insert({
        nombre,
        apellido,
        email,
        username,
        password_hash,
        rol_id,
        perfil_id,
        telefono: telefono || null,
        direccion: direccion || null,
        estado: 'activo',
        created_by,
      })
      .select('*, roles!usuarios_rol_id_fkey(*), perfiles!usuarios_perfil_id_fkey(*)')
      .single();

    if (insertError) {
      console.error('Error creando usuario:', insertError);
      return NextResponse.json(
        { success: false, message: 'Error al crear usuario' },
        { status: 500 }
      );
    }

    // Registrar auditoría
    if (created_by) {
      await (supabase as any).from('auditoria').insert({
        usuario_id: created_by,
        accion: `Usuario creó nuevo usuario: ${username}`,
        tabla_afectada: 'usuarios',
        registro_id: newUser.id,
        datos_nuevos: newUser,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Usuario creado exitosamente',
        data: newUser,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error en POST /api/users:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

