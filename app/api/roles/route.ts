/**
 * API Route: Roles
 * Migrado desde backend/src/controllers/userController.js (getRoles)
 */

import { NextRequest, NextResponse } from 'next/server';
// import { NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados

// GET /api/roles - Obtener todos los roles disponibles
export async function GET() {
  try {
    const supabase = supabaseAdmin();

    const { data: roles, error } = await supabase
      .from('roles')
      .select('id, nombre, descripcion, nivel_acceso, color, icono')
      .eq('is_active', true)
      .order('nivel_acceso', { ascending: false });

    if (error) {
      console.error('Error obteniendo roles:', error);
      return NextResponse.json(
        { success: false, message: 'Error al obtener roles' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data: roles });
  } catch (error) {
    console.error('Error en GET /api/roles:', error);
    return NextResponse.json(
      { success: false, message: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

