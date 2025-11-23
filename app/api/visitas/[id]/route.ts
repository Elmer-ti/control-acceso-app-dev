import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data, error } = await supabaseAdmin
      .from('visitas')
      .select(`
        *,
        residente:residentes!residente_id (
          id,
          nombre,
          apellido_paterno,
          apellido_materno,
          numero_residencia,
          direccion_residencia
        )
      `)
      .eq('id', parseInt(id))
      .single();
    if (error || !data) return NextResponse.json({ success: false, message: 'Visita no encontrada' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error interno' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const visitaId = parseInt(id);
    const body = await request.json();
    
    console.log('🔄 [PUT] Actualizando visita ID:', visitaId);
    console.log('   Datos recibidos:', JSON.stringify(body, null, 2));
    console.log('   Tipo de datos:', typeof body);
    console.log('   Keys en body:', Object.keys(body || {}));
    
    // Validar que el body no esté vacío
    if (!body || Object.keys(body).length === 0) {
      console.error('❌ [PUT] Body vacío o inválido');
      return NextResponse.json(
        { success: false, message: 'No se proporcionaron datos para actualizar', error: 'Body vacío' },
        { status: 400 }
      );
    }
    
    // Verificar que la visita existe
    console.log('🔍 [PUT] Verificando existencia de la visita...');
    const { data: existingVisita, error: checkError } = await supabaseAdmin
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante')
      .eq('id', visitaId)
      .single();
    
    if (checkError) {
      console.error('❌ [PUT] Error verificando visita:', checkError);
      console.error('   Código:', checkError.code);
      console.error('   Mensaje:', checkError.message);
      return NextResponse.json(
        { 
          success: false, 
          message: 'Error al verificar visita', 
          error: checkError.message,
          code: checkError.code
        },
        { status: 500 }
      );
    }
    
    if (!existingVisita) {
      console.error('❌ [PUT] Visita no encontrada:', visitaId);
      return NextResponse.json(
        { success: false, message: 'Visita no encontrada', error: 'La visita con el ID proporcionado no existe' },
        { status: 404 }
      );
    }
    
    console.log('✅ [PUT] Visita encontrada:', existingVisita.nombre_visitante);
    
    // Limpiar el body: remover campos undefined y procesar campos opcionales
    const updateData: any = {};
    const camposPermitidos = [
      'residente_id', 'nombre_visitante', 'apellido_paterno', 'apellido_materno',
      'documento_visitante', 'tipo_documento', 'telefono_visitante', 'fecha_visita',
      'hora_entrada', 'hora_salida', 'departamento_visita', 'ingreso_vehiculo',
      'estado', 'observaciones', 'vehiculo_placa', 'vehiculo_modelo', 'vehiculo_color'
    ];
    
    // Campos opcionales que pueden ser NULL en la BD
    const camposOpcionales = [
      'apellido_paterno', 'apellido_materno', 'telefono_visitante', 'hora_entrada',
      'hora_salida', 'departamento_visita', 'observaciones', 'vehiculo_placa',
      'vehiculo_modelo', 'vehiculo_color'
    ];
    
    for (const key of camposPermitidos) {
      if (body[key] !== undefined) {
        // Si el campo está definido en el body, procesarlo
        if (camposOpcionales.includes(key)) {
          // Campos opcionales: convertir string vacío a null
          if (body[key] === '' || body[key] === null) {
            updateData[key] = null;
          } else {
            updateData[key] = body[key];
          }
        } else {
          // Campos requeridos: solo incluir si tiene valor
          if (body[key] !== '' && body[key] !== null && body[key] !== undefined) {
            updateData[key] = body[key];
          }
        }
      }
    }
    
    console.log('📝 [PUT] Datos a actualizar (limpios):', JSON.stringify(updateData, null, 2));
    console.log('   Campos a actualizar:', Object.keys(updateData));
    
    if (Object.keys(updateData).length === 0) {
      console.error('❌ [PUT] No hay campos válidos para actualizar');
      return NextResponse.json(
        { success: false, message: 'No hay campos válidos para actualizar', error: 'Todos los campos están vacíos o son inválidos' },
        { status: 400 }
      );
    }
    
    // Actualizar visita
    console.log('💾 [PUT] Ejecutando UPDATE en Supabase...');
    const { data, error } = await supabaseAdmin
      .from('visitas')
      .update(updateData)
      .eq('id', visitaId)
      .select()
      .single();
    
    if (error) {
      console.error('❌ Error en actualización de visita:', error);
      console.error('   Código:', error.code);
      console.error('   Mensaje:', error.message);
      console.error('   Detalles:', error.details);
      console.error('   Hint:', error.hint);
      console.error('   Datos que se intentaron actualizar:', JSON.stringify(body, null, 2));
      
      // Mensajes de error más amigables según el tipo de error
      let errorMessage = error.message || 'Error al actualizar la visita';
      let statusCode = 500;
      
      if (error.code === '23505') {
        // Violación de constraint único
        errorMessage = 'Ya existe una visita con estos datos. Por favor, verifica la información.';
        statusCode = 400;
      } else if (error.code === '23503') {
        // Violación de foreign key
        errorMessage = 'Error de referencia: El residente seleccionado no existe o no es válido.';
        statusCode = 400;
      } else if (error.code === '23514') {
        // Violación de constraint CHECK
        errorMessage = 'Uno o más valores no son válidos. Verifica que los datos cumplan con los requisitos.';
        statusCode = 400;
      } else if (error.code === '42501') {
        // Error de permisos
        errorMessage = 'No tienes permisos para actualizar esta visita.';
        statusCode = 403;
      } else if (error.code === 'PGRST116') {
        // No se encontró el registro
        errorMessage = 'La visita no fue encontrada.';
        statusCode = 404;
      }
      
      return NextResponse.json(
        { 
          success: false, 
          message: errorMessage,
          error: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        },
        { status: statusCode }
      );
    }
    
    if (!data) {
      console.error('❌ No se recibieron datos después de la actualización');
      return NextResponse.json(
        { success: false, message: 'No se pudo actualizar la visita. No se recibieron datos.' },
        { status: 404 }
      );
    }
    
    console.log('✅ Visita actualizada exitosamente:', data);
    return NextResponse.json({ success: true, message: 'Visita actualizada', data });
  } catch (error) {
    console.error('❌ Error en PUT /visitas/[id]:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error al actualizar',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    console.log('🔍 PATCH /visitas/[id]:', { id, body });
    
    const { data, error } = await (supabaseAdmin as any).from('visitas').update(body).eq('id', parseInt(id)).select().single();
    
    console.log('📝 PATCH resultado:', { data, error });
    
    if (error) {
      console.error('❌ Error en PATCH:', error);
      throw error;
    }
    
    console.log('✅ PATCH exitoso:', data);
    return NextResponse.json({ success: true, message: 'Visita actualizada', data });
  } catch (error) {
    console.error('❌ Error en PATCH /visitas/[id]:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error al actualizar',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await supabaseAdmin.from('visitas').delete().eq('id', parseInt(id));
    return NextResponse.json({ success: true, message: 'Visita eliminada' });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al eliminar' }, { status: 500 });
  }
}

