/**
 * API Route: Residentes
 * Migrado desde backend/src/controllers/residenteController.js
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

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
      data: {
        data,
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit)
      }
    });
  } catch (error) {
    console.error('Error en GET /api/residentes:', error);
    return NextResponse.json({ success: false, message: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('🔍 POST /api/residentes - Datos recibidos:', body);
    
    const supabase = supabaseAdmin();

    // Verificar si el documento ya existe
    console.log('🔍 Verificando documento existente:', body.documento);
    const { data: existing } = await supabase.from('residentes').select('id').eq('documento', body.documento).single();

    if (existing) {
      console.log('❌ Documento ya existe:', existing);
      return NextResponse.json({ success: false, message: 'El documento ya está registrado' }, { status: 400 });
    }

    const created_by = request.headers.get('x-user-id') ? parseInt(request.headers.get('x-user-id')!) : null;
    console.log('👤 Usuario creador:', created_by);

    console.log('💾 Insertando residente en la base de datos...');
    const { data, error } = await supabase
      .from('residentes')
      .insert({ ...body, created_by })
      .select()
      .single();

    if (error) {
      console.error('❌ Error de Supabase:', error);
      throw error;
    }

    console.log('✅ Residente creado exitosamente:', data);
    return NextResponse.json({ success: true, message: 'Residente creado exitosamente', data }, { status: 201 });
  } catch (error) {
    console.error('❌ Error en POST /api/residentes:', error);
    return NextResponse.json({ success: false, message: 'Error al crear residente' }, { status: 500 });
  }
}

