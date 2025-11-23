/**
 * API Route: Sincronización de Visitas desde entradasalida
 * Sincroniza RUTs de la tabla entradasalida hacia la tabla visitas
 * Maneja tanto creación como actualización de visitas
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';
import { parseEntradasalidaDate, getLocalDateString, getLocalTimeString } from '@/app/utils/date.utils';

export async function POST(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin;

    console.log('🔄 Iniciando sincronización de visitas desde entradasalida...');

    // PASO 1: Obtener RUTs únicos de entradasalida
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('Error obteniendo RUTs de entradasalida:', errorEntradasalida);
      throw errorEntradasalida;
    }

    // PASO 2: Obtener RUTs que ya existen en visitas
    const { data: rutsExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante, fecha_visita, hora_entrada');

    if (errorVisitas) {
      console.error('Error obteniendo RUTs existentes:', errorVisitas);
      throw errorVisitas;
    }

    // PASO 3: Filtrar RUTs únicos que no existen en visitas
    const rutsExistentesSet = new Set(rutsExistentes?.map(v => v.documento_visitante) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    // PASO 4: Identificar visitas que necesitan actualización
    const visitasParaActualizar = rutsExistentes?.filter(visita => {
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === visita.documento_visitante);
      if (!entradaOriginal) return false;
      
      // ← CORREGIDO: Usar utilidades de fechas normalizadas
      const { fecha: fechaNormalizada, hora: horaNormalizada } = parseEntradasalidaDate(entradaOriginal.fecha);
      
      return visita.fecha_visita !== fechaNormalizada || 
             visita.hora_entrada !== horaNormalizada;
    }) || [];

    console.log(`📊 RUTs únicos para crear: ${rutsUnicos.length}`);
    console.log(`📊 Visitas para actualizar: ${visitasParaActualizar.length}`);

    let visitasCreadas = [];
    let visitasActualizadas = [];

    // PASO 5: Crear nuevas visitas
    if (rutsUnicos.length > 0) {
      const visitasParaCrear = rutsUnicos.map(rut => {
        const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rut);
        
        // ← CORREGIDO: Usar utilidades de fechas normalizadas
        const { fecha: fechaVisita, hora: horaEntrada } = entradaOriginal?.fecha 
          ? parseEntradasalidaDate(entradaOriginal.fecha)
          : { fecha: getLocalDateString(new Date()), hora: getLocalTimeString(new Date()) };
        
        return {
          residente_id: 1, // ID temporal, se puede ajustar después
          nombre_visitante: 'Visitante',
          documento_visitante: rut,
          tipo_documento: 'RUN',
          telefono_visitante: '',
          fecha_visita: fechaVisita, // ← Usar fecha normalizada
          hora_entrada: horaEntrada,  // ← Usar hora normalizada
          estado: 'activa',
          observaciones: 'Sincronizado desde entradasalida',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      });

      const { data: visitasCreadasData, error: errorCreacion } = await supabase
        .from('visitas')
        .insert(visitasParaCrear)
        .select();

      if (errorCreacion) {
        console.error('Error creando visitas:', errorCreacion);
        throw errorCreacion;
      }

      visitasCreadas = visitasCreadasData || [];
    }

    // PASO 6: Actualizar visitas existentes
    if (visitasParaActualizar.length > 0) {
      for (const visita of visitasParaActualizar) {
        const entradaOriginal = rutsEntradasalida?.find(e => e.rut === visita.documento_visitante);
        if (!entradaOriginal) continue;

        // ← CORREGIDO: Usar utilidades de fechas normalizadas
        const { fecha: fechaVisita, hora: horaEntrada } = parseEntradasalidaDate(entradaOriginal.fecha);

        const { data: visitaActualizada, error: errorActualizacion } = await supabase
          .from('visitas')
          .update({
            fecha_visita: fechaVisita, // ← Usar fecha normalizada
            hora_entrada: horaEntrada, // ← Usar hora normalizada
            updated_at: new Date().toISOString()
          })
          .eq('documento_visitante', visita.documento_visitante)
          .select()
          .single();

        if (!errorActualizacion && visitaActualizada) {
          visitasActualizadas.push(visitaActualizada);
        } else if (errorActualizacion) {
          console.error(`Error actualizando visita ${visita.documento_visitante}:`, errorActualizacion);
        }
      }
    }

    // PASO 7: Obtener estadísticas finales
    const estadisticasVisitas = await Promise.all(
      [...visitasCreadas, ...visitasActualizadas].map(async (visita) => {
        const { data: entradas, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('fecha, i_o')
          .eq('rut', visita.documento_visitante)
          .order('fecha', { ascending: false });

        if (errorEntradas) {
          console.error(`Error obteniendo entradas para RUT ${visita.documento_visitante}:`, errorEntradas);
          return {
            ...visita,
            total_entradas: 0,
            ultima_entrada: null
          };
        }

        return {
          ...visita,
          total_entradas: entradas?.length || 0,
          ultima_entrada: entradas?.[0]?.fecha || null
        };
      })
    );

    console.log(`✅ Sincronización completada: ${visitasCreadas.length} creadas, ${visitasActualizadas.length} actualizadas`);

    return NextResponse.json({
      success: true,
      message: `Sincronización completada: ${visitasCreadas.length} visitas creadas, ${visitasActualizadas.length} visitas actualizadas`,
      data: {
        visitas_creadas: visitasCreadas.length,
        visitas_actualizadas: visitasActualizadas.length,
        ruts_procesados: rutsUnicos.length,
        ruts_totales_entradasalida: rutsEntradasalida?.length || 0,
        visitas: estadisticasVisitas
      }
    });

  } catch (error) {
    console.error('Error en sincronización de visitas:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error interno del servidor durante la sincronización de visitas',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }, 
      { status: 500 }
    );
  }
}

export async function GET(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin;

    console.log('📊 Obteniendo estadísticas de sincronización de visitas...');

    // Obtener estadísticas de sincronización
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: visitasSincronizadas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, nombre_visitante, created_at, updated_at')
      .eq('nombre_visitante', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    const { data: visitasPendientes, error: errorPendientes } = await supabase
      .from('visitas')
      .select('id, documento_visitante, created_at, updated_at')
      .eq('nombre_visitante', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida')
      .order('created_at', { ascending: false });

    if (errorEntradasalida || errorVisitas || errorPendientes) {
      throw new Error('Error obteniendo estadísticas');
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsSincronizados = visitasSincronizadas?.map(v => v.documento_visitante) || [];
    const rutsPendientesSincronizacion = rutsUnicosEntradasalida.filter(
      rut => !rutsSincronizados.includes(rut)
    );

    const porcentajeSincronizacion = rutsUnicosEntradasalida.length > 0 
      ? Math.round((rutsSincronizados.length / rutsUnicosEntradasalida.length) * 100)
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        estadisticas: {
          ruts_totales_entradasalida: rutsUnicosEntradasalida.length,
          visitas_sincronizadas: visitasSincronizadas?.length || 0,
          ruts_pendientes_sincronizacion: rutsPendientesSincronizacion.length,
          visitas_pendientes_edicion: visitasPendientes?.length || 0,
          porcentaje_sincronizacion: porcentajeSincronizacion
        },
        ruts_pendientes: rutsPendientesSincronizacion,
        visitas_pendientes_edicion: visitasPendientes
      }
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de sincronización de visitas:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error obteniendo estadísticas de sincronización de visitas',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }, 
      { status: 500 }
    );
  }
}
