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
    
    console.log('🔍 API PUT /visitas/[id]:', { id, body });
    
    const { data, error } = await (supabaseAdmin() as any).from('visitas').update(body).eq('id', parseInt(id)).select().single();
    
    if (error) {
      console.error('❌ Error en actualización de visita:', error);
      throw error;
    }
    
    console.log('✅ Visita actualizada exitosamente:', data);
    return NextResponse.json({ success: true, message: 'Visita actualizada', data });
  } catch (error) {
    console.error('❌ Error en PUT /visitas/[id]:', error);
    return NextResponse.json({ success: false, message: 'Error al actualizar' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    console.log('🔍 PATCH /visitas/[id]:', { id, body });
    
    const { data, error } = await (supabaseAdmin() as any).from('visitas').update(body).eq('id', parseInt(id)).select().single();
    
    console.log('📝 PATCH resultado:', { data, error });
    
    if (error) {
      console.error('❌ Error en PATCH:', error);
      throw error;
    }
    
    console.log('✅ PATCH exitoso:', data);
    return NextResponse.json({ success: true, message: 'Visita actualizada', data });
  } catch (error) {
    console.error('❌ Error en PATCH /visitas/[id]:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error al actualizar',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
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

