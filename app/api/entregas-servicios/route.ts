/**
 * API Route: Entregas y Servicios
 * Migrado desde backend/src/controllers/entregaExternaController.js
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const estado = searchParams.get('estado') || '';
    const fecha_hoy = searchParams.get('fecha_hoy') === 'true';

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    let query = supabase.from('entregas_servicios').select('*', { count: 'exact' });

    if (search) {
      query = query.or(`nombre_completo.ilike.%${search}%,documento.ilike.%${search}%,empresa.ilike.%${search}%`);
    }

    if (estado && estado !== 'todos') {
      query = query.eq('estado', estado);
    }

    if (fecha_hoy) {
      const hoy = new Date();
      const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString();
      const endDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).toISOString();
      query = query.gte('fecha_entrada', startDate).lt('fecha_entrada', endDate);
    }

    const { data, error, count } = await query
      .order('fecha_entrada', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json({
      success: true,
      data: {
        data,
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit)
      }
    });
  } catch (error) {
    console.error('Error en GET /api/entregas-servicios:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = supabaseAdmin();

    const { data, error } = await supabase.from('entregas_servicios').insert(body).select().single();

    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Entrega/servicio creado exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/entregas-servicios:', error);
    return NextResponse.json({ success: false, message: 'Error al crear entrega/servicio' }, { status: 500 });
  }
}

