/**
 * API Route: Solicitar Recuperación de Contraseña
 * Genera un token de recuperación y lo envía por email
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import crypto from 'crypto';

interface ForgotPasswordRequest {
  email?: string;
  username?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ForgotPasswordRequest = await request.json();
    const { email, username } = body;

    // Validar que se proporcione email o username
    if (!email && !username) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email o nombre de usuario es requerido',
        },
        { status: 400 }
      );
    }

    const supabase = supabaseAdmin();

    // Buscar usuario por email o username
    let query = supabase.from('usuarios').select('id, email, username, estado, is_active');

    if (email) {
      query = query.eq('email', email);
    } else if (username) {
      query = query.eq('username', username);
    }

    const { data: user, error: userError } = await query.single();

    // Por seguridad, siempre retornar éxito incluso si el usuario no existe
    // Esto previene enumeración de usuarios
    if (userError || !user) {
      return NextResponse.json(
        {
          success: true,
          message:
            'Si existe una cuenta asociada, recibirás un email con instrucciones para recuperar tu contraseña',
        },
        { status: 200 }
      );
    }

    const userData = user as any;

    // Verificar que el usuario esté activo
    if (!userData.is_active || userData.estado !== 'activo') {
      return NextResponse.json(
        {
          success: true,
          message:
            'Si existe una cuenta asociada, recibirás un email con instrucciones para recuperar tu contraseña',
        },
        { status: 200 }
      );
    }

    // Generar token de recuperación
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hora

    // Guardar token de recuperación
    // NOTA: Asumimos que existe una tabla password_resets o una columna en usuarios
    // Por ahora usaremos una tabla temporal o actualizaremos la tabla usuarios
    
    // Intentar insertar en tabla password_resets si existe
    const { error: tokenError } = await (supabase as any)
      .from('password_resets')
      .insert({
        usuario_id: userData.id,
        token: resetToken,
        expires_at: resetTokenExpiry.toISOString(),
        ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
        user_agent: request.headers.get('user-agent') || null,
      });

    // Si la tabla no existe, intentar actualizar directamente en usuarios
    if (tokenError) {
      // Asumimos que podríamos tener un campo reset_token y reset_token_expiry
      // Por ahora, solo logueamos el error
      console.warn('No se pudo guardar token en password_resets:', tokenError.message);
    }

    // Registrar evento de auditoría
    await (supabase as any).from('auditoria').insert({
      usuario_id: userData.id,
      accion: 'Usuario solicitó recuperación de contraseña',
      tabla_afectada: 'usuarios',
      registro_id: userData.id,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
      user_agent: request.headers.get('user-agent') || null,
    });

    // TODO: Enviar email con el token de recuperación
    // Por ahora solo logueamos que se solicitó
    console.log('🔑 Token de recuperación generado para usuario:', userData.id);
    console.log('🔑 Token:', resetToken);
    console.log('⚠️ IMPLEMENTAR ENVÍO DE EMAIL');

    // En desarrollo, retornar el token (NO HACER ESTO EN PRODUCCIÓN)
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json(
        {
          success: true,
          message: 'Email de recuperación enviado',
          // SOLO EN DESARROLLO: incluir token
          token: resetToken,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Si existe una cuenta asociada, recibirás un email con instrucciones para recuperar tu contraseña',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('❌ Error en forgot-password:', error);
    
    // Retornar éxito genérico por seguridad
    return NextResponse.json(
      {
        success: true,
        message: 'Si existe una cuenta asociada, recibirás un email con instrucciones para recuperar tu contraseña',
      },
      { status: 200 }
    );
  }
}

