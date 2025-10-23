/**
 * Script para corregir la sincronización y actualizar el heatmap
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase (reemplazar con tus valores)
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-service-role-key';

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project') || supabaseKey.includes('your-service-role-key')) {
  console.error('❌ Por favor configura las variables de Supabase en el script');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function corregirSincronizacionHeatmap() {
  console.log('🔧 CORRIGIENDO SINCRONIZACIÓN DEL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo datos de entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('created_at', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const totalEntradasalida = entradasalida?.length || 0;
    const rutsValidos = entradasalida?.filter(e => e.rut && e.rut.trim() !== '') || [];
    const rutsUnicos = [...new Set(rutsValidos.map(e => e.rut))];

    console.log(`✅ Total registros en entradasalida: ${totalEntradasalida}`);
    console.log(`✅ RUTs válidos: ${rutsValidos.length}`);
    console.log(`✅ RUTs únicos: ${rutsUnicos.length}`);

    // 2. Obtener datos de visitas
    console.log('\n2️⃣ Obteniendo datos de visitas...');
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, estado, created_at')
      .in('estado', ['completada', 'activa'])
      .order('created_at', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas);
      return;
    }

    const totalVisitas = visitas?.length || 0;
    console.log(`✅ Total visitas activas/completadas: ${totalVisitas}`);

    // 3. Obtener datos de entregas
    console.log('\n3️⃣ Obteniendo datos de entregas...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, estado, created_at')
      .in('estado', ['completada', 'activa'])
      .order('created_at', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo datos de entregas:', errorEntregas);
      return;
    }

    const totalEntregas = entregas?.length || 0;
    console.log(`✅ Total entregas activas/completadas: ${totalEntregas}`);

    // 4. Combinar todos los datos para el heatmap
    console.log('\n4️⃣ Combinando datos para el heatmap...');
    
    const accesosCombinados = [
      // Accesos de entradasalida
      ...(entradasalida || []).map(acceso => ({
        ...acceso,
        tipo: 'entradasalida',
        fecha_original: acceso.fecha
      })),
      // Visitas
      ...(visitas || []).map(visita => ({
        id: visita.id,
        rut: visita.documento,
        fecha: `${visita.fecha_entrada}T${visita.hora_entrada || '00:00:00'}`,
        i_o: 'ENTRADA',
        created_at: visita.created_at,
        tipo: 'visita',
        nombre: visita.nombre_completo,
        fecha_original: `${visita.fecha_entrada}T${visita.hora_entrada || '00:00:00'}`
      })),
      // Entregas
      ...(entregas || []).map(entrega => ({
        id: entrega.id,
        rut: entrega.documento,
        fecha: `${entrega.fecha_entrada}T${entrega.hora_entrada || '00:00:00'}`,
        i_o: 'ENTRADA',
        created_at: entrega.created_at,
        tipo: 'entrega_servicio',
        nombre: entrega.nombre_completo,
        fecha_original: `${entrega.fecha_entrada}T${entrega.hora_entrada || '00:00:00'}`
      }))
    ];

    console.log(`✅ Total accesos combinados: ${accesosCombinados.length}`);
    console.log(`   - Entradasalida: ${entradasalida?.length || 0}`);
    console.log(`   - Visitas: ${visitas?.length || 0}`);
    console.log(`   - Entregas: ${entregas?.length || 0}`);

    // 5. Procesar datos para el heatmap
    console.log('\n5️⃣ Procesando datos para el heatmap...');
    
    const heatMapData = procesarDatosHeatmap(accesosCombinados);
    const stats = calcularEstadisticasHeatmap(heatMapData);

    console.log(`✅ Heatmap procesado: ${heatMapData.length} celdas`);
    console.log(`✅ Total accesos: ${stats.totalAccesos}`);

    // 6. Mostrar celdas con actividad
    const celdasConActividad = heatMapData.filter(celda => celda.activity > 0);
    console.log(`\n📊 Celdas con actividad: ${celdasConActividad.length}`);
    
    if (celdasConActividad.length > 0) {
      console.log('\n🎯 Actividad detectada:');
      celdasConActividad.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.activity} accesos`);
        if (celda.detalles) {
          console.log(`      - Entradasalida: ${celda.detalles.entradasalida || 0}`);
          console.log(`      - Visitas: ${celda.detalles.visita || 0}`);
          console.log(`      - Entregas: ${celda.detalles.entrega_servicio || 0}`);
        }
      });
    }

    // 7. Verificar sincronización
    console.log('\n6️⃣ Verificando sincronización...');
    
    const rutsEnVisitas = rutsUnicos.filter(rut => 
      visitas?.some(v => v.documento === rut)
    );
    const rutsEnEntregas = rutsUnicos.filter(rut => 
      entregas?.some(e => e.documento === rut)
    );

    console.log(`📊 RUTs de entradasalida en visitas: ${rutsEnVisitas.length}/${rutsUnicos.length} (${Math.round((rutsEnVisitas.length/rutsUnicos.length)*100)}%)`);
    console.log(`📊 RUTs de entradasalida en entregas: ${rutsEnEntregas.length}/${rutsUnicos.length} (${Math.round((rutsEnEntregas.length/rutsUnicos.length)*100)}%)`);

    // 8. Recomendaciones
    console.log('\n7️⃣ Recomendaciones:');
    console.log('-'.repeat(30));
    
    if (rutsEnVisitas.length < rutsUnicos.length) {
      console.log('🔧 Sincronizar visitas faltantes');
    }
    
    if (rutsEnEntregas.length < rutsUnicos.length) {
      console.log('🔧 Sincronizar entregas faltantes');
    }

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error en la corrección:', error);
  }
}

// Función para procesar datos del heatmap
function procesarDatosHeatmap(accesos) {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const bloques = [
    '00:00-03:59', '04:00-07:59', '08:00-11:59',
    '12:00-15:59', '16:00-19:59', '20:00-23:59'
  ];

  // Inicializar matriz
  const datosHeatmap = {};
  dias.forEach(dia => {
    datosHeatmap[dia] = {};
    bloques.forEach(bloque => {
      datosHeatmap[dia][bloque] = 0;
    });
  });

  // Procesar accesos
  accesos.forEach(acceso => {
    try {
      const fecha = new Date(acceso.fecha_original || acceso.fecha);
      const dia = obtenerDiaSemana(fecha);
      const hora = fecha.getHours();
      const bloque = obtenerBloqueHorario(hora);
      
      if (datosHeatmap[dia] && datosHeatmap[dia][bloque] !== undefined) {
        datosHeatmap[dia][bloque]++;
      }
    } catch (error) {
      console.error('Error procesando acceso:', error);
    }
  });

  // Convertir a array
  const heatMapData = [];
  dias.forEach(dia => {
    bloques.forEach(bloque => {
      heatMapData.push({
        day: dia,
        timeBlock: bloque,
        activity: datosHeatmap[dia][bloque],
        period: bloque
      });
    });
  });

  return heatMapData;
}

// Función para obtener día de la semana
function obtenerDiaSemana(fecha) {
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return dias[fecha.getDay()];
}

// Función para obtener bloque horario
function obtenerBloqueHorario(hora) {
  if (hora >= 0 && hora <= 3) return '00:00-03:59';
  if (hora >= 4 && hora <= 7) return '04:00-07:59';
  if (hora >= 8 && hora <= 11) return '08:00-11:59';
  if (hora >= 12 && hora <= 15) return '12:00-15:59';
  if (hora >= 16 && hora <= 19) return '16:00-19:59';
  if (hora >= 20 && hora <= 23) return '20:00-23:59';
  return '00:00-03:59';
}

// Función para calcular estadísticas
function calcularEstadisticasHeatmap(heatMapData) {
  const totalAccesos = heatMapData.reduce((sum, item) => sum + item.activity, 0);
  
  let picoActividad = { dia: '', hora: '', accesos: 0 };
  heatMapData.forEach(item => {
    if (item.activity > picoActividad.accesos) {
      picoActividad = {
        dia: item.day,
        hora: item.period,
        accesos: item.activity
      };
    }
  });

  const promedioDiario = totalAccesos / 7;

  return {
    totalAccesos,
    picoActividad,
    promedioDiario: Math.round(promedioDiario * 100) / 100
  };
}

// Ejecutar corrección
corregirSincronizacionHeatmap();
