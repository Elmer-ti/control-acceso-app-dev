/**
 * API Route: Usuario Individual (GET, PUT, DELETE)
 * Migrado desde backend/src/controllers/userController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados
// import { hashPassword } from '@/app/lib/auth'; // Comentado: imports no utilizados

// GET /api/users/[id] - Obtener usuario por ID
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = supabaseAdmin();

    const { data: user, error } = await supabase
      .from('usuarios')
      .select('*, roles!usuarios_rol_id_fkey(*), perfiles!usuarios_perfil_id_fkey(*)')
      .eq('id', parseInt(id))
      .eq('is_active', true)
      .single();

    if (error || !user) {
      return NextResponse.json({ success: false, message: 'Usuario no encontrado' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error('Error en GET /api/users/[id]:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

// PUT /api/users/[id] - Actualizar usuario
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { nombre, apellido, email, username, password, rol_id, perfil_id, estado, telefono, direccion } = body;

    const supabase = supabaseAdmin();

    // Buscar usuario
    const { data: user, error: findError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', parseInt(id))
      .single();

    if (findError || !user) {
      return NextResponse.json({ success: false, message: 'Usuario no encontrado' }, { status: 404 });
    }

    const userData = user as any;

    // Verificar si el email ya existe (si se está cambiando)
    if (email && email !== userData.email) {
      const { data: existingEmail } = await supabase
        .from('usuarios')
        .select('id')
        .eq('email', email)
        .neq('id', parseInt(id))
        .single();

      if (existingEmail) {
        return NextResponse.json({ success: false, message: 'El email ya está registrado por otro usuario' }, { status: 400 });
      }
    }

    // Verificar si el username ya existe (si se está cambiando)
    if (username && username !== userData.username) {
      const { data: existingUsername } = await supabase
        .from('usuarios')
        .select('id')
        .eq('username', username)
        .neq('id', parseInt(id))
        .single();

      if (existingUsername) {
        return NextResponse.json({ success: false, message: 'El nombre de usuario ya está en uso por otro usuario' }, { status: 400 });
      }
    }

    // Preparar datos para actualización
    const updateData: any = {
      nombre: nombre || userData.nombre,
      apellido: apellido || userData.apellido,
      email: email || userData.email,
      username: username || userData.username,
      rol_id: rol_id || userData.rol_id,
      perfil_id: perfil_id || userData.perfil_id,
      estado: estado || userData.estado,
      telefono: telefono !== undefined ? telefono : userData.telefono,
      direccion: direccion !== undefined ? direccion : userData.direccion,
      updated_by: request.headers.get('x-user-id') ? parseInt(request.headers.get('x-user-id')!) : null,
    };

    // Si se proporciona nueva contraseña, hashearla
    if (password) {
      updateData.password_hash = await hashPassword(password);
    }

    // Actualizar usuario
    const { data: updatedUser, error: updateError } = await (supabase as any)
      .from('usuarios')
      .update(updateData)
      .eq('id', parseInt(id))
      .select('*, roles!usuarios_rol_id_fkey(*), perfiles!usuarios_perfil_id_fkey(*)')
      .single();

    if (updateError) {
      console.error('Error actualizando usuario:', updateError);
      return NextResponse.json({ success: false, message: 'Error al actualizar usuario' }, { status: 500 });
    }

    // Registrar auditoría
    if (updateData.updated_by) {
      await (supabase as any).from('auditoria').insert({
        usuario_id: updateData.updated_by,
        accion: `Usuario actualizó usuario: ${updatedUser.username}`,
        tabla_afectada: 'usuarios',
        registro_id: updatedUser.id,
        datos_anteriores: user,
        datos_nuevos: updatedUser,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Error en PUT /api/users/[id]:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

// DELETE /api/users/[id] - Eliminar usuario (soft delete)
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = supabaseAdmin();

    const { data: user, error: findError } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', parseInt(id))
      .single();

    if (findError || !user) {
      return NextResponse.json({ success: false, message: 'Usuario no encontrado' }, { status: 404 });
    }

    // Soft delete
    const updated_by = request.headers.get('x-user-id') ? parseInt(request.headers.get('x-user-id')!) : null;

    const { error: deleteError } = await (supabase as any)
      .from('usuarios')
      .update({
        is_active: false,
        estado: 'inactivo',
        updated_by,
      })
      .eq('id', parseInt(id));

    if (deleteError) {
      console.error('Error eliminando usuario:', deleteError);
      return NextResponse.json({ success: false, message: 'Error al eliminar usuario' }, { status: 500 });
    }

    // Registrar auditoría
    if (updated_by) {
      await (supabase as any).from('auditoria').insert({
        usuario_id: updated_by,
        accion: `Usuario eliminó usuario: ${(user as any).username}`,
        tabla_afectada: 'usuarios',
        registro_id: (user as any).id,
        datos_anteriores: user,
      });
    }

    return NextResponse.json({ success: true, message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    console.error('Error en DELETE /api/users/[id]:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

