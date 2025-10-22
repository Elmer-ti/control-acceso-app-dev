/**
 * Script para simular la lógica del heatmap y identificar el problema del miércoles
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

async function simularLogicaHeatmap() {
  console.log('🧪 SIMULANDO LÓGICA DEL HEATMAP\n');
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

    // 2. Obtener TODOS los accesos de entradasalida (sin filtro de fecha para debug)
    console.log('\n2️⃣ Obteniendo TODOS los accesos de entradasalida...');
    const { data: todosLosAccesos, error: errorTodos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('fecha', { ascending: false })
      .limit(50);

    if (errorTodos) {
      console.error('❌ Error obteniendo todos los accesos:', errorTodos);
      return;
    }

    console.log(`📊 Total de accesos en entradasalida: ${todosLosAccesos?.length || 0}`);

    // 3. Mostrar los últimos 20 accesos con análisis detallado
    console.log('\n3️⃣ Últimos 20 accesos con análisis detallado:');
    if (todosLosAccesos && todosLosAccesos.length > 0) {
      todosLosAccesos.slice(0, 20).forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const diaSemanaAcceso = fecha.getDay();
        const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
        const hora = fecha.getHours();
        const minuto = fecha.getMinutes();
        
        // Determinar bloque de horario
        let bloque = '';
        if (hora >= 0 && hora <= 3) bloque = '00:00-03:59';
        else if (hora >= 4 && hora <= 7) bloque = '04:00-07:59';
        else if (hora >= 8 && hora <= 11) bloque = '08:00-11:59';
        else if (hora >= 12 && hora <= 15) bloque = '12:00-15:59';
        else if (hora >= 16 && hora <= 19) bloque = '16:00-19:59';
        else if (hora >= 20 && hora <= 23) bloque = '20:00-23:59';
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}`);
        console.log(`      Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia})`);
        console.log(`      Hora: ${hora}:${minuto.toString().padStart(2, '0')}`);
        console.log(`      Bloque: ${bloque}`);
        console.log(`      I/O: ${acceso.i_o}`);
        console.log('');
      });
    }

    // 4. Filtrar accesos de la semana actual
    console.log('4️⃣ Filtrando accesos de la semana actual...');
    
    const accesosSemanaActual = todosLosAccesos?.filter(acceso => {
      const fecha = new Date(acceso.fecha);
      return fecha >= lunesEstaSemana && fecha <= domingoEstaSemana;
    }) || [];

    console.log(`📊 Accesos de la semana actual: ${accesosSemanaActual.length}`);

    if (accesosSemanaActual.length > 0) {
      console.log('\n📋 Accesos de la semana actual:');
      accesosSemanaActual.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const diaSemanaAcceso = fecha.getDay();
        const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
        const hora = fecha.getHours();
        const minuto = fecha.getMinutes();
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia}), Hora: ${hora}:${minuto.toString().padStart(2, '0')}, I/O: ${acceso.i_o}`);
      });
    }

    // 5. Simular el heatmap
    console.log('\n5️⃣ Simulando heatmap...');
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const bloques = [
      '00:00-03:59', '04:00-07:59', '08:00-11:59',
      '12:00-15:59', '16:00-19:59', '20:00-23:59'
    ];

    const heatMapData = {};

    // Inicializar matriz
    dias.forEach(dia => {
      heatMapData[dia] = {};
      bloques.forEach(bloque => {
        heatMapData[dia][bloque] = 0;
      });
    });

    // Procesar accesos
    accesosSemanaActual.forEach(acceso => {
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
        
        if (heatMapData[dia] && heatMapData[dia][bloque] !== undefined) {
          heatMapData[dia][bloque]++;
        }
        
        // Debug: mostrar accesos del miércoles en el bloque 20:00-23:59
        if (dia === 'Mié' && bloque === '20:00-23:59') {
          console.log('🔍 [DEBUG] Acceso del miércoles 20:00-23:59 encontrado:');
          console.log(`   - RUT: ${acceso.rut}`);
          console.log(`   - Fecha: ${fecha.toLocaleString('es-ES')}`);
          console.log(`   - Hora: ${hora}`);
          console.log(`   - I/O: ${acceso.i_o}`);
        }
        
      } catch (error) {
        console.error('❌ Error procesando acceso:', error, acceso);
      }
    });

    // 6. Mostrar resultados del heatmap
    console.log('\n6️⃣ Resultados del heatmap:');
    dias.forEach(dia => {
      console.log(`\n${dia}:`);
      bloques.forEach(bloque => {
        const actividad = heatMapData[dia][bloque];
        if (actividad > 0) {
          console.log(`   ${bloque}: ${actividad} accesos`);
        }
      });
    });

    // 7. Calcular total
    const totalAccesos = Object.values(heatMapData).reduce((sum, dia) => {
      return sum + Object.values(dia).reduce((sumDia, bloque) => sumDia + bloque, 0);
    }, 0);

    console.log(`\n📊 Total de accesos en el heatmap: ${totalAccesos}`);

    console.log('\n✅ Simulación de lógica del heatmap completada');

  } catch (error) {
    console.error('❌ Error en la simulación:', error);
  }
}

// Ejecutar simulación
simularLogicaHeatmap();
