/**
 * API Route: Login de Usuario
 * Migrado desde backend/src/controllers/authController.js
 * 🛡️ Protegido con rate limiting: 5 intentos por 10 segundos
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { comparePasswords, generateToken } from '@/app/lib/auth';
import { loginRateLimiter, getClientIp, checkRateLimit, getRateLimitHeaders } from '@/app/lib/ratelimit';
import logger, { loggers } from '@/app/lib/logger';
import type { UserProfile } from '@/app/types/user';

export async function POST(request: NextRequest) {
  try {
    // 🛡️ RATE LIMITING: Verificar límite de intentos de login
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimit(loginRateLimiter, ip);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          message: `Demasiados intentos de login. Intenta de nuevo en ${rateLimit.retryAfter} segundos.`,
          error: 'rate_limit_exceeded',
          retryAfter: rateLimit.retryAfter,
        },
        {
          status: 429,
          headers: {
            ...getRateLimitHeaders(rateLimit),
            'Retry-After': (rateLimit.retryAfter || 60).toString(),
          },
        }
      );
    }

    const body = await request.json();
    const { username, password } = body;

    // Validar entrada
    if (!username || !password) {
      return NextResponse.json(
        {
          success: false,
          message: 'Usuario y contraseña son requeridos',
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: 'La contraseña debe tener al menos 6 caracteres',
        },
        { status: 400 }
      );
    }

    const supabase = supabaseAdmin;

    // Buscar usuario en la base de datos
    loggers.auth('Attempting login', { username });

    const { data: user, error: userError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('username', username)
      .eq('is_active', true)
      .eq('estado', 'activo')
      .single();

    if (userError || !user) {
      loggers.security('Login failed - User not found', { username });
      return NextResponse.json(
        {
          success: false,
          message: 'Usuario no encontrado o inactivo',
        },
        { status: 401 }
      );
    }

    logger.debug('User found', { userId: (user as any).id });

    // Verificar contraseña
    const isValidPassword = await comparePasswords(password, (user as any).password_hash);

    if (!isValidPassword) {
      loggers.security('Login failed - Invalid password', { username, userId: (user as any).id });
      return NextResponse.json(
        {
          success: false,
          message: 'Contraseña incorrecta',
        },
        { status: 401 }
      );
    }

    logger.debug('Password validated');

    const userData = user as any;

    // Buscar rol y perfil
    const { data: role } = await supabase
      .from('roles')
      .select('*')
      .eq('id', userData.rol_id)
      .single();

    const { data: profile } = await supabase
      .from('perfiles')
      .select('*')
      .eq('id', userData.perfil_id)
      .single();

    if (!role || !profile) {
      logger.error('Role or profile not found', { 
        userId: userData.id, 
        rolId: userData.rol_id, 
        perfilId: userData.perfil_id 
      });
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

    logger.debug('User data loaded', { 
      role: roleData.nombre, 
      profile: profileData.nombre 
    });

    // Generar token JWT
    const token = generateToken({
      userId: userData.id,
      username: userData.username,
      email: userData.email,
      rol_id: userData.rol_id,
      perfil_id: userData.perfil_id,
    });

    // Actualizar último acceso
    await (supabase as any)
      .from('usuarios')
      .update({ ultimo_acceso: new Date().toISOString() })
      .eq('id', userData.id);

    // Registrar evento de auditoría
    await (supabase as any).from('auditoria').insert({
      usuario_id: userData.id,
      accion: 'Usuario inició sesión',
      tabla_afectada: 'usuarios',
      registro_id: userData.id,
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

    loggers.auth('Login successful', { 
      username, 
      userId: userData.id, 
      role: roleData.nombre 
    });

    // Crear respuesta con cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Login exitoso',
        token,
        user: userResponse,
      },
      { status: 200 }
    );

    // Establecer cookie segura con el token
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'none', // Cambiado para compatibilidad móvil
      maxAge: 60 * 60 * 24, // 24 horas
      path: '/',
    });

    return response;
  } catch (error) {
    logger.error(error instanceof Error ? error : new Error(String(error)), { 
      context: 'login',
      username: body?.username 
    });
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

