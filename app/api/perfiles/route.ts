/**
 * API Route: Perfiles
 * Migrado desde backend/src/controllers/userController.js (getProfiles)
 */

import { NextRequest, NextResponse } from 'next/server';
// import { NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

// GET /api/perfiles - Obtener todos los perfiles disponibles
export async function GET() {
  try {
    const supabase = supabaseAdmin();

    const { data: perfiles, error } = await supabase
      .from('perfiles')
      .select('id, nombre, descripcion, permisos, color, icono')
      .eq('is_active', true)
      .order('nombre', { ascending: true });

    if (error) {
      console.error('Error obteniendo perfiles:', error);
      return NextResponse.json(
        { success: false, message: 'Error al obtener perfiles' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: perfiles });
  } catch (error) {
    console.error('Error en GET /api/perfiles:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

