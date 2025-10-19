import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data, error } = await supabaseAdmin()
      .from('visitas')
      .select(`
        *,
        residente:residentes!residente_id (
          id,
          nombre,
          apellido_paterno,
          apellido_materno,
          numero_residencia,
          direccion_residencia
        )
      `)
      .eq('id', parseInt(id))
      .single();
    if (error || !data) return NextResponse.json({ success: false, message: 'Visita no encontrada' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error interno' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { data, error } = await (supabaseAdmin() as any).from('visitas').update(body).eq('id', parseInt(id)).select().single();
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Visita actualizada', data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al actualizar' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await supabaseAdmin().from('visitas').delete().eq('id', parseInt(id));
    return NextResponse.json({ success: true, message: 'Visita eliminada' });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al eliminar' }, { status: 500 });
  }
}

