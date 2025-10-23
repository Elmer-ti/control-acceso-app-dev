/**
 * Script para diagnosticar específicamente el acceso del miércoles en el último bloque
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

async function diagnosticarMiercolesEspecifico() {
  console.log('🔍 DIAGNOSTICANDO ACCESO DEL MIÉRCOLES EN ÚLTIMO BLOQUE\n');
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

    // 2. Buscar TODOS los accesos del miércoles en el bloque 20:00-23:59
    console.log('\n2️⃣ Buscando accesos del miércoles en bloque 20:00-23:59...');
    
    // Buscar en entradasalida
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', miercoles.toISOString().split('T')[0] + 'T20:00:00')
      .lte('fecha', miercoles.toISOString().split('T')[0] + 'T23:59:59')
      .order('fecha', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo accesos de entradasalida:', errorEntradasalida);
    } else {
      console.log(`📊 Accesos de entradasalida el miércoles 20:00-23:59: ${accesosEntradaSalida?.length || 0}`);
      if (accesosEntradaSalida && accesosEntradaSalida.length > 0) {
        console.log('📋 Detalles:');
        accesosEntradaSalida.forEach((acceso, index) => {
          const fecha = new Date(acceso.fecha);
          console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')}, Hora: ${fecha.getHours()}:${fecha.getMinutes().toString().padStart(2, '0')}, I/O: ${acceso.i_o}`);
        });
      }
    }

    // Buscar en visitas
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado')
      .eq('fecha_visita', miercoles.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_visita', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
    } else {
      console.log(`📊 Visitas el miércoles: ${visitas?.length || 0}`);
      if (visitas && visitas.length > 0) {
        console.log('📋 Detalles:');
        visitas.forEach((visita, index) => {
          const hora = visita.hora_entrada ? parseInt(visita.hora_entrada.split(':')[0]) : 0;
          if (hora >= 20 && hora <= 23) {
            console.log(`   ${index + 1}. RUT: ${visita.documento_visitante}, Nombre: ${visita.nombre_visitante}, Fecha: ${visita.fecha_visita}, Hora: ${visita.hora_entrada}, Estado: ${visita.estado}`);
          }
        });
      }
    }

    // Buscar en entregas
    const { data: entregasServicios, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, created_at, estado')
      .eq('fecha_entrada', miercoles.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_entrada', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
    } else {
      console.log(`📊 Entregas el miércoles: ${entregasServicios?.length || 0}`);
      if (entregasServicios && entregasServicios.length > 0) {
        console.log('📋 Detalles:');
        entregasServicios.forEach((entrega, index) => {
          const hora = entrega.hora_entrada ? parseInt(entrega.hora_entrada.split(':')[0]) : 0;
          if (hora >= 20 && hora <= 23) {
            console.log(`   ${index + 1}. RUT: ${entrega.documento}, Nombre: ${entrega.nombre_completo}, Fecha: ${entrega.fecha_entrada}, Hora: ${entrega.hora_entrada}, Estado: ${entrega.estado}`);
          }
        });
      }
    }

    // 3. Simular la lógica exacta del heatmap para el miércoles
    console.log('\n3️⃣ Simulando lógica exacta del heatmap para el miércoles...');
    
    const accesosCombinados = [
      // Accesos de entradasalida
      ...(accesosEntradaSalida || []).map(acceso => ({
        id: acceso.id,
        rut: acceso.rut,
        fecha: acceso.fecha,
        hora: new Date(acceso.fecha).getHours(),
        tipo: 'entradasalida',
        nombre: 'Acceso automático'
      })),
      // Visitas
      ...(visitas || []).map(visita => {
        const hora = visita.hora_entrada ? parseInt(visita.hora_entrada.split(':')[0]) : 0;
        return {
          id: visita.id,
          rut: visita.documento_visitante,
          fecha: `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`,
          hora: hora,
          tipo: 'visita',
          nombre: visita.nombre_visitante
        };
      }),
      // Entregas
      ...(entregasServicios || []).map(entrega => {
        const hora = entrega.hora_entrada ? parseInt(entrega.hora_entrada.split(':')[0]) : 0;
        return {
          id: entrega.id,
          rut: entrega.documento,
          fecha: `${entrega.fecha_entrada}T${entrega.hora_entrada || '00:00:00'}`,
          hora: hora,
          tipo: 'entrega_servicio',
          nombre: entrega.nombre_completo
        };
      })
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
        const hora = acceso.hora;
        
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
      });
      
      const totalAccesos = accesosEnEsteBloque.length;

      console.log(`   ${bloque}: ${totalAccesos} accesos`);
      if (totalAccesos > 0) {
        console.log(`      Detalles:`);
        accesosEnEsteBloque.forEach((acceso, index) => {
          console.log(`         ${index + 1}. ${acceso.tipo}: RUT ${acceso.rut}, Hora: ${acceso.hora}, Fecha: ${acceso.fecha}`);
        });
      }
    });

    // 5. Verificar si hay datos de fechas incorrectas
    console.log('\n5️⃣ Verificando si hay datos de fechas incorrectas...');
    
    const { data: todosLosAccesos, error: errorTodos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('fecha', { ascending: false })
      .limit(100);

    if (errorTodos) {
      console.error('❌ Error obteniendo todos los accesos:', errorTodos);
    } else {
      console.log('📊 Últimos 100 accesos en entradasalida:');
      const accesosConHoraNoche = todosLosAccesos?.filter(acceso => {
        const fecha = new Date(acceso.fecha);
        const hora = fecha.getHours();
        return hora >= 20 && hora <= 23;
      }) || [];
      
      console.log(`📊 Accesos en horario nocturno (20:00-23:59): ${accesosConHoraNoche.length}`);
      
      if (accesosConHoraNoche.length > 0) {
        console.log('📋 Accesos nocturnos:');
        accesosConHoraNoche.forEach((acceso, index) => {
          const fecha = new Date(acceso.fecha);
          const diaSemanaAcceso = fecha.getDay();
          const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
          console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia}), Hora: ${fecha.getHours()}:${fecha.getMinutes().toString().padStart(2, '0')}, I/O: ${acceso.i_o}`);
        });
      }
    }

    console.log('\n✅ Diagnóstico del miércoles completado');

  } catch (error) {
    console.error('❌ Error en el diagnóstico:', error);
  }
}

// Ejecutar diagnóstico
diagnosticarMiercolesEspecifico();
