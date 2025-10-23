/**
 * Script simple para probar el heatmap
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

async function probarHeatmapSimple() {
  console.log('🔍 PROBANDO HEATMAP SIMPLE\n');
  console.log('=' .repeat(50));

  try {
    // 1. Calcular fechas de la semana actual
    const hoy = new Date();
    const diaSemana = hoy.getDay();
    const lunesEstaSemana = new Date(hoy);
    lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
    lunesEstaSemana.setHours(0, 0, 0, 0);
    
    const domingoEstaSemana = new Date(lunesEstaSemana);
    domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
    domingoEstaSemana.setHours(23, 59, 59, 999);

    console.log('📅 Fechas de la semana actual:');
    console.log(`   Hoy: ${hoy.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
    console.log(`   Lunes: ${lunesEstaSemana.toLocaleDateString('es-ES')}`);
    console.log(`   Domingo: ${domingoEstaSemana.toLocaleDateString('es-ES')}`);

    // 2. Obtener accesos de entradasalida de la semana actual
    console.log('\n2️⃣ Obteniendo accesos de entradasalida...');
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', lunesEstaSemana.toISOString())
      .lte('fecha', domingoEstaSemana.toISOString())
      .order('fecha', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo accesos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`✅ Accesos de entradasalida: ${accesosEntradaSalida?.length || 0}`);

    // 3. Obtener visitas de la semana actual
    console.log('\n3️⃣ Obteniendo visitas...');
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado')
      .gte('fecha_visita', lunesEstaSemana.toISOString().split('T')[0])
      .lte('fecha_visita', domingoEstaSemana.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_visita', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`✅ Visitas: ${visitas?.length || 0}`);

    // 4. Obtener entregas de la semana actual
    console.log('\n4️⃣ Obteniendo entregas...');
    const { data: entregasServicios, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, created_at, estado')
      .gte('fecha_entrada', lunesEstaSemana.toISOString().split('T')[0])
      .lte('fecha_entrada', domingoEstaSemana.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_entrada', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    console.log(`✅ Entregas: ${entregasServicios?.length || 0}`);

    // 5. Combinar todos los accesos
    console.log('\n5️⃣ Combinando accesos...');
    const accesosCombinados = [
      // Accesos de entradasalida
      ...(accesosEntradaSalida || []).map(acceso => ({
        ...acceso,
        tipo: 'entradasalida',
        fecha_original: acceso.fecha,
        nombre: 'Acceso automático'
      })),
      // Visitas
      ...(visitas || []).map(visita => ({
        id: visita.id,
        rut: visita.documento_visitante,
        fecha: `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`,
        i_o: 'ENTRADA',
        created_at: visita.created_at,
        tipo: 'visita',
        nombre: visita.nombre_visitante,
        fecha_original: `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`
      })),
      // Entregas
      ...(entregasServicios || []).map(entrega => ({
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

    console.log(`✅ Total de accesos combinados: ${accesosCombinados.length}`);

    // 6. Simular el heatmap
    console.log('\n6️⃣ Simulando heatmap...');
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const bloques = [
      '00:00-03:59', '04:00-07:59', '08:00-11:59',
      '12:00-15:59', '16:00-19:59', '20:00-23:59'
    ];

    const heatMapData = [];

    dias.forEach((dia, index) => {
      const fechaReal = new Date(lunesEstaSemana);
      fechaReal.setDate(lunesEstaSemana.getDate() + index);
      
      bloques.forEach(bloque => {
        // Contar accesos para esta celda
        const accesosEnEstaCelda = accesosCombinados.filter(acceso => {
          try {
            const fecha = new Date(acceso.fecha_original || acceso.fecha);
            const diaAcceso = fecha.getDay();
            const hora = fecha.getHours();
            
            // Verificar que sea el día correcto
            const diaCorrecto = (diaSemana === 0 ? 6 : diaSemana - 1) + index === diaAcceso;
            
            // Verificar que esté en el bloque de tiempo correcto
            let bloqueCorrecto = false;
            switch (bloque) {
              case '00:00-03:59':
                bloqueCorrecto = hora >= 0 && hora <= 3;
                break;
              case '04:00-07:59':
                bloqueCorrecto = hora >= 4 && hora <= 7;
                break;
              case '08:00-11:59':
                bloqueCorrecto = hora >= 8 && hora <= 11;
                break;
              case '12:00-15:59':
                bloqueCorrecto = hora >= 12 && hora <= 15;
                break;
              case '16:00-19:59':
                bloqueCorrecto = hora >= 16 && hora <= 19;
                break;
              case '20:00-23:59':
                bloqueCorrecto = hora >= 20 && hora <= 23;
                break;
            }
            
            return diaCorrecto && bloqueCorrecto;
          } catch (error) {
            return false;
          }
        });
        
        // Contar por tipo
        const contadores = {
          entradasalida: accesosEnEstaCelda.filter(a => a.tipo === 'entradasalida').length,
          visita: accesosEnEstaCelda.filter(a => a.tipo === 'visita').length,
          entrega_servicio: accesosEnEstaCelda.filter(a => a.tipo === 'entrega_servicio').length
        };

        const totalAccesos = contadores.entradasalida + contadores.visita + contadores.entrega_servicio;

        heatMapData.push({
          day: dia,
          timeBlock: bloque,
          activity: totalAccesos,
          period: bloque,
          accesos: totalAccesos,
          fechaReal: fechaReal.toISOString().split('T')[0],
          fechaFormateada: fechaReal.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit'
          }),
          detalles: {
            entradasalida: contadores.entradasalida,
            visita: contadores.visita,
            entrega_servicio: contadores.entrega_servicio,
            total: totalAccesos
          }
        });
      });
    });

    // 7. Mostrar resultados
    console.log('\n7️⃣ Resultados del heatmap:');
    const celdasConActividad = heatMapData.filter(celda => celda.activity > 0);
    console.log(`📊 Celdas con actividad: ${celdasConActividad.length}`);
    console.log(`📊 Total de accesos: ${heatMapData.reduce((sum, item) => sum + item.activity, 0)}`);

    if (celdasConActividad.length > 0) {
      console.log('\n🎯 Actividad detectada:');
      celdasConActividad.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.activity} accesos`);
        console.log(`      - Entradasalida: ${celda.detalles.entradasalida}`);
        console.log(`      - Visitas: ${celda.detalles.visita}`);
        console.log(`      - Entregas: ${celda.detalles.entrega_servicio}`);
        console.log(`      - Fecha: ${celda.fechaReal}`);
        console.log('');
      });
    } else {
      console.log('⚠️ No hay actividad en el heatmap para la semana actual');
    }

    console.log('\n✅ Prueba del heatmap completada');

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  }
}

// Ejecutar prueba
probarHeatmapSimple();
