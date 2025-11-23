import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  console.log('🔄 API: POST /api/visitas/[id]/salida - INICIO');
  console.log('🔄 API: Request URL:', request.url);
  console.log('🔄 API: Request method:', request.method);
  
  try {
    const { id } = await params;
    console.log('🔄 API: POST /api/visitas/[id]/salida llamado con ID:', id);
    console.log('🔄 API: ID type:', typeof id, 'ID value:', id);
    
    // Validar que el ID sea un número válido
    const idNumber = parseInt(id);
    if (isNaN(idNumber) || idNumber <= 0) {
      console.error('❌ API: ID inválido:', id);
      return NextResponse.json({ 
        success: false, 
        message: 'ID de visita inválido' 
      }, { status: 400 });
    }
    
    const supabase = supabaseAdmin;
    console.log('🔄 API: Supabase cliente creado');
    
    // Obtener la visita actual
    console.log('🔄 API: Buscando visita con ID:', idNumber);
    const { data: visita, error: fetchError } = await supabase
      .from('visitas')
      .select('*')
      .eq('id', idNumber)
      .single();

    console.log('📝 API: Visita encontrada:', visita);
    console.log('📝 API: Error al buscar visita:', fetchError);

    if (fetchError || !visita) {
      console.error('❌ API: Visita no encontrada');
      return NextResponse.json({ success: false, message: 'Visita no encontrada' }, { status: 404 });
    }

    // Verificar que la visita esté activa
    if (visita.estado !== 'activa') {
      console.error('❌ API: Visita no está activa, estado actual:', visita.estado);
      return NextResponse.json({ 
        success: false, 
        message: 'Solo se puede registrar salida de visitas activas' 
      }, { status: 400 });
    }

    // Registrar la salida con la hora actual (formato HH:MM:SS)
    const now = new Date();
    const hora_salida = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const updated_at = now.toISOString();
    console.log('🔄 API: Registrando salida con hora:', hora_salida);
    
    const { data, error } = await supabase
      .from('visitas')
      .update({
        hora_salida,
        estado: 'completada',
        updated_at
      })
      .eq('id', parseInt(id))
      .select()
      .single();

    console.log('📝 API: Resultado de la actualización:', { data, error });

    if (error) {
      console.error('❌ API: Error al registrar salida:', error);
      return NextResponse.json({ 
        success: false, 
        message: 'Error al registrar la salida' 
      }, { status: 500 });
    }

    console.log('✅ API: Salida registrada exitosamente');
    const response = { 
      success: true, 
      message: 'Salida registrada exitosamente', 
      data 
    };
    console.log('📝 API: Respuesta final:', response);
    return NextResponse.json(response);

  } catch (error) {
    console.error('❌ API: Error en POST /api/visitas/[id]/salida:', error);
    console.error('❌ API: Error type:', typeof error);
    console.error('❌ API: Error message:', error instanceof Error ? error.message : 'Unknown error');
    console.error('❌ API: Error stack:', error instanceof Error ? error.stack : 'No stack');
    
    return NextResponse.json({ 
      success: false, 
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}
