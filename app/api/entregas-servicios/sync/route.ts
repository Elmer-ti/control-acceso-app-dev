/**
 * API Route: Sincronización de Entregas-Servicios desde entradasalida
 * Sincroniza RUTs de la tabla entradasalida hacia la tabla entregas_servicios
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function POST(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin();

    // PASO 1: Obtener RUTs únicos de entradasalida que no existen en entregas_servicios
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('Error obteniendo RUTs de entradasalida:', errorEntradasalida);
      throw errorEntradasalida;
    }

    // PASO 2: Obtener RUTs que ya existen en entregas_servicios
    const { data: rutsExistentes, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento');

    if (errorEntregas) {
      console.error('Error obteniendo RUTs existentes:', errorEntregas);
      throw errorEntregas;
    }

    // PASO 3: Filtrar RUTs únicos que no existen en entregas_servicios
    const rutsExistentesSet = new Set(rutsExistentes?.map(e => e.documento) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    if (rutsUnicos.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay nuevos RUTs para sincronizar en entregas-servicios',
        data: {
          entregas_creadas: 0,
          ruts_procesados: rutsUnicos.length,
          ruts_totales_entradasalida: rutsEntradasalida?.length || 0
        }
      });
    }

    // PASO 4: Crear entregas para los RUTs únicos
    const entregasParaCrear = rutsUnicos.map(rut => {
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rut);
      return {
        nombre_completo: 'Visitante',
        documento: rut,
        tipo_documento: 'RUN',
        telefono: '',
        email: '',
        empresa: 'Sin especificar',
        motivo_visita: 'Sincronizado desde entradasalida',
        ubicacion_destino: 'Sin especificar',
        fecha_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
        estado: 'activa',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: entregasCreadas, error: errorCreacion } = await supabase
      .from('entregas_servicios')
      .insert(entregasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('Error creando entregas:', errorCreacion);
      throw errorCreacion;
    }

    // PASO 5: Obtener estadísticas de entradas para cada entrega creada
    const estadisticasEntregas = await Promise.all(
      entregasCreadas.map(async (entrega) => {
        const { data: entradas, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('fecha, i_o')
          .eq('rut', entrega.documento)
          .order('fecha', { ascending: false });

        if (errorEntradas) {
          console.error(`Error obteniendo entradas para RUT ${entrega.documento}:`, errorEntradas);
          return {
            ...entrega,
            total_entradas: 0,
            ultima_entrada: null
          };
        }

        return {
          ...entrega,
          total_entradas: entradas?.length || 0,
          ultima_entrada: entradas?.[0]?.fecha || null
        };
      })
    );

    return NextResponse.json({
      success: true,
      message: `Se sincronizaron ${entregasCreadas.length} entregas desde entradasalida`,
      data: {
        entregas_creadas: entregasCreadas.length,
        ruts_procesados: rutsUnicos.length,
        ruts_totales_entradasalida: rutsEntradasalida?.length || 0,
        entregas: estadisticasEntregas
      }
    });

  } catch (error) {
    console.error('Error en sincronización de entregas:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error interno del servidor durante la sincronización de entregas',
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

    const { data: entregasSincronizadas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, documento, nombre_completo, created_at')
      .eq('nombre_completo', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    const { data: entregasPendientes, error: errorPendientes } = await supabase
      .from('entregas_servicios')
      .select('id, documento, created_at')
      .eq('nombre_completo', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida')
      .order('created_at', { ascending: false });

    if (errorEntradasalida || errorEntregas || errorPendientes) {
      throw new Error('Error obteniendo estadísticas');
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsSincronizados = entregasSincronizadas?.map(e => e.documento) || [];
    const rutsPendientesSincronizacion = rutsUnicosEntradasalida.filter(
      rut => !rutsSincronizados.includes(rut)
    );

    return NextResponse.json({
      success: true,
      data: {
        estadisticas: {
          ruts_totales_entradasalida: rutsUnicosEntradasalida.length,
          entregas_sincronizadas: entregasSincronizadas?.length || 0,
          ruts_pendientes_sincronizacion: rutsPendientesSincronizacion.length,
          entregas_pendientes_edicion: entregasPendientes?.length || 0
        },
        ruts_pendientes: rutsPendientesSincronizacion,
        entregas_pendientes_edicion: entregasPendientes
      }
    });

  } catch (error) {
    console.error('Error obteniendo estadísticas de sincronización de entregas:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error obteniendo estadísticas de sincronización de entregas',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }, 
      { status: 500 }
    );
  }
}
