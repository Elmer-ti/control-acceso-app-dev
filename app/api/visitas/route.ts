/**
 * API Route: Visitas
 * Migrado desde backend/src/controllers/visitaController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const estado = searchParams.get('estado') || '';
    const fecha = searchParams.get('fecha') || '';

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    let query = supabase.from('visitas').select('*', { count: 'exact' });

    // Filtros
    if (search) {
      query = query.or(`nombre.ilike.%${search}%,apellido_paterno.ilike.%${search}%,documento.ilike.%${search}%,departamento.ilike.%${search}%`);
    }

    if (estado && estado !== 'todos') {
      query = query.eq('estado', estado);
    }

    if (fecha) {
      const startDate = new Date(fecha).toISOString();
      const endDate = new Date(fecha);
      endDate.setDate(endDate.getDate() + 1);
      query = query.gte('fecha_ingreso', startDate).lt('fecha_ingreso', endDate.toISOString());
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
    console.error('Error en GET /api/visitas:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = supabaseAdmin();

    const { data, error } = await supabase.from('visitas').insert(body).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Visita creada exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/visitas:', error);
    return NextResponse.json({ success: false, message: 'Error al crear visita' }, { status: 500 });
  }
}

