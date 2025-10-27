/**
 * API Route: Registro de Usuario
 * Crea nuevas cuentas de usuario
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { hashPassword, validateEmail, validatePassword, validateUsername } from '@/app/lib/auth';
import type { UserProfile } from '@/app/types/user';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, apellido, email, username, password, telefono, direccion, rol_id, perfil_id } = body;

    // Validar campos requeridos
    if (!nombre || !apellido || !email || !username || !password) {
      return NextResponse.json(
        {
          success: false,
          message: 'Todos los campos requeridos deben ser proporcionados',
        },
        { status: 400 }
      );
    }

    // Validar formato de email
    if (!validateEmail(email)) {
      return NextResponse.json(
        {
          success: false,
          message: 'El formato del email no es válido',
        },
        { status: 400 }
      );
    }

    // Validar username
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) {
      return NextResponse.json(
        {
          success: false,
          message: usernameValidation.error || 'Username inválido',
        },
        { status: 400 }
      );
    }

    // Validar contraseña
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        {
          success: false,
          message: passwordValidation.errors.join('. '),
        },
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
        {
          success: false,
          message: 'El email ya está registrado',
        },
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
        {
          success: false,
          message: 'El nombre de usuario ya está en uso',
        },
        { status: 400 }
      );
    }

    // Hashear contraseña
    const password_hash = await hashPassword(password);

    // Crear usuario con valores por defecto si no se proporcionan
    const defaultRolId = rol_id || 2; // Asumir rol_id 2 como usuario básico
    const defaultPerfilId = perfil_id || 2; // Asumir perfil_id 2 como básico

    // Crear usuario
    const { data: newUser, error: insertError } = await (supabase as any)
      .from('usuarios')
      .insert({
        nombre,
        apellido,
        email,
        username,
        password_hash,
        rol_id: defaultRolId,
        perfil_id: defaultPerfilId,
        telefono: telefono || null,
        direccion: direccion || null,
        estado: 'activo',
        is_active: true,
      })
      .select('*, roles!usuarios_rol_id_fkey(*), perfiles!usuarios_perfil_id_fkey(*)')
      .single();

    if (insertError) {
      console.error('Error creando usuario:', insertError);
      return NextResponse.json(
        {
          success: false,
          message: 'Error al crear usuario',
        },
        { status: 500 }
      );
    }

    const userData = newUser as any;

    // Registrar evento de auditoría
    await (supabase as any).from('auditoria').insert({
      usuario_id: userData.id,
      accion: 'Usuario se registró',
      tabla_afectada: 'usuarios',
      registro_id: userData.id,
      datos_nuevos: { username, email },
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
      user_agent: request.headers.get('user-agent') || null,
    });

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

    console.log('✅ Registro exitoso para usuario:', username);

    return NextResponse.json(
      {
        success: true,
        message: 'Usuario registrado exitosamente',
        data: userResponse,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('❌ Error en registro:', error);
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

