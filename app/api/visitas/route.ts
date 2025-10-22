/**
 * API Route: Visitas
 * Migrado desde backend/src/controllers/visitaController.js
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
    const fecha = searchParams.get('fecha') || '';
    const fecha_hoy = searchParams.get('fecha_hoy') === 'true';

    const offset = (page - 1) * limit;
    const supabase = supabaseAdmin();

    // Consulta simple sin relación por ahora
    let query = supabase.from('visitas')
      .select('*', { count: 'exact' });

    // Filtros
    if (search) {
      query = query.or(`nombre_visitante.ilike.%${search}%,documento_visitante.ilike.%${search}%,telefono_visitante.ilike.%${search}%`);
    }

    if (estado && estado !== 'todos') {
      query = query.eq('estado', estado);
    }

    if (fecha_hoy) {
      const hoy = new Date();
      const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString();
      const endDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).toISOString();
      query = query.gte('fecha_visita', startDate).lt('fecha_visita', endDate);
    } else if (fecha) {
      const startDate = new Date(fecha).toISOString();
      const endDate = new Date(fecha);
      endDate.setDate(endDate.getDate() + 1);
      query = query.gte('fecha_visita', startDate).lt('fecha_visita', endDate.toISOString());
    }

    // Primero obtener el conteo total sin paginación
    const { count } = await query.select('*', { count: 'exact', head: true });
    
    // Luego obtener los datos con paginación
    const { data, error } = await query
      .order('fecha_visita', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    console.log(`🔍 API Visitas - Total: ${count}, Página: ${page}, Límite: ${limit}, Datos devueltos: ${data?.length || 0}`);

    return NextResponse.json({
      success: true,
      data,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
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
    console.log('🔍 POST /api/visitas - Datos recibidos:', body);
    
    const supabase = supabaseAdmin();

    // Validar campos requeridos
    if (!body.nombre_visitante || !body.documento_visitante || !body.residente_id) {
      return NextResponse.json({ 
        success: false, 
        message: 'Faltan campos requeridos: nombre_visitante, documento_visitante, residente_id' 
      }, { status: 400 });
    }

    const { data, error } = await supabase.from('visitas').insert(body).select().single();

    if (error) {
      console.error('❌ Error en Supabase:', error);
      throw error;
    }

    console.log('✅ Visita creada exitosamente:', data);
    return NextResponse.json({ success: true, message: 'Visita creada exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('Error en POST /api/visitas:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error al crear visita',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

