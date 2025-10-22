/**
 * Script para investigar por qué aparece actividad el miércoles en el heatmap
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

async function investigarMiercolesHeatmap() {
  console.log('🔍 INVESTIGANDO ACTIVIDAD DEL MIÉRCOLES EN EL HEATMAP\n');
  console.log('=' .repeat(60));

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

    // Calcular el miércoles específicamente
    const miercoles = new Date(lunesEstaSemana);
    miercoles.setDate(lunesEstaSemana.getDate() + 2); // Miércoles es el día 2

    console.log('📅 Fechas de la semana actual:');
    console.log(`   Hoy: ${hoy.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
    console.log(`   Lunes: ${lunesEstaSemana.toLocaleDateString('es-ES')}`);
    console.log(`   Miércoles: ${miercoles.toLocaleDateString('es-ES')}`);
    console.log(`   Domingo: ${domingoEstaSemana.toLocaleDateString('es-ES')}`);

    // 2. Buscar TODOS los accesos del miércoles
    console.log('\n2️⃣ Buscando TODOS los accesos del miércoles...');
    
    // Buscar en entradasalida
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', miercoles.toISOString().split('T')[0] + 'T00:00:00')
      .lte('fecha', miercoles.toISOString().split('T')[0] + 'T23:59:59')
      .order('fecha', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo accesos de entradasalida:', errorEntradasalida);
    } else {
      console.log(`📊 Accesos de entradasalida el miércoles: ${accesosEntradaSalida?.length || 0}`);
      if (accesosEntradaSalida && accesosEntradaSalida.length > 0) {
        console.log('📋 Detalles:');
        accesosEntradaSalida.forEach((acceso, index) => {
          const fecha = new Date(acceso.fecha);
          console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')}, I/O: ${acceso.i_o}`);
        });
      }
    }

    // Buscar en visitas
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado')
      .eq('fecha_visita', miercoles.toISOString().split('T')[0])
      .order('fecha_visita', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
    } else {
      console.log(`📊 Visitas el miércoles: ${visitas?.length || 0}`);
      if (visitas && visitas.length > 0) {
        console.log('📋 Detalles:');
        visitas.forEach((visita, index) => {
          console.log(`   ${index + 1}. RUT: ${visita.documento_visitante}, Nombre: ${visita.nombre_visitante}, Fecha: ${visita.fecha_visita}, Hora: ${visita.hora_entrada}, Estado: ${visita.estado}`);
        });
      }
    }

    // Buscar en entregas
    const { data: entregasServicios, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, created_at, estado')
      .eq('fecha_entrada', miercoles.toISOString().split('T')[0])
      .order('fecha_entrada', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
    } else {
      console.log(`📊 Entregas el miércoles: ${entregasServicios?.length || 0}`);
      if (entregasServicios && entregasServicios.length > 0) {
        console.log('📋 Detalles:');
        entregasServicios.forEach((entrega, index) => {
          console.log(`   ${index + 1}. RUT: ${entrega.documento}, Nombre: ${entrega.nombre_completo}, Fecha: ${entrega.fecha_entrada}, Hora: ${entrega.hora_entrada}, Estado: ${entrega.estado}`);
        });
      }
    }

    // 3. Simular la lógica del heatmap para el miércoles
    console.log('\n3️⃣ Simulando lógica del heatmap para el miércoles...');
    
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

    console.log(`📊 Total de accesos combinados para el miércoles: ${accesosCombinados.length}`);

    // 4. Verificar cada bloque de horario del miércoles
    console.log('\n4️⃣ Verificando cada bloque de horario del miércoles...');
    
    const bloques = [
      '00:00-03:59', '04:00-07:59', '08:00-11:59',
      '12:00-15:59', '16:00-19:59', '20:00-23:59'
    ];

    bloques.forEach(bloque => {
      const accesosEnEsteBloque = accesosCombinados.filter(acceso => {
        try {
          const fecha = new Date(acceso.fecha_original || acceso.fecha);
          const hora = fecha.getHours();
          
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
          
          return bloqueCorrecto;
        } catch (error) {
          console.error('❌ Error procesando fecha:', error, acceso);
          return false;
        }
      });
      
      // Contar por tipo
      const contadores = {
        entradasalida: accesosEnEsteBloque.filter(a => a.tipo === 'entradasalida').length,
        visita: accesosEnEsteBloque.filter(a => a.tipo === 'visita').length,
        entrega_servicio: accesosEnEsteBloque.filter(a => a.tipo === 'entrega_servicio').length
      };

      const totalAccesos = contadores.entradasalida + contadores.visita + contadores.entrega_servicio;

      console.log(`   ${bloque}: ${totalAccesos} accesos`);
      if (totalAccesos > 0) {
        console.log(`      - Entradasalida: ${contadores.entradasalida}`);
        console.log(`      - Visitas: ${contadores.visita}`);
        console.log(`      - Entregas: ${contadores.entrega_servicio}`);
        
        // Mostrar detalles de cada acceso
        accesosEnEsteBloque.forEach((acceso, index) => {
          const fecha = new Date(acceso.fecha_original || acceso.fecha);
          console.log(`      ${index + 1}. ${acceso.tipo}: RUT ${acceso.rut}, ${fecha.toLocaleString('es-ES')}`);
        });
      }
    });

    // 5. Verificar si hay datos de fechas incorrectas
    console.log('\n5️⃣ Verificando si hay datos de fechas incorrectas...');
    
    const { data: todosLosAccesos, error: errorTodos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('fecha', { ascending: false })
      .limit(50);

    if (errorTodos) {
      console.error('❌ Error obteniendo todos los accesos:', errorTodos);
    } else {
      console.log('📊 Últimos 50 accesos en entradasalida:');
      todosLosAccesos?.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const diaSemanaAcceso = fecha.getDay();
        const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia}), I/O: ${acceso.i_o}`);
      });
    }

    console.log('\n✅ Investigación completada');

  } catch (error) {
    console.error('❌ Error en la investigación:', error);
  }
}

// Ejecutar investigación
investigarMiercolesHeatmap();
