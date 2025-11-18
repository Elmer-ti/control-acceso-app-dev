/**
 * API Route: Visitas
 * Migrado desde backend/src/controllers/visitaController.js
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    console.log('📥 GET /api/visitas - Iniciando...');
    
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const estado = searchParams.get('estado') || '';
    const fecha = searchParams.get('fecha') || '';
    const fecha_hoy = searchParams.get('fecha_hoy') === 'true';

    const offset = (page - 1) * limit;
    
    console.log('🔍 Parámetros:', { page, limit, search, estado, fecha, fecha_hoy });
    
    // Verificar conexión a Supabase
    if (!supabaseAdmin) {
      console.error('❌ supabaseAdmin no está configurado');
      return NextResponse.json({ 
        success: false, 
        message: 'Error de configuración del servidor',
        error: 'supabaseAdmin not configured'
      }, { status: 500 });
    }
    
    const supabase = supabaseAdmin;
    console.log('✅ Conexión a Supabase OK');

    // Consulta para mostrar TODAS las visitas (sincronizadas y manuales)
    let query = supabase.from('visitas')
      .select('*', { count: 'exact' });

    // Filtros adicionales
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

    // Obtener datos con paginación y conteo
    // 🚀 OPTIMIZACIÓN: Asegurar que hora_entrada se incluya explícitamente
    const { data, error, count } = await query
      .select('id, residente_id, nombre_visitante, apellido_paterno, apellido_materno, documento_visitante, tipo_documento, telefono_visitante, fecha_visita, hora_entrada, hora_salida, estado, observaciones, foto_visitante, vehiculo_placa, vehiculo_modelo, vehiculo_color, departamento_visita, ingreso_vehiculo, created_at, updated_at')
      .order('fecha_visita', { ascending: false })
      .order('hora_entrada', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('❌ Error en query Supabase:', error);
      return NextResponse.json({ 
        success: false, 
        message: 'Error al consultar visitas',
        error: error.message || 'Error desconocido',
        details: error
      }, { status: 500 });
    }

    console.log(`✅ API Visitas - Total: ${count}, Página: ${page}, Límite: ${limit}, Datos devueltos: ${data?.length || 0}`);

    return NextResponse.json({
      success: true,
      data,
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
      pagination: { total: count || 0, page, pages: Math.ceil((count || 0) / limit) },
    });
  } catch (error: any) {
    console.error('❌ Error CRÍTICO en GET /api/visitas:', error);
    console.error('Stack:', error?.stack);
    return NextResponse.json({ 
      success: false, 
      message: 'Error interno del servidor',
      error: error?.message || 'Error desconocido',
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('🔍 POST /api/visitas - Datos recibidos:', body);
    
    const supabase = supabaseAdmin;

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

