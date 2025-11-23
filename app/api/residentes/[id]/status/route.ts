import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const residenteId = parseInt(id);
    const { estado } = await request.json();

    console.log('🔄 [PUT STATUS] Cambiando estado de residente ID:', residenteId);
    console.log('   Nuevo estado:', estado);

    // Validar estado
    const estadosValidos = ['activo', 'inactivo'];
    if (!estadosValidos.includes(estado)) {
      console.error('❌ [PUT STATUS] Estado inválido:', estado);
      return NextResponse.json(
        { success: false, error: 'Estado inválido. Debe ser "activo" o "inactivo"' },
        { status: 400 }
      );
    }

    // Verificar que el residente existe
    const { data: existingResidente, error: checkError } = await supabaseAdmin
      .from('residentes')
      .select('id, estado')
      .eq('id', residenteId)
      .single();

    if (checkError || !existingResidente) {
      console.error('❌ [PUT STATUS] Residente no encontrado:', residenteId);
      return NextResponse.json(
        { success: false, error: 'Residente no encontrado', message: checkError?.message },
        { status: 404 }
      );
    }

    console.log('✅ [PUT STATUS] Residente encontrado. Estado actual:', existingResidente.estado);

    // Actualizar estado del residente - usar casting a any si es necesario
    const { data, error } = await supabaseAdmin
      .from('residentes')
      .update({ estado } as any)
      .eq('id', residenteId)
      .select()
      .single();

    if (error) {
      console.error('❌ [PUT STATUS] Error actualizando estado:', error);
      console.error('   Código:', error.code);
      console.error('   Mensaje:', error.message);
      console.error('   Detalles:', error.details);
      return NextResponse.json(
        { 
          success: false, 
          error: 'Error al actualizar estado',
          message: error.message,
          code: error.code,
          details: error.details
        },
        { status: 500 }
      );
    }

    if (!data) {
      console.error('❌ [PUT STATUS] No se retornó data después del update');
      return NextResponse.json(
        { success: false, error: 'No se pudo actualizar el estado del residente' },
        { status: 500 }
      );
    }

    console.log('✅ [PUT STATUS] Estado actualizado exitosamente. Nuevo estado:', data.estado);
    return NextResponse.json({
      success: true,
      data,
      message: `Residente ${estado} exitosamente`
    });

  } catch (error: any) {
    console.error('❌ [PUT STATUS] Error en PUT /api/residentes/[id]/status:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Error interno del servidor',
        message: error?.message || 'Error desconocido'
      },
      { status: 500 }
    );
  }
}
