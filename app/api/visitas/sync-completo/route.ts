/**
 * API Route: Sincronización Completa de Visitas desde entradasalida
 * Sincroniza TODO el contenido de entradasalida hacia visitas
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { parseEntradasalidaDate } from '@/app/utils/date.utils';

export async function POST(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin();

    console.log('🔄 Iniciando sincronización completa de entradasalida a visitas...');

    // PASO 1: Obtener todos los datos de entradasalida
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .order('fecha', { ascending: true });

    if (errorEntradasalida) {
      console.error('Error obteniendo datos de entradasalida:', errorEntradasalida);
      throw errorEntradasalida;
    }

    console.log(`📊 Total registros en entradasalida: ${entradasalidaData?.length || 0}`);

    if (!entradasalidaData || entradasalidaData.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay datos en entradasalida para sincronizar',
        data: {
          registros_entradasalida: 0,
          visitas_creadas: 0,
          visitas_actualizadas: 0
        }
      });
    }

    // PASO 2: Verificar visitas ya sincronizadas
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, observaciones')
      .ilike('observaciones', '%entradasalida%');

    if (errorVisitas) {
      console.error('Error verificando visitas existentes:', errorVisitas);
      throw errorVisitas;
    }

    const idsSincronizados = visitasExistentes?.map(v => {
      const match = v.observaciones?.match(/ID: (\d+)/);
      return match ? parseInt(match[1]) : null;
    }).filter(id => id !== null) || [];

    console.log(`📊 Visitas ya sincronizadas: ${idsSincronizados.length}`);

    // PASO 3: Filtrar registros no sincronizados
    const registrosParaSincronizar = entradasalidaData.filter(registro => 
      !idsSincronizados.includes(registro.id)
    );

    console.log(`📊 Registros para sincronizar: ${registrosParaSincronizar.length}`);

    if (registrosParaSincronizar.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Todos los registros ya están sincronizados',
        data: {
          registros_entradasalida: entradasalidaData.length,
          visitas_creadas: 0,
          visitas_actualizadas: 0,
          porcentaje_sincronizacion: 100
        }
      });
    }

    // PASO 4: Crear visitas para registros no sincronizados
    const visitasParaCrear = registrosParaSincronizar.map(registro => {
      // ← CORREGIDO: Usar utilidades de fechas normalizadas
      const { fecha: fechaVisita, hora: horaEntrada } = parseEntradasalidaDate(registro.fecha);

      // Determinar estado basado en i_o
      let estado = 'activa';
      if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
        estado = 'activa';
      } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
        estado = 'completada';
      }

      return {
        residente_id: 1, // Por defecto
        nombre_visitante: `Visitante ${registro.rut}`,
        apellido_paterno: '',
        apellido_materno: '',
        documento_visitante: registro.rut || '',
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fechaVisita, // ← Usar fecha normalizada
        hora_entrada: horaEntrada,  // ← Usar hora normalizada
        hora_salida: estado === 'completada' ? horaEntrada : null,
        estado: estado,
        observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
        vehiculo_placa: '',
        vehiculo_modelo: '',
        vehiculo_color: '',
        departamento_visita: '',
        ingreso_vehiculo: false,
        created_at: registro.created_at || new Date().toISOString(),
        updated_at: registro.updated_at || new Date().toISOString()
      };
    });

    // PASO 5: Insertar visitas en lotes
    const loteSize = 10;
    const lotes = [];
    for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
      lotes.push(visitasParaCrear.slice(i, i + loteSize));
    }

    console.log(`📊 Procesando en ${lotes.length} lotes de máximo ${loteSize} registros cada uno...`);

    let totalCreadas = 0;
    let totalErrores = 0;
    const errores = [];

    for (let i = 0; i < lotes.length; i++) {
      const lote = lotes[i];
      console.log(`   Procesando lote ${i + 1}/${lotes.length} (${lote.length} registros)...`);

      try {
        const { data: visitasCreadas, error: errorCreacion } = await supabase
          .from('visitas')
          .insert(lote)
          .select();

        if (errorCreacion) {
          console.error(`Error en lote ${i + 1}:`, errorCreacion);
          errores.push(`Lote ${i + 1}: ${errorCreacion.message}`);
          totalErrores += lote.length;
        } else {
          console.log(`✅ Lote ${i + 1} procesado: ${visitasCreadas?.length || 0} visitas creadas`);
          totalCreadas += visitasCreadas?.length || 0;
        }
      } catch (error) {
        console.error(`Error procesando lote ${i + 1}:`, error);
        errores.push(`Lote ${i + 1}: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        totalErrores += lote.length;
      }
    }

    // PASO 6: Obtener estadísticas finales
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    if (errorTotal) {
      console.error('Error obteniendo total de visitas:', errorTotal);
    }

    const porcentajeSincronizacion = entradasalidaData.length > 0 
      ? Math.round(((totalCreadas + idsSincronizados.length) / entradasalidaData.length) * 100)
      : 0;

    console.log(`✅ Sincronización completada: ${totalCreadas} visitas creadas, ${totalErrores} errores`);

    return NextResponse.json({
      success: true,
      message: `Sincronización completada: ${totalCreadas} visitas creadas`,
      data: {
        registros_entradasalida: entradasalidaData.length,
        registros_ya_sincronizados: idsSincronizados.length,
        registros_procesados: registrosParaSincronizar.length,
        visitas_creadas: totalCreadas,
        errores: totalErrores,
        porcentaje_sincronizacion: porcentajeSincronizacion,
        total_visitas: totalVisitas?.length || 0,
        errores_detallados: errores
      }
    });

  } catch (error) {
    console.error('Error en sincronización completa:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error interno del servidor durante la sincronización completa',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }, 
      { status: 500 }
    );
  }
}

export async function GET(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin();

    console.log('📊 Obteniendo estadísticas de sincronización completa...');

    // Obtener estadísticas de entradasalida
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id', { count: 'exact' });

    // Obtener visitas sincronizadas
    const { data: visitasSincronizadas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, observaciones, created_at')
      .ilike('observaciones', '%entradasalida%')
      .order('created_at', { ascending: false });

    // Obtener total de visitas
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    if (errorEntradasalida || errorVisitas || errorTotal) {
      throw new Error('Error obteniendo estadísticas');
    }

    const registrosEntradasalida = entradasalidaData?.length || 0;
    const visitasSincronizadasCount = visitasSincronizadas?.length || 0;
    const totalVisitasCount = totalVisitas?.length || 0;

    const porcentajeSincronizacion = registrosEntradasalida > 0 
      ? Math.round((visitasSincronizadasCount / registrosEntradasalida) * 100)
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        estadisticas: {
          registros_entradasalida: registrosEntradasalida,
          visitas_sincronizadas: visitasSincronizadasCount,
          total_visitas: totalVisitasCount,
          porcentaje_sincronizacion: porcentajeSincronizacion
        },
        visitas_recientes: visitasSincronizadas?.slice(0, 5) || []
      }
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de sincronización:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error obteniendo estadísticas de sincronización',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }, 
      { status: 500 }
    );
  }
}
