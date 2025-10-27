/**
 * API Route: Resetear Contraseña
 * Permite al usuario establecer una nueva contraseña usando un token de recuperación
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { hashPassword, validatePassword } from '@/app/lib/auth';

interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ResetPasswordRequest = await request.json();
    const { token, newPassword } = body;

    // Validar campos requeridos
    if (!token || !newPassword) {
      return NextResponse.json(
        {
          success: false,
          message: 'Token y nueva contraseña son requeridos',
        },
        { status: 400 }
      );
    }

    // Validar contraseña
    const passwordValidation = validatePassword(newPassword);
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

    // Buscar token de recuperación válido
    const { data: resetRecord, error: resetError } = await (supabase as any)
      .from('password_resets')
      .select('*, usuarios!password_resets_usuario_id_fkey(id, email, username, estado, is_active)')
      .eq('token', token)
      .eq('used', false)
      .single();

    if (resetError || !resetRecord) {
      return NextResponse.json(
        {
          success: false,
          message: 'Token inválido o expirado',
        },
        { status: 400 }
      );
    }

    const resetData = resetRecord as any;
    const userData = resetData.usuarios;

    // Verificar que el token no haya expirado
    const expiryDate = new Date(resetData.expires_at);
    if (expiryDate < new Date()) {
      return NextResponse.json(
        {
          success: false,
          message: 'El token ha expirado. Por favor solicita un nuevo token',
        },
        { status: 400 }
      );
    }

    // Verificar que el usuario esté activo
    if (!userData.is_active || userData.estado !== 'activo') {
      return NextResponse.json(
        {
          success: false,
          message: 'El usuario no está activo',
        },
        { status: 400 }
      );
    }

    // Hashear nueva contraseña
    const password_hash = await hashPassword(newPassword);

    // Actualizar contraseña del usuario
    const { error: updateError } = await (supabase as any)
      .from('usuarios')
      .update({ password_hash })
      .eq('id', userData.id);

    if (updateError) {
      console.error('Error actualizando contraseña:', updateError);
      return NextResponse.json(
        {
          success: false,
          message: 'Error al actualizar la contraseña',
        },
        { status: 500 }
      );
    }

    // Marcar token como usado
    await (supabase as any)
      .from('password_resets')
      .update({ used: true, used_at: new Date().toISOString() })
      .eq('id', resetData.id);

    // Registrar evento de auditoría
    await (supabase as any).from('auditoria').insert({
      usuario_id: userData.id,
      accion: 'Usuario reseteó su contraseña',
      tabla_afectada: 'usuarios',
      registro_id: userData.id,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
      user_agent: request.headers.get('user-agent') || null,
    });

    console.log('✅ Contraseña reseteada exitosamente para usuario:', userData.id);

    return NextResponse.json(
      {
        success: true,
        message: 'Contraseña actualizada exitosamente',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('❌ Error en reset-password:', error);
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

