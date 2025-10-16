// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data, error } = await supabaseAdmin().from('visitas_externas').select('*').eq('id', parseInt(id)).single();
    if (error || !data) return NextResponse.json({ success: false, message: 'Visita externa no encontrada' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error interno' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { data, error } = await (supabaseAdmin() as any).from('visitas_externas').update(body).eq('id', parseInt(id)).select().single();
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Visita externa actualizada', data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al actualizar' }, { status: 500 });
  }
}

