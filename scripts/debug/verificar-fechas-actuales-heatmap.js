/**
 * Script para verificar que el heatmap muestre las fechas actuales correctamente
 * Sistema de Control de Acceso V2
 */

const fetch = require('node-fetch');

async function verificarFechasActualesHeatmap() {
  console.log('📅 VERIFICANDO FECHAS ACTUALES EN EL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Calcular fechas de la semana actual
    const hoy = new Date();
    const diaSemana = hoy.getDay(); // 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
    
    // Calcular el lunes de esta semana
    const lunesEstaSemana = new Date(hoy);
    lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
    lunesEstaSemana.setHours(0, 0, 0, 0);
    
    // Calcular el domingo de esta semana
    const domingoEstaSemana = new Date(lunesEstaSemana);
    domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
    domingoEstaSemana.setHours(23, 59, 59, 999);

    console.log('📅 Fechas de la semana actual:');
    console.log(`   Hoy: ${hoy.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
    console.log(`   Lunes: ${lunesEstaSemana.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
    console.log(`   Domingo: ${domingoEstaSemana.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);

    // 2. Llamar a la API del heatmap
    console.log('\n2️⃣ Llamando a la API del heatmap...');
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

    console.log('✅ API del heatmap respondió correctamente');

    // 3. Verificar las fechas en los metadatos
    console.log('\n3️⃣ Verificando fechas en los metadatos...');
    const meta = data.meta || {};
    
    if (meta.startDate && meta.endDate) {
      const fechaInicioAPI = new Date(meta.startDate);
      const fechaFinAPI = new Date(meta.endDate);
      
      console.log(`📅 Fechas de la API:`);
      console.log(`   Inicio: ${fechaInicioAPI.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
      console.log(`   Fin: ${fechaFinAPI.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
      
      // Verificar si las fechas coinciden
      const inicioCoincide = fechaInicioAPI.getTime() === lunesEstaSemana.getTime();
      const finCoincide = fechaFinAPI.getTime() === domingoEstaSemana.getTime();
      
      if (inicioCoincide && finCoincide) {
        console.log('✅ Las fechas de la API coinciden con la semana actual');
      } else {
        console.log('❌ Las fechas de la API NO coinciden con la semana actual');
        console.log(`   Inicio esperado: ${lunesEstaSemana.toISOString()}`);
        console.log(`   Inicio recibido: ${fechaInicioAPI.toISOString()}`);
        console.log(`   Fin esperado: ${domingoEstaSemana.toISOString()}`);
        console.log(`   Fin recibido: ${fechaFinAPI.toISOString()}`);
      }
    }

    // 4. Verificar los datos del heatmap
    console.log('\n4️⃣ Verificando datos del heatmap...');
    const heatMapData = data.data || [];
    const stats = data.stats || {};

    console.log(`📊 Total de celdas: ${heatMapData.length}`);
    console.log(`📊 Total de accesos: ${stats.totalAccesos || 0}`);
    console.log(`📊 Accesos entradasalida: ${meta.accesosEntradaSalida || 0}`);
    console.log(`📊 Visitas: ${meta.visitas || 0}`);
    console.log(`📊 Entregas: ${meta.entregasServicios || 0}`);

    // 5. Verificar celdas con actividad
    const celdasConActividad = heatMapData.filter(celda => celda.activity > 0);
    console.log(`📊 Celdas con actividad: ${celdasConActividad.length}`);

    if (celdasConActividad.length > 0) {
      console.log('\n🎯 Actividad detectada en el heatmap:');
      celdasConActividad.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.activity} accesos`);
        if (celda.fechaReal) {
          const fecha = new Date(celda.fechaReal);
          console.log(`      Fecha: ${fecha.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`);
        }
      });
    } else {
      console.log('⚠️ No hay actividad en el heatmap para la semana actual');
      console.log('💡 Esto puede ser normal si no hay datos para esta semana');
    }

    // 6. Verificar distribución por días
    console.log('\n6️⃣ Verificando distribución por días...');
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    
    dias.forEach((dia, index) => {
      const fecha = new Date(lunesEstaSemana);
      fecha.setDate(lunesEstaSemana.getDate() + index);
      
      const accesosDelDia = heatMapData
        .filter(celda => celda.day === dia)
        .reduce((sum, celda) => sum + celda.activity, 0);
      
      console.log(`   ${dia} (${fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}): ${accesosDelDia} accesos`);
    });

    // 7. Verificar si hay datos de fechas pasadas
    console.log('\n7️⃣ Verificando si hay datos de fechas pasadas...');
    const hoyStr = hoy.toISOString().split('T')[0];
    const lunesStr = lunesEstaSemana.toISOString().split('T')[0];
    const domingoStr = domingoEstaSemana.toISOString().split('T')[0];
    
    console.log(`📅 Rango de fechas esperado: ${lunesStr} a ${domingoStr}`);
    console.log(`📅 Hoy: ${hoyStr}`);
    
    // Verificar si hay datos fuera del rango
    const datosFueraRango = heatMapData.filter(celda => {
      if (celda.fechaReal) {
        const fechaCelda = celda.fechaReal;
        return fechaCelda < lunesStr || fechaCelda > domingoStr;
      }
      return false;
    });
    
    if (datosFueraRango.length > 0) {
      console.log(`⚠️ Se encontraron ${datosFueraRango.length} celdas con fechas fuera del rango de la semana actual`);
    } else {
      console.log('✅ Todas las celdas están dentro del rango de la semana actual');
    }

    console.log('\n✅ Verificación de fechas completada');

  } catch (error) {
    console.error('❌ Error verificando fechas:', error.message);
    console.log('💡 Posibles soluciones:');
    console.log('   1. Asegúrate de que el servidor esté ejecutándose (npm run dev)');
    console.log('   2. Verifica que la API /api/heatmap esté funcionando');
    console.log('   3. Revisa la configuración de Supabase');
  }
}

// Ejecutar verificación
verificarFechasActualesHeatmap();
