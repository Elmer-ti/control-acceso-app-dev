/**
 * API Route: Enrolamiento
 * Sistema de registro biométrico/facial
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { usuario_id, tipo, datos_biometricos } = body;

    if (!usuario_id || !tipo) {
      return NextResponse.json(
        { success: false, message: 'usuario_id y tipo son requeridos' },
        { status: 400 }
      );
    }

    const supabase = supabaseAdmin();

    // Crear registro de enrolamiento (ajustar según tu esquema real)
    const { data, error } = await (supabase as any)
      .from('enrolamientos')
      .insert({
        usuario_id,
        tipo,
        datos_biometricos,
        fecha_enrolamiento: new Date().toISOString(),
        estado: 'activo',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creando enrolamiento:', error);
      return NextResponse.json(
        { success: false, message: 'Error al crear enrolamiento' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Enrolamiento creado exitosamente', data },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error en POST /api/enrolamiento:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const usuario_id = searchParams.get('usuario_id');

    const supabase = supabaseAdmin();

    let query = supabase.from('enrolamientos').select('*');

    if (usuario_id) {
      query = query.eq('usuario_id', parseInt(usuario_id));
    }

    const { data, error } = await query.order('fecha_enrolamiento', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error en GET /api/enrolamiento:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

