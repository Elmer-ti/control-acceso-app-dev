import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { data, error } = await supabaseAdmin.from('residentes').select('*').eq('id', parseInt(id)).single();
    if (error || !data) return NextResponse.json({ success: false, message: 'Residente no encontrado' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error interno' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const residenteId = parseInt(id);
    const body = await request.json();
    
    console.log('🔄 [PUT] Actualizando residente ID:', residenteId);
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
    
    // Verificar que el residente existe
    console.log('🔍 [PUT] Verificando existencia del residente...');
    const { data: existingResidente, error: checkError } = await supabaseAdmin
      .from('residentes')
      .select('id, nombre, apellido_paterno')
      .eq('id', residenteId)
      .single();
    
    if (checkError) {
      console.error('❌ [PUT] Error verificando residente:', checkError);
      console.error('   Código:', checkError.code);
      console.error('   Mensaje:', checkError.message);
      return NextResponse.json(
        { 
          success: false, 
          message: 'Error al verificar residente', 
          error: checkError.message,
          code: checkError.code
        },
        { status: 500 }
      );
    }
    
    if (!existingResidente) {
      console.error('❌ [PUT] Residente no encontrado:', residenteId);
      return NextResponse.json(
        { success: false, message: 'Residente no encontrado', error: 'El residente con el ID proporcionado no existe' },
        { status: 404 }
      );
    }
    
    console.log('✅ [PUT] Residente encontrado:', existingResidente.nombre, existingResidente.apellido_paterno);
    
    // Limpiar el body: remover campos undefined, null, y campos que no deberían actualizarse
    const updateData: any = {};
    const camposPermitidos = [
      'nombre', 'apellido_paterno', 'apellido_materno', 'tipo_documento', 'documento',
      'fecha_nacimiento', 'telefono', 'email', 'direccion_residencia', 'numero_residencia',
      'tipo_residencia', 'tipo_residente', 'fecha_ingreso', 'estado', 'observaciones'
    ];
    
    // Campos opcionales que pueden ser NULL en la BD
    const camposOpcionales = [
      'apellido_materno', 'telefono', 'email', 'fecha_nacimiento', 
      'direccion_residencia', 'numero_residencia', 'tipo_residencia', 
      'fecha_ingreso', 'observaciones'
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
          if (body[key] !== '' && body[key] !== null) {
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
    
    // Actualizar residente
    console.log('💾 [PUT] Ejecutando UPDATE en Supabase...');
    const { data, error } = await supabaseAdmin
      .from('residentes')
      .update(updateData)
      .eq('id', residenteId)
      .select()
      .single();
    
    if (error) {
      console.error('❌ [PUT] Error actualizando residente:', error);
      console.error('   Código:', error.code);
      console.error('   Mensaje:', error.message);
      console.error('   Detalles:', error.details);
      console.error('   Hint:', error.hint);
      console.error('   Datos que se intentaron actualizar:', JSON.stringify(updateData, null, 2));
      
      // Mensajes de error más amigables según el tipo de error
      let errorMessage = error.message;
      let statusCode = 500;
      
      if (error.code === '23505') {
        // Violación de constraint único (ej: documento duplicado)
        errorMessage = 'El documento ya existe en otro residente. Por favor, verifica el número de documento.';
        statusCode = 400;
      } else if (error.code === '23503') {
        // Violación de foreign key
        errorMessage = 'Error de referencia: Verifica que los datos relacionados sean válidos.';
        statusCode = 400;
      } else if (error.code === '23514') {
        // Violación de constraint CHECK
        errorMessage = 'Uno o más valores no son válidos. Verifica que los datos cumplan con los requisitos.';
        statusCode = 400;
      } else if (error.code === '42501') {
        // Error de permisos
        errorMessage = 'No tienes permisos para actualizar este residente.';
        statusCode = 403;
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
      console.error('❌ [PUT] No se retornó data después del update');
      console.error('   Esto puede indicar un problema con RLS o permisos');
      console.error('   Verificando si el residente aún existe...');
      
      // Verificar si el residente aún existe
      const { data: verifyData, error: verifyError } = await supabaseAdmin
        .from('residentes')
        .select('id, nombre, apellido_paterno')
        .eq('id', residenteId)
        .single();
      
      if (verifyError || !verifyData) {
        console.error('❌ [PUT] El residente ya no existe después del update');
        return NextResponse.json(
          { 
            success: false, 
            message: 'El residente fue eliminado o no existe',
            error: 'No se pudo verificar el estado del residente después de la actualización'
          },
          { status: 500 }
        );
      }
      
      console.log('⚠️ [PUT] El residente existe pero el update no retornó data');
      console.log('   Esto puede ser un problema de RLS o de la query SELECT');
      return NextResponse.json(
        { 
          success: false, 
          message: 'No se pudo actualizar el residente',
          error: 'La operación no retornó datos. Verifique permisos RLS o intente nuevamente.'
        },
        { status: 500 }
      );
    }
    
    console.log('✅ [PUT] Residente actualizado exitosamente');
    console.log('   Datos actualizados:', JSON.stringify(data, null, 2));
    return NextResponse.json({ success: true, message: 'Residente actualizado', data });
  } catch (error: any) {
    console.error('❌ [PUT] Error en PUT /api/residentes/[id]:', error);
    console.error('   Tipo:', typeof error);
    console.error('   Mensaje:', error?.message);
    console.error('   Stack:', error?.stack);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error al actualizar', 
        error: error?.message || 'Error desconocido',
        stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const residenteId = parseInt(id);
    
    console.log('🗑️ [DELETE] Intentando eliminar residente ID:', residenteId);
    console.log('   ID recibido:', id);
    console.log('   ID parseado:', residenteId);
    
    // Verificar que el residente existe
    console.log('🔍 Buscando residente...');
    const { data: residente, error: errorGet } = await supabaseAdmin
      .from('residentes')
      .select('id, estado, nombre, apellido_paterno')
      .eq('id', residenteId)
      .single();
    
    if (errorGet) {
      console.error('❌ [DELETE] Error obteniendo residente:', errorGet);
      console.error('   Código:', errorGet.code);
      console.error('   Mensaje:', errorGet.message);
      console.error('   Detalles:', errorGet.details);
      return NextResponse.json(
        { 
          success: false, 
          message: 'Error al buscar residente', 
          error: errorGet.message, 
          code: errorGet.code,
          details: errorGet.details
        },
        { status: 500 }
      );
    }
    
    if (!residente) {
      console.log('⚠️ [DELETE] Residente no encontrado:', residenteId);
      return NextResponse.json(
        { success: false, message: 'Residente no encontrado' },
        { status: 404 }
      );
    }
    
    console.log('✅ [DELETE] Residente encontrado:', residente);
    console.log('   Nombre:', residente.nombre, residente.apellido_paterno);
    console.log('   Estado actual:', residente.estado);
    
    // ELIMINAR REALMENTE el registro de la base de datos
    console.log('🗑️ [DELETE] Eliminando residente de la base de datos...');
    
    // Eliminar el registro usando DELETE
    const { data: deleteResult, error: deleteError } = await supabaseAdmin
      .from('residentes')
      .delete()
      .eq('id', residenteId)
      .select()
      .single();
    
    if (deleteError) {
      console.error('❌ [DELETE] Error eliminando residente:', deleteError);
      console.error('   Código:', deleteError.code);
      console.error('   Mensaje:', deleteError.message);
      console.error('   Detalles:', deleteError.details);
      console.error('   Hint:', deleteError.hint);
      
      // Si falla el DELETE, intentar cambiar estado a inactivo como fallback
      console.log('⚠️ [DELETE] DELETE falló, intentando cambiar estado a inactivo como fallback...');
      const { data: updateResult, error: updateError } = await supabaseAdmin
        .from('residentes')
        .update({ estado: 'inactivo' })
        .eq('id', residenteId)
        .select()
        .single();
      
      if (updateError) {
        console.error('❌ [DELETE] Error en fallback (update estado):', updateError);
        return NextResponse.json(
          { 
            success: false, 
            message: 'Error al eliminar residente', 
            error: deleteError.message,
            code: deleteError.code,
            details: deleteError.details,
            hint: deleteError.hint,
            fallback_error: updateError.message
          },
          { status: 500 }
        );
      }
      
      // Si el fallback funcionó, retornar éxito pero indicar que solo se cambió el estado
      return NextResponse.json({
        success: true,
        message: 'Residente marcado como inactivo (no se pudo eliminar físicamente)',
        data: updateResult,
        warning: 'El registro no fue eliminado físicamente debido a restricciones de la base de datos'
      });
    }
    
    // Si el DELETE funcionó
    if (!deleteResult) {
      console.log('⚠️ [DELETE] DELETE no retornó data, pero no hubo error');
      // Verificar si realmente se eliminó
      const { data: checkData, error: checkError } = await supabaseAdmin
        .from('residentes')
        .select('id')
        .eq('id', residenteId)
        .single();
      
      if (!checkError && checkData) {
        // El registro aún existe, intentar cambiar estado
        console.log('⚠️ [DELETE] El registro aún existe, cambiando estado a inactivo...');
        const { data: updateResult, error: updateError } = await supabaseAdmin
          .from('residentes')
          .update({ estado: 'inactivo' })
          .eq('id', residenteId)
          .select()
          .single();
        
        if (updateError) {
          return NextResponse.json(
            { 
              success: false, 
              message: 'No se pudo eliminar ni actualizar el residente',
              error: updateError.message
            },
            { status: 500 }
          );
        }
        
        return NextResponse.json({
          success: true,
          message: 'Residente marcado como inactivo (no se pudo eliminar físicamente)',
          data: updateResult,
          warning: 'El registro no fue eliminado físicamente'
        });
      }
      
      // El registro fue eliminado exitosamente
      return NextResponse.json({
        success: true,
        message: 'Residente eliminado exitosamente de la base de datos',
        data: { id: residenteId, deleted: true }
      });
    }
    
    // Usar los datos del DELETE exitoso
    let data: any = deleteResult;
    
    console.log('✅ [DELETE] Residente eliminado exitosamente:', data);
    
    // Verificar que el registro fue eliminado
    console.log('🔍 [DELETE] Verificando eliminación en BD...');
    const { data: verifyData, error: verifyError } = await supabaseAdmin
      .from('residentes')
      .select('id')
      .eq('id', residenteId)
      .single();
    
    if (verifyError && verifyError.code === 'PGRST116') {
      // PGRST116 = no rows returned, significa que fue eliminado exitosamente
      console.log('✅ [DELETE] Verificación: El registro fue eliminado exitosamente');
      return NextResponse.json({ 
        success: true, 
        message: 'Residente eliminado exitosamente de la base de datos',
        data: { id: residenteId, deleted: true }
      });
    } else if (verifyData) {
      // El registro aún existe
      console.error('❌ [DELETE] ERROR: El registro aún existe después del DELETE!');
      return NextResponse.json(
        { 
          success: false, 
          message: 'El registro no fue eliminado de la base de datos',
          error: 'El DELETE no tuvo efecto. Verifique permisos RLS.'
        },
        { status: 500 }
      );
    } else {
      // Otro error en la verificación
      console.error('⚠️ [DELETE] Error verificando eliminación:', verifyError);
      // Aún así retornar éxito si el DELETE no dio error
      return NextResponse.json({ 
        success: true, 
        message: 'Residente eliminado (verificación incompleta)',
        data: data || { id: residenteId, deleted: true }
      });
    }
  } catch (error: any) {
    console.error('❌ [DELETE] Error en DELETE /api/residentes/[id]:', error);
    console.error('   Tipo:', typeof error);
    console.error('   Mensaje:', error?.message);
    console.error('   Stack:', error?.stack);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error al eliminar', 
        error: error?.message || 'Error desconocido',
        stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
      },
      { status: 500 }
    );
  }
}

