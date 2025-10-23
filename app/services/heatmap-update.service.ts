/**
 * Servicio para actualización del heatmap de accesos
 * Sistema de Control de Acceso V2
 */

import { supabaseAdmin } from '@/app/lib/supabase';
import { 
  obtenerBloqueHorario, 
  obtenerDiaSemana, 
  inicializarMatriz,
  calcularFechasSemana,
  calcularEstadisticasHeatmap
} from '@/app/utils/heatmap.utils';

export interface AccesoHeatmap {
  id: number;
  fecha: string;
  hora: number;
  tipo: 'entradasalida' | 'visita' | 'entrega_servicio';
  nombre: string;
  rut: string;
}

export interface HeatmapResult {
  datosHeatmap: { [key: string]: { [key: string]: number } };
  heatMapData: any[];
  stats: any;
  meta: {
    fechaInicio: string;
    fechaFin: string;
    totalAccesos: number;
    accesosEntradaSalida: number;
    visitas: number;
    entregasServicios: number;
  };
}

/**
 * FUNCIÓN PRINCIPAL DE ACTUALIZACIÓN DEL HEATMAP
 * Obtiene datos de las últimas 7 días y los agrupa por día y bloque horario
 */
export const actualizarHeatmapAccesos = async (): Promise<HeatmapResult> => {
  try {
    console.log('🔄 [HEATMAP] Iniciando actualización del heatmap...');
    
    // 1. Calcular rango de fechas (últimos 7 días)
    console.log('📅 [HEATMAP] Calculando fechas de la semana...');
    const { fechaInicio, fechaFin, lunesEstaSemana } = calcularFechasSemana();
    
    console.log('📅 [HEATMAP] Rango de fechas:', {
      inicio: fechaInicio.toLocaleDateString('es-ES'),
      fin: fechaFin.toLocaleDateString('es-ES')
    });
    
    // 2. Consultar accesos desde la base de datos
    console.log('🔍 [HEATMAP] Consultando accesos de la base de datos...');
    const accesosCombinados = await obtenerAccesosCombinados(fechaInicio, fechaFin);
    
    console.log('📊 [HEATMAP] Accesos obtenidos:', accesosCombinados.length);
    
    // Debug: mostrar todos los accesos obtenidos
    if (accesosCombinados.length > 0) {
      console.log('🔍 [DEBUG] Todos los accesos obtenidos:');
      accesosCombinados.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const dia = obtenerDiaSemana(fecha);
        const hora = acceso.hora;
        const bloque = obtenerBloqueHorario(hora);
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${dia}), Hora: ${hora}, Bloque: ${bloque}, Tipo: ${acceso.tipo}`);
      });
    }
    
    // 3. Inicializar matriz vacía
    console.log('🔧 [HEATMAP] Inicializando matriz de datos...');
    const datosHeatmap = inicializarMatriz();
    
    // 4. Procesar cada acceso con detalles por tipo
    const detallesPorCelda: { [key: string]: { [key: string]: { entradasalida: number; visita: number; entrega_servicio: number; } } } = {};
    
    // Inicializar detalles
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const bloques = ['00:00-03:59', '04:00-07:59', '08:00-11:59', '12:00-15:59', '16:00-19:59', '20:00-23:59'];
    dias.forEach(dia => {
      detallesPorCelda[dia] = {};
      bloques.forEach(bloque => {
        detallesPorCelda[dia][bloque] = { entradasalida: 0, visita: 0, entrega_servicio: 0 };
      });
    });
    
    accesosCombinados.forEach(acceso => {
      try {
        const fecha = new Date(acceso.fecha);
        const dia = obtenerDiaSemana(fecha);
        const hora = acceso.hora;
        const bloque = obtenerBloqueHorario(hora);
        
        // Debug: mostrar accesos del miércoles en el bloque 20:00-23:59
        if (dia === 'Mié' && bloque === '20:00-23:59') {
          console.log('🔍 [DEBUG] Acceso del miércoles 20:00-23:59 encontrado:');
          console.log(`   - RUT: ${acceso.rut}`);
          console.log(`   - Fecha: ${fecha.toLocaleString('es-ES')}`);
          console.log(`   - Hora: ${hora}`);
          console.log(`   - Tipo: ${acceso.tipo}`);
          console.log(`   - Nombre: ${acceso.nombre}`);
        }
        
        // Incrementar contador total
        if (datosHeatmap[dia] && datosHeatmap[dia][bloque] !== undefined) {
          datosHeatmap[dia][bloque]++;
        }
        
        // Incrementar contador por tipo
        if (detallesPorCelda[dia] && detallesPorCelda[dia][bloque]) {
          if (acceso.tipo === 'entradasalida') {
            detallesPorCelda[dia][bloque].entradasalida++;
          } else if (acceso.tipo === 'visita') {
            detallesPorCelda[dia][bloque].visita++;
          } else if (acceso.tipo === 'entrega_servicio') {
            detallesPorCelda[dia][bloque].entrega_servicio++;
          }
        }
      } catch (error) {
        console.error('❌ [HEATMAP] Error procesando acceso:', error, acceso);
      }
    });
    
    // 5. Convertir matriz a formato de array para el componente
    console.log('🔄 [HEATMAP] Convirtiendo matriz a formato de array...');
    const heatMapData = convertirMatrizAArray(datosHeatmap, lunesEstaSemana, detallesPorCelda);
    
    // 6. Calcular estadísticas
    console.log('📊 [HEATMAP] Calculando estadísticas...');
    const stats = calcularEstadisticasHeatmap(heatMapData);
    
    // 7. Preparar metadatos
    const meta = {
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      totalAccesos: accesosCombinados.length,
      accesosEntradaSalida: accesosCombinados.filter(a => a.tipo === 'entradasalida').length,
      visitas: accesosCombinados.filter(a => a.tipo === 'visita').length,
      entregasServicios: accesosCombinados.filter(a => a.tipo === 'entrega_servicio').length
    };
    
    console.log('✅ [HEATMAP] Actualización completada:', {
      totalAccesos: meta.totalAccesos,
      celdasConActividad: stats.celdasConActividad,
      maxActivity: stats.maxActivity
    });
    
    console.log('✅ [HEATMAP] Actualización completada exitosamente');
    return {
      datosHeatmap,
      heatMapData,
      stats,
      meta
    };
    
  } catch (error) {
    console.error('❌ [HEATMAP] Error detallado en actualización:', {
      message: error instanceof Error ? error.message : 'Error desconocido',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    throw error;
  }
};

/**
 * Obtener todos los accesos combinados de las últimas 7 días
 */
async function obtenerAccesosCombinados(fechaInicio: Date, fechaFin: Date): Promise<AccesoHeatmap[]> {
  const accesosCombinados: AccesoHeatmap[] = [];
  
  try {
    // Consultar accesos de entradasalida
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabaseAdmin()
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', fechaInicio.toISOString())
      .lte('fecha', fechaFin.toISOString())
      .order('fecha', { ascending: false });
    
    if (errorEntradasalida) {
      console.error('❌ [HEATMAP] Error obteniendo accesos de entradasalida:', errorEntradasalida);
    } else {
      // Procesar accesos de entradasalida
      accesosEntradaSalida?.forEach(acceso => {
        const fecha = new Date(acceso.fecha);
        accesosCombinados.push({
          id: acceso.id,
          fecha: acceso.fecha,
          hora: fecha.getHours(),
          tipo: 'entradasalida',
          nombre: 'Acceso automático',
          rut: acceso.rut
        });
      });
    }
    
    // Consultar visitas (solo las que ya han ocurrido)
    const { data: visitas, error: errorVisitas } = await supabaseAdmin()
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado')
      .gte('fecha_visita', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_visita', fechaFin.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_visita', { ascending: false });
    
    if (errorVisitas) {
      console.error('❌ [HEATMAP] Error obteniendo visitas:', errorVisitas);
    } else {
      // Procesar visitas (solo las que ya han ocurrido)
      const ahora = new Date();
      visitas?.forEach(visita => {
        const fechaCompleta = `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`;
        const fecha = new Date(fechaCompleta);
        
        // Solo incluir visitas que ya han ocurrido (no futuras)
        if (fecha <= ahora) {
          accesosCombinados.push({
            id: visita.id,
            fecha: fechaCompleta,
            hora: fecha.getHours(),
            tipo: 'visita',
            nombre: visita.nombre_visitante,
            rut: visita.documento_visitante
          });
        } else {
          console.log(`⏭️ [HEATMAP] Excluyendo visita futura: ${visita.nombre_visitante} - ${fecha.toLocaleString('es-ES')}`);
        }
      });
    }
    
    // Consultar entregas y servicios
    const { data: entregasServicios, error: errorEntregas } = await supabaseAdmin()
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, created_at, estado')
      .gte('fecha_entrada', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_entrada', fechaFin.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_entrada', { ascending: false });
    
    if (errorEntregas) {
      console.error('❌ [HEATMAP] Error obteniendo entregas:', errorEntregas);
    } else {
      // Procesar entregas (solo las que ya han ocurrido)
      const ahora = new Date();
      entregasServicios?.forEach(entrega => {
        const fechaCompleta = `${entrega.fecha_entrada}T${entrega.hora_entrada || '00:00:00'}`;
        const fecha = new Date(fechaCompleta);
        
        // Solo incluir entregas que ya han ocurrido (no futuras)
        if (fecha <= ahora) {
          accesosCombinados.push({
            id: entrega.id,
            fecha: fechaCompleta,
            hora: fecha.getHours(),
            tipo: 'entrega_servicio',
            nombre: entrega.nombre_completo,
            rut: entrega.documento
          });
        } else {
          console.log(`⏭️ [HEATMAP] Excluyendo entrega futura: ${entrega.nombre_completo} - ${fecha.toLocaleString('es-ES')}`);
        }
      });
    }
    
  } catch (error) {
    console.error('❌ [HEATMAP] Error obteniendo accesos combinados:', error);
  }
  
  return accesosCombinados;
}

/**
 * Convertir matriz a formato de array para el componente
 */
function convertirMatrizAArray(
  datosHeatmap: { [key: string]: { [key: string]: number } }, 
  lunesEstaSemana: Date,
  detallesPorCelda?: { [key: string]: { [key: string]: { entradasalida: number; visita: number; entrega_servicio: number; } } }
) {
  const heatMapData: any[] = [];
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const bloques = [
    '00:00-03:59', '04:00-07:59', '08:00-11:59',
    '12:00-15:59', '16:00-19:59', '20:00-23:59'
  ];
  
  dias.forEach((dia, index) => {
    // Calcular la fecha real para este día de la semana
    const fechaReal = new Date(lunesEstaSemana);
    fechaReal.setDate(lunesEstaSemana.getDate() + index);
    
    bloques.forEach(bloque => {
      const totalAccesos = datosHeatmap[dia][bloque];
      const detalles = detallesPorCelda?.[dia]?.[bloque] || { entradasalida: 0, visita: 0, entrega_servicio: 0 };
      
      heatMapData.push({
        day: dia,
        timeBlock: bloque,
        activity: totalAccesos,
        period: bloque,
        accesos: totalAccesos,
        fechaReal: fechaReal.toISOString().split('T')[0], // YYYY-MM-DD
        fechaFormateada: fechaReal.toLocaleDateString('es-ES', {
          day: '2-digit',
          month: '2-digit'
        }), // DD/MM
        detalles: {
          entradasalida: detalles.entradasalida,
          visita: detalles.visita,
          entrega_servicio: detalles.entrega_servicio,
          total: totalAccesos
        }
      });
    });
  });
  
  return heatMapData;
}
