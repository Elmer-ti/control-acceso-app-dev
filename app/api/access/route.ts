/**
 * API Route: Access (Logs de Acceso)
 * Migrado desde backend/src/controllers/accessController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    const { data, error, count } = await supabase
      .from('logs_acceso')
      .select('*, usuarios!logs_acceso_usuario_id_fkey(id, nombre, apellido), areas!logs_acceso_area_id_fkey(id, nombre)', { count: 'exact' })
      .order('timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      pagination: { total: count || 0, page, pages: Math.ceil((count || 0) / limit) },
    });
  } catch (error) {
    console.error('Error en GET /api/access:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = supabaseAdmin();

    const { data, error } = await supabase.from('logs_acceso').insert(body).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Log de acceso creado', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/access:', error);
    return NextResponse.json({ success: false, message: 'Error al crear log' }, { status: 500 });
  }
}

