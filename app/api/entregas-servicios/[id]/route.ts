import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data, error } = await supabaseAdmin().from('entregas_servicios').select('*').eq('id', parseInt(id)).single();
    if (error || !data) return NextResponse.json({ success: false, message: 'Entrega/servicio no encontrado' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error interno' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { data, error } = await (supabaseAdmin() as any).from('entregas_servicios').update(body).eq('id', parseInt(id)).select().single();
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Entrega/servicio actualizado', data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al actualizar' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { data, error } = await (supabaseAdmin() as any).from('entregas_servicios').update(body).eq('id', parseInt(id)).select().single();
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Entrega/servicio actualizado', data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al actualizar' }, { status: 500 });
  }
}

