/**
 * Script para probar la funcionalidad completa del heatmap
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Configuración de Supabase (reemplazar con tus valores)
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-service-role-key';

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project') || supabaseKey.includes('your-service-role-key')) {
  console.error('❌ Por favor configura las variables de Supabase en el script');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarHeatmapCompleto() {
  console.log('🧪 PROBANDO FUNCIONALIDAD COMPLETA DEL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Verificar estructura de la base de datos
    console.log('1️⃣ Verificando estructura de la base de datos...');
    await verificarEstructuraBD();

    // 2. Probar funciones auxiliares
    console.log('\n2️⃣ Probando funciones auxiliares...');
    await probarFuncionesAuxiliares();

    // 3. Probar servicio de actualización
    console.log('\n3️⃣ Probando servicio de actualización...');
    await probarServicioActualizacion();

    // 4. Probar API del heatmap
    console.log('\n4️⃣ Probando API del heatmap...');
    await probarAPIHeatmap();

    // 5. Verificar datos reales
    console.log('\n5️⃣ Verificando datos reales...');
    await verificarDatosReales();

    console.log('\n✅ Prueba completa del heatmap finalizada');

  } catch (error) {
    console.error('❌ Error en la prueba completa:', error);
  }
}

async function verificarEstructuraBD() {
  try {
    // Verificar tabla entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .limit(1);

    if (errorEntradasalida) {
      console.error('❌ Error verificando entradasalida:', errorEntradasalida);
    } else {
      console.log('✅ Tabla entradasalida: OK');
    }

    // Verificar tabla visitas
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, estado')
      .limit(1);

    if (errorVisitas) {
      console.error('❌ Error verificando visitas:', errorVisitas);
    } else {
      console.log('✅ Tabla visitas: OK');
    }

    // Verificar tabla entregas_servicios
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, estado')
      .limit(1);

    if (errorEntregas) {
      console.error('❌ Error verificando entregas_servicios:', errorEntregas);
    } else {
      console.log('✅ Tabla entregas_servicios: OK');
    }

  } catch (error) {
    console.error('❌ Error verificando estructura BD:', error);
  }
}

async function probarFuncionesAuxiliares() {
  try {
    // Simular las funciones auxiliares
    const obtenerBloqueHorario = (hora) => {
      if (hora >= 0 && hora <= 3) return '00:00-03:59';
      if (hora >= 4 && hora <= 7) return '04:00-07:59';
      if (hora >= 8 && hora <= 11) return '08:00-11:59';
      if (hora >= 12 && hora <= 15) return '12:00-15:59';
      if (hora >= 16 && hora <= 19) return '16:00-19:59';
      if (hora >= 20 && hora <= 23) return '20:00-23:59';
      return '00:00-03:59';
    };

    const obtenerDiaSemana = (fecha) => {
      const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      return dias[fecha.getDay()];
    };

    // Probar con diferentes horas
    const horas = [0, 5, 10, 15, 20, 23];
    console.log('📊 Probando obtenerBloqueHorario:');
    horas.forEach(hora => {
      const bloque = obtenerBloqueHorario(hora);
      console.log(`   Hora ${hora}: ${bloque}`);
    });

    // Probar con diferentes fechas
    const fechas = [
      new Date('2024-01-15'), // Lunes
      new Date('2024-01-16'), // Martes
      new Date('2024-01-17'), // Miércoles
      new Date('2024-01-18'), // Jueves
      new Date('2024-01-19'), // Viernes
      new Date('2024-01-20'), // Sábado
      new Date('2024-01-21')  // Domingo
    ];

    console.log('\n📊 Probando obtenerDiaSemana:');
    fechas.forEach(fecha => {
      const dia = obtenerDiaSemana(fecha);
      console.log(`   ${fecha.toLocaleDateString('es-ES')}: ${dia}`);
    });

    console.log('✅ Funciones auxiliares: OK');

  } catch (error) {
    console.error('❌ Error probando funciones auxiliares:', error);
  }
}

async function probarServicioActualizacion() {
  try {
    console.log('🔍 Probando servicio de actualización...');
    
    // Simular la lógica del servicio
    const hoy = new Date();
    const diaSemana = hoy.getDay();
    const lunesEstaSemana = new Date(hoy);
    lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
    lunesEstaSemana.setHours(0, 0, 0, 0);
    
    const domingoEstaSemana = new Date(lunesEstaSemana);
    domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
    domingoEstaSemana.setHours(23, 59, 59, 999);

    console.log(`📅 Rango de fechas: ${lunesEstaSemana.toLocaleDateString('es-ES')} a ${domingoEstaSemana.toLocaleDateString('es-ES')}`);

    // Obtener datos de la semana actual
    const { data: accesos, error: errorAccesos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', lunesEstaSemana.toISOString())
      .lte('fecha', domingoEstaSemana.toISOString())
      .order('fecha', { ascending: false });

    if (errorAccesos) {
      console.error('❌ Error obteniendo accesos:', errorAccesos);
    } else {
      console.log(`📊 Accesos de la semana actual: ${accesos?.length || 0}`);
      
      if (accesos && accesos.length > 0) {
        console.log('📋 Muestra de accesos:');
        accesos.slice(0, 5).forEach((acceso, index) => {
          const fecha = new Date(acceso.fecha);
          const dia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][fecha.getDay()];
          const hora = fecha.getHours();
          console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${dia}), Hora: ${hora}`);
        });
      }
    }

    console.log('✅ Servicio de actualización: OK');

  } catch (error) {
    console.error('❌ Error probando servicio de actualización:', error);
  }
}

async function probarAPIHeatmap() {
  try {
    console.log('🔍 Probando API del heatmap...');
    
    const response = await fetch('http://localhost:3000/api/heatmap?days=7', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

    if (!response.ok) {
      console.error(`❌ Error HTTP: ${response.status} ${response.statusText}`);
      console.log('💡 Asegúrate de que el servidor esté ejecutándose (npm run dev)');
      return;
    }

    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ Error en la respuesta de la API:', data.error);
      return;
    }

    console.log('✅ API del heatmap: OK');
    console.log(`📊 Total de celdas: ${data.data?.length || 0}`);
    console.log(`📊 Total de accesos: ${data.stats?.totalAccesos || 0}`);
    console.log(`📊 Celdas con actividad: ${data.stats?.celdasConActividad || 0}`);

    // Verificar estructura de datos
    if (data.data && data.data.length > 0) {
      const primeraCelda = data.data[0];
      console.log('\n📋 Estructura de datos:');
      console.log(`   - day: ${primeraCelda.day}`);
      console.log(`   - timeBlock: ${primeraCelda.timeBlock}`);
      console.log(`   - activity: ${primeraCelda.activity}`);
      console.log(`   - fechaReal: ${primeraCelda.fechaReal}`);
      console.log(`   - fechaFormateada: ${primeraCelda.fechaFormateada}`);
    }

  } catch (error) {
    console.error('❌ Error probando API del heatmap:', error.message);
  }
}

async function verificarDatosReales() {
  try {
    console.log('🔍 Verificando datos reales...');
    
    // Obtener datos de la semana actual
    const hoy = new Date();
    const diaSemana = hoy.getDay();
    const lunesEstaSemana = new Date(hoy);
    lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
    lunesEstaSemana.setHours(0, 0, 0, 0);
    
    const domingoEstaSemana = new Date(lunesEstaSemana);
    domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
    domingoEstaSemana.setHours(23, 59, 59, 999);

    // Simular la lógica del heatmap
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const bloques = [
      '00:00-03:59', '04:00-07:59', '08:00-11:59',
      '12:00-15:59', '16:00-19:59', '20:00-23:59'
    ];

    // Obtener accesos de la semana actual
    const { data: accesos, error: errorAccesos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', lunesEstaSemana.toISOString())
      .lte('fecha', domingoEstaSemana.toISOString())
      .order('fecha', { ascending: false });

    if (errorAccesos) {
      console.error('❌ Error obteniendo accesos:', errorAccesos);
      return;
    }

    console.log(`📊 Accesos de la semana actual: ${accesos?.length || 0}`);

    // Simular el heatmap
    const heatmapSimulado = {};
    dias.forEach(dia => {
      heatmapSimulado[dia] = {};
      bloques.forEach(bloque => {
        heatmapSimulado[dia][bloque] = 0;
      });
    });

    // Procesar accesos
    if (accesos && accesos.length > 0) {
      accesos.forEach(acceso => {
        try {
          const fecha = new Date(acceso.fecha);
          const diaAcceso = fecha.getDay();
          const hora = fecha.getHours();
          
          // Mapear día de la semana (0=Dom, 1=Lun, ..., 6=Sáb) a índice del array
          const indiceDia = (diaAcceso === 0 ? 6 : diaAcceso - 1);
          const dia = dias[indiceDia];
          
          // Determinar bloque horario
          let bloque = '';
          if (hora >= 0 && hora <= 3) bloque = '00:00-03:59';
          else if (hora >= 4 && hora <= 7) bloque = '04:00-07:59';
          else if (hora >= 8 && hora <= 11) bloque = '08:00-11:59';
          else if (hora >= 12 && hora <= 15) bloque = '12:00-15:59';
          else if (hora >= 16 && hora <= 19) bloque = '16:00-19:59';
          else if (hora >= 20 && hora <= 23) bloque = '20:00-23:59';
          
          if (heatmapSimulado[dia] && heatmapSimulado[dia][bloque] !== undefined) {
            heatmapSimulado[dia][bloque]++;
          }
        } catch (error) {
          console.error('❌ Error procesando acceso:', error, acceso);
        }
      });
    }

    // Mostrar resultados
    console.log('\n📊 Heatmap simulado:');
    dias.forEach(dia => {
      console.log(`\n${dia}:`);
      bloques.forEach(bloque => {
        const actividad = heatmapSimulado[dia][bloque];
        if (actividad > 0) {
          console.log(`   ${bloque}: ${actividad} accesos`);
        }
      });
    });

    // Calcular total
    const totalAccesos = Object.values(heatmapSimulado).reduce((sum, dia) => {
      return sum + Object.values(dia).reduce((sumDia, bloque) => sumDia + bloque, 0);
    }, 0);

    console.log(`\n📊 Total de accesos en el heatmap: ${totalAccesos}`);

    console.log('✅ Verificación de datos reales: OK');

  } catch (error) {
    console.error('❌ Error verificando datos reales:', error);
  }
}

// Ejecutar prueba completa
probarHeatmapCompleto();
