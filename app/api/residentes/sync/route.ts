/**
 * API Route: Sincronización de Residentes desde entradasalida
 * Sincroniza RUTs de la tabla entradasalida hacia la tabla residentes
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function POST(_request: NextRequest) {
  try {
    const supabase = supabaseAdmin();

    // PASO 1: Obtener RUTs únicos de entradasalida que no existen en residentes
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('Error obteniendo RUTs de entradasalida:', errorEntradasalida);
      throw errorEntradasalida;
    }

    // PASO 2: Obtener RUTs que ya existen en residentes
    const { data: rutsExistentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento');

    if (errorResidentes) {
      console.error('Error obteniendo RUTs existentes:', errorResidentes);
      throw errorResidentes;
    }

    // PASO 3: Filtrar RUTs únicos que no existen en residentes
    const rutsExistentesSet = new Set(rutsExistentes?.map(r => r.documento) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    if (rutsUnicos.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No hay nuevos RUTs para sincronizar',
        data: {
          residentes_creados: 0,
          ruts_procesados: rutsUnicos.length,
          ruts_totales_entradasalida: rutsEntradasalida?.length || 0
        }
      });
    }

    // PASO 4: Crear residentes para los RUTs únicos
    const residentesParaCrear = rutsUnicos.map(rut => ({
      nombre: 'Residente',
      apellido_paterno: 'Sin',
      apellido_materno: 'Apellido',
      documento: rut,
      tipo_documento: 'RUN',
      estado: 'activo',
      tipo_residente: 'propietario',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    const { data: residentesCreados, error: errorCreacion } = await supabase
      .from('residentes')
      .insert(residentesParaCrear)
      .select();

    if (errorCreacion) {
      console.error('Error creando residentes:', errorCreacion);
      throw errorCreacion;
    }

    // PASO 5: Obtener estadísticas de entradas para cada residente creado
    const estadisticasResidentes = await Promise.all(
      residentesCreados.map(async (residente) => {
        const { data: entradas, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('fecha, i_o')
          .eq('rut', residente.documento)
          .order('fecha', { ascending: false });

        if (errorEntradas) {
          console.error(`Error obteniendo entradas para RUT ${residente.documento}:`, errorEntradas);
          return {
            ...residente,
            total_entradas: 0,
            ultima_entrada: null
          };
        }

        return {
          ...residente,
          total_entradas: entradas?.length || 0,
          ultima_entrada: entradas?.[0]?.fecha || null
        };
      })
    );

    return NextResponse.json({
      success: true,
      message: `Se sincronizaron ${residentesCreados.length} residentes desde entradasalida`,
      data: {
        residentes_creados: residentesCreados.length,
        ruts_procesados: rutsUnicos.length,
        ruts_totales_entradasalida: rutsEntradasalida?.length || 0,
        residentes: estadisticasResidentes
      }
    });

  } catch (error) {
    console.error('Error en sincronización de residentes:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error interno del servidor durante la sincronización',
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

    const { data: residentesSincronizados, error: errorResidentes } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin');

    const { data: residentesPendientes, error: errorPendientes } = await supabase
      .from('residentes')
      .select('id, documento, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .order('created_at', { ascending: false });

    if (errorEntradasalida || errorResidentes || errorPendientes) {
      throw new Error('Error obteniendo estadísticas');
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsSincronizados = residentesSincronizados?.map(r => r.documento) || [];
    const rutsPendientesSincronizacion = rutsUnicosEntradasalida.filter(
      rut => !rutsSincronizados.includes(rut)
    );

    return NextResponse.json({
      success: true,
      data: {
        estadisticas: {
          ruts_totales_entradasalida: rutsUnicosEntradasalida.length,
          residentes_sincronizados: residentesSincronizados?.length || 0,
          ruts_pendientes_sincronizacion: rutsPendientesSincronizacion.length,
          residentes_pendientes_edicion: residentesPendientes?.length || 0
        },
        ruts_pendientes: rutsPendientesSincronizacion,
        residentes_pendientes_edicion: residentesPendientes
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
