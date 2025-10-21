/**
 * API Route: Sincronización de Visitas desde entradasalida
 * Sincroniza RUTs de la tabla entradasalida hacia la tabla visitas
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function POST(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin();

    // PASO 1: Obtener RUTs únicos de entradasalida que no existen en visitas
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
      .select('documento_visitante');

    if (errorVisitas) {
      console.error('Error obteniendo RUTs existentes:', errorVisitas);
      throw errorVisitas;
    }

    // PASO 3: Filtrar RUTs únicos que no existen en visitas
    const rutsExistentesSet = new Set(rutsExistentes?.map(v => v.documento_visitante) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    if (rutsUnicos.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay nuevos RUTs para sincronizar en visitas',
        data: {
          visitas_creadas: 0,
          ruts_procesados: rutsUnicos.length,
          ruts_totales_entradasalida: rutsEntradasalida?.length || 0
        }
      });
    }

    // PASO 4: Crear visitas para los RUTs únicos
    const visitasParaCrear = rutsUnicos.map(rut => {
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rut);
      return {
        residente_id: 1, // ID temporal, se puede ajustar después
        nombre_visitante: 'Visitante',
        documento_visitante: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
        estado: 'programada',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: visitasCreadas, error: errorCreacion } = await supabase
      .from('visitas')
      .insert(visitasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('Error creando visitas:', errorCreacion);
      throw errorCreacion;
    }

    // PASO 5: Obtener estadísticas de entradas para cada visita creada
    const estadisticasVisitas = await Promise.all(
      visitasCreadas.map(async (visita) => {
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

    return NextResponse.json({
      success: true,
      message: `Se sincronizaron ${visitasCreadas.length} visitas desde entradasalida`,
      data: {
        visitas_creadas: visitasCreadas.length,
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
    const supabase = supabaseAdmin();

    // Obtener estadísticas de sincronización
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: visitasSincronizadas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, nombre_visitante, created_at')
      .eq('nombre_visitante', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    const { data: visitasPendientes, error: errorPendientes } = await supabase
      .from('visitas')
      .select('id, documento_visitante, created_at')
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

    return NextResponse.json({
      success: true,
      data: {
        estadisticas: {
          ruts_totales_entradasalida: rutsUnicosEntradasalida.length,
          visitas_sincronizadas: visitasSincronizadas?.length || 0,
          ruts_pendientes_sincronizacion: rutsPendientesSincronizacion.length,
          visitas_pendientes_edicion: visitasPendientes?.length || 0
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
