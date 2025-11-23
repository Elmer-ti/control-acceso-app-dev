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
    visitasHoy: number;
    entregasServicios: number;
  };
}

/**
 * FUNCIÓN PRINCIPAL DE ACTUALIZACIÓN DEL HEATMAP
 * Obtiene datos de las últimas 7 días y los agrupa por día y bloque horario
 */
export const actualizarHeatmapAccesos = async (): Promise<HeatmapResult> => {
  try {
    // 1. Calcular rango de fechas (últimos 7 días)
    const { fechaInicio, fechaFin, lunesEstaSemana } = calcularFechasSemana();
    
    // 2. Consultar accesos desde la base de datos
    const accesosCombinados = await obtenerAccesosCombinados(fechaInicio, fechaFin);
    
    // 3. Inicializar matriz vacía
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
    
    // 🔧 CORRECCIÓN: Deduplicar accesos por persona, día y bloque horario
    // Esto evita contar múltiples entradas de la misma persona en el mismo bloque horario
    const accesosUnicos = new Set<string>();
    const accesosDeduplicados: AccesoHeatmap[] = [];
    
    accesosCombinados.forEach(acceso => {
      try {
        // 🔧 CORRECCIÓN: Procesar fecha de manera consistente
        // Usar la fecha directamente y calcular la hora desde ella
        const fecha = new Date(acceso.fecha);
        
        // Validar que la fecha sea válida
        if (isNaN(fecha.getTime())) {
          console.warn('⚠️ [HEATMAP] Fecha inválida:', acceso.fecha, acceso);
          return;
        }
        
        // 🔧 CORRECCIÓN: Calcular hora desde la fecha procesada, no desde acceso.hora
        // Esto asegura consistencia con la zona horaria
        const hora = fecha.getHours();
        const dia = obtenerDiaSemana(fecha);
        const bloque = obtenerBloqueHorario(hora);
        const fechaStr = fecha.toISOString().split('T')[0]; // YYYY-MM-DD
        
        // 🔧 DEDUPLICACIÓN: Crear clave única por persona, día y bloque horario
        // Esto evita contar múltiples entradas de la misma persona en el mismo bloque
        const claveUnica = `${acceso.rut}_${fechaStr}_${bloque}`;
        
        // Solo agregar si no se ha contado antes en este bloque horario
        if (!accesosUnicos.has(claveUnica)) {
          accesosUnicos.add(claveUnica);
          accesosDeduplicados.push(acceso);
          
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
        }
      } catch (error) {
        console.error('❌ [HEATMAP] Error procesando acceso:', error, acceso);
      }
    });
    
    // Log de deduplicación para debugging
    if (accesosCombinados.length !== accesosDeduplicados.length) {
      console.log(`🔧 [HEATMAP] Deduplicación: ${accesosCombinados.length} accesos → ${accesosDeduplicados.length} únicos (eliminados: ${accesosCombinados.length - accesosDeduplicados.length})`);
    }
    
    // 5. Convertir matriz a formato de array para el componente
    const heatMapData = convertirMatrizAArray(datosHeatmap, lunesEstaSemana, detallesPorCelda);
    
    // 6. Calcular estadísticas
    const stats = calcularEstadisticasHeatmap(heatMapData);
    
    // 7. Preparar metadatos
    // 🔧 CORRECCIÓN: Contar visitas de hoy/ayer para que coincida con la card del dashboard
    const hoy = new Date();
    const fechaHoy = hoy.toISOString().split('T')[0];
    const fechaAyer = new Date(hoy);
    fechaAyer.setDate(fechaAyer.getDate() - 1);
    const fechaAyerStr = fechaAyer.toISOString().split('T')[0];
    
    // Contar visitas de hoy/ayer (misma lógica que la función SQL)
    // 🔧 OPTIMIZACIÓN: Usar la función SQL directamente para que coincida exactamente
    // Esto asegura que el heatmap y la card usen la misma lógica
    let visitasHoyAyer = 0;
    try {
      const { data: totalVisitasHoy, error: errorRPC } = await supabaseAdmin.rpc('get_total_visitas_hoy');
      if (!errorRPC && totalVisitasHoy !== null) {
        visitasHoyAyer = Number(totalVisitasHoy) || 0;
      } else {
        // Fallback: contar manualmente si la función no está disponible
        const fecha48hAtras = new Date(hoy.getTime() - 48 * 60 * 60 * 1000);
        const { count: countVisitas } = await supabaseAdmin
          .from('visitas')
          .select('*', { count: 'exact', head: true })
          .in('fecha_visita', [fechaHoy, fechaAyerStr])
          .gte('created_at', fecha48hAtras.toISOString());
        visitasHoyAyer = countVisitas || 0;
      }
    } catch (error) {
      console.error('❌ [HEATMAP] Error obteniendo total visitas hoy:', error);
      visitasHoyAyer = 0;
    }
    
    const meta = {
      fechaInicio: fechaInicio.toISOString(),
      fechaFin: fechaFin.toISOString(),
      totalAccesos: accesosDeduplicados.length, // 🔧 Usar accesos deduplicados
      accesosEntradaSalida: accesosDeduplicados.filter(a => a.tipo === 'entradasalida').length,
      visitas: accesosDeduplicados.filter(a => a.tipo === 'visita').length,
      visitasHoy: visitasHoyAyer, // 🔧 Total de visitas de hoy/ayer (coincide con card)
      entregasServicios: accesosDeduplicados.filter(a => a.tipo === 'entrega_servicio').length
    };
    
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
    // 🚀 OPTIMIZACIÓN: Obtener visitas primero para verificar duplicados
    const { data: visitasParaVerificacion } = await supabaseAdmin
      .from('visitas')
      .select('documento_visitante, fecha_visita')
      .gte('fecha_visita', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_visita', fechaFin.toISOString().split('T')[0])
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');
    
    // Crear un Set de RUTs y fechas que ya están sincronizados en visitas
    const visitasSincronizadas = new Set<string>();
    visitasParaVerificacion?.forEach(visita => {
      if (visita.documento_visitante && visita.fecha_visita) {
        const clave = `${visita.documento_visitante}_${visita.fecha_visita}`;
        visitasSincronizadas.add(clave);
      }
    });
    
    // Consultar accesos de entradasalida
    // 🔧 CORRECCIÓN: Solo incluir ENTRADAS (i_o = 'I' o 'ENTRADA'), no salidas
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabaseAdmin
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', fechaInicio.toISOString())
      .lte('fecha', fechaFin.toISOString())
      .or('i_o.eq.I,i_o.eq.ENTRADA')
      .order('fecha', { ascending: false });
    
    if (errorEntradasalida) {
      console.error('❌ [HEATMAP] Error obteniendo accesos de entradasalida:', errorEntradasalida);
    } else {
      // Procesar accesos de entradasalida - solo los que NO están sincronizados en visitas
      accesosEntradaSalida?.forEach(acceso => {
        // 🔧 CORRECCIÓN: Verificar que sea una entrada (doble verificación)
        const esEntrada = acceso.i_o === 'I' || acceso.i_o === 'ENTRADA';
        
        if (esEntrada && acceso.rut && acceso.rut.trim() !== '') {
          const fecha = new Date(acceso.fecha);
          const fechaStr = fecha.toISOString().split('T')[0]; // YYYY-MM-DD
          const clave = `${acceso.rut}_${fechaStr}`;
          
          // Solo agregar si NO está sincronizado en visitas
          if (!visitasSincronizadas.has(clave)) {
            accesosCombinados.push({
              id: acceso.id,
              fecha: acceso.fecha,
              hora: fecha.getHours(),
              tipo: 'entradasalida',
              nombre: 'Acceso automático',
              rut: acceso.rut
            });
          }
        }
      });
    }
    
    // Consultar visitas (solo las que ya han ocurrido)
    // 🚀 OPTIMIZACIÓN: Incluir todas las visitas (ya incluyen las sincronizadas desde entradasalida)
    const { data: visitas, error: errorVisitas } = await supabaseAdmin
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado, observaciones')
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
        // 🔧 CORRECCIÓN: Construir fecha de manera consistente
        // Asegurar formato ISO completo con zona horaria
        const horaEntrada = visita.hora_entrada || '00:00:00';
        // Si hora_entrada no tiene segundos, agregarlos
        const horaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
          ? `${horaEntrada}:00` 
          : horaEntrada;
        const fechaCompleta = `${visita.fecha_visita}T${horaCompleta}`;
        const fecha = new Date(fechaCompleta);
        
        // Validar fecha
        if (isNaN(fecha.getTime())) {
          console.warn('⚠️ [HEATMAP] Fecha inválida en visita:', visita);
          return;
        }
        
        // Solo incluir visitas que ya han ocurrido (no futuras)
        if (fecha <= ahora) {
          accesosCombinados.push({
            id: visita.id,
            fecha: fechaCompleta,
            hora: fecha.getHours(), // Se recalculará desde fecha en el procesamiento
            tipo: 'visita',
            nombre: visita.nombre_visitante,
            rut: visita.documento_visitante
          });
        }
      });
    }
    
    // Consultar entregas y servicios
    const { data: entregasServicios, error: errorEntregas } = await supabaseAdmin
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
        // 🔧 CORRECCIÓN: Construir fecha de manera consistente
        // Asegurar formato ISO completo con zona horaria
        const horaEntrada = entrega.hora_entrada || '00:00:00';
        // Si hora_entrada no tiene segundos, agregarlos
        const horaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
          ? `${horaEntrada}:00` 
          : horaEntrada;
        const fechaCompleta = `${entrega.fecha_entrada}T${horaCompleta}`;
        const fecha = new Date(fechaCompleta);
        
        // Validar fecha
        if (isNaN(fecha.getTime())) {
          console.warn('⚠️ [HEATMAP] Fecha inválida en entrega:', entrega);
          return;
        }
        
        // Solo incluir entregas que ya han ocurrido (no futuras)
        if (fecha <= ahora) {
          accesosCombinados.push({
            id: entrega.id,
            fecha: fechaCompleta,
            hora: fecha.getHours(), // Se recalculará desde fecha en el procesamiento
            tipo: 'entrega_servicio',
            nombre: entrega.nombre_completo,
            rut: entrega.documento
          });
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
