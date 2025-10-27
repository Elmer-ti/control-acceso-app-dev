import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { estado } = await request.json();

    // Validar estado
    const estadosValidos = ['activo', 'inactivo'];
    if (!estadosValidos.includes(estado)) {
      return NextResponse.json(
        { success: false, error: 'Estado inválido' },
        { status: 400 }
      );
    }

    // Actualizar estado del residente
    const { data, error } = await supabaseAdmin()
      .from('residentes')
      .update({ estado })
      .eq('id', parseInt(id))
      .select()
      .single();

    if (error) {
      console.error('Error actualizando estado del residente:', error);
      return NextResponse.json(
        { success: false, error: 'Error al actualizar estado' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
      message: `Residente ${estado} exitosamente`
    });

  } catch (error) {
    console.error('Error en PUT /api/residentes/[id]/status:', error);
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
