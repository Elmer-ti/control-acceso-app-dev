/**
 * API Route: Cambiar estado de usuario
 * Migrado desde backend/src/controllers/userController.js (toggleUserStatus)
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados
import type { EstadoUsuario } from '@/app/types/database';

// PATCH /api/users/[id]/status - Cambiar estado del usuario
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { estado } = body;

    // Validar estado
    const estadosValidos: EstadoUsuario[] = ['activo', 'inactivo', 'bloqueado', 'pendiente'];
    if (!estadosValidos.includes(estado)) {
      return NextResponse.json(
        { success: false, message: 'Estado no válido' },
        { status: 400 }
      );
    }

    const supabase = supabaseAdmin();

    // Verificar que el usuario existe
    const { data: user, error: findError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', parseInt(id))
      .single();

    if (findError || !user) {
      return NextResponse.json(
        { success: false, message: 'Usuario no encontrado' },
        { status: 404 }
      );
    }

    // Actualizar estado
    const updated_by = request.headers.get('x-user-id')
      ? parseInt(request.headers.get('x-user-id')!)
      : null;

    const { data: updatedUser, error: updateError } = await (supabase as any)
      .from('usuarios')
      .update({ estado, updated_by })
      .eq('id', parseInt(id))
      .select('id, estado')
      .single();

    if (updateError) {
      console.error('Error cambiando estado:', updateError);
      return NextResponse.json(
        { success: false, message: 'Error al cambiar estado' },
        { status: 500 }
      );
    }

    // Registrar auditoría
    if (updated_by) {
      await (supabase as any).from('auditoria').insert({
        usuario_id: updated_by,
        accion: `Cambió estado de usuario a: ${estado}`,
        tabla_afectada: 'usuarios',
        registro_id: parseInt(id),
        datos_anteriores: { estado: (user as any).estado },
        datos_nuevos: { estado },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Estado del usuario cambiado a ${estado}`,
      data: updatedUser,
    });
  } catch (error) {
    console.error('Error en PATCH /api/users/[id]/status:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

