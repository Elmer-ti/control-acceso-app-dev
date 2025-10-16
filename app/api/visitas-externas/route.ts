/**
 * API Route: Visitas Externas
 * Migrado desde backend/src/controllers/visitaExternaController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    let query = supabase.from('visitas_externas').select('*', { count: 'exact' });

    if (search) {
      query = query.or(`nombre.ilike.%${search}%,apellido.ilike.%${search}%,documento.ilike.%${search}%,empresa.ilike.%${search}%`);
    }

    const { data, error, count } = await query
      .order('fecha_ingreso', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      pagination: { total: count || 0, page, pages: Math.ceil((count || 0) / limit) },
    });
  } catch (error) {
    console.error('Error en GET /api/visitas-externas:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = supabaseAdmin();

    const { data, error } = await supabase.from('visitas_externas').insert(body).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Visita externa creada exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/visitas-externas:', error);
    return NextResponse.json({ success: false, message: 'Error al crear visita externa' }, { status: 500 });
  }
}

