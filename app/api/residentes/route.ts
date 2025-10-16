/**
 * API Route: Residentes
 * Migrado desde backend/src/controllers/residenteController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search') || '';
    const estado = searchParams.get('estado') || '';
    const tipo_residente = searchParams.get('tipo_residente') || '';
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = (searchParams.get('sortOrder') || 'DESC').toUpperCase();

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    let query = supabase.from('residentes').select('*', { count: 'exact' });

    if (search) {
      query = query.or(`nombre.ilike.%${search}%,apellido_paterno.ilike.%${search}%,apellido_materno.ilike.%${search}%,documento.ilike.%${search}%,direccion_residencia.ilike.%${search}%`);
    }

    if (estado) query = query.eq('estado', estado);
    if (tipo_residente) query = query.eq('tipo_residente', tipo_residente);

    const { data, error, count } = await query
      .order(sortBy, { ascending: sortOrder === 'ASC' })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      pagination: { total: count || 0, page, pages: Math.ceil((count || 0) / limit) },
    });
  } catch (error) {
    console.error('Error en GET /api/residentes:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = supabaseAdmin();

    // Verificar si el documento ya existe
    const { data: existing } = await supabase.from('residentes').select('id').eq('documento', body.documento).single();

    if (existing) {
      return NextResponse.json({ success: false, message: 'El documento ya está registrado' }, { status: 400 });
    }

    const created_by = request.headers.get('x-user-id') ? parseInt(request.headers.get('x-user-id')!) : null;

    const { data, error } = await supabase
      .from('residentes')
      .insert({ ...body, created_by })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Residente creado exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/residentes:', error);
    return NextResponse.json({ success: false, message: 'Error al crear residente' }, { status: 500 });
  }
}

