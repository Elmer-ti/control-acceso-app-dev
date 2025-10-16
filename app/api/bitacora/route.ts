/**
 * API Route: Bitácora (Auditoría)
 * Migrado desde backend/src/controllers/bitacoraController.js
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

    let query = supabase
      .from('auditoria')
      .select('*, usuarios!auditoria_usuario_id_fkey(id, nombre, apellido, username)', { count: 'exact' });

    if (search) {
      query = query.or(`accion.ilike.%${search}%,tabla_afectada.ilike.%${search}%`);
    }

    const { data, error, count } = await query
      .order('timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data,
      pagination: { total: count || 0, page, pages: Math.ceil((count || 0) / limit) },
    });
  } catch (error) {
    console.error('Error en GET /api/bitacora:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

