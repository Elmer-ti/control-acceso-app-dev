/**
 * Script para probar el heatmap con debugging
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

async function probarHeatmapDebug() {
  console.log('🔍 PROBANDO HEATMAP CON DEBUGGING\n');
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

    // 2. Obtener TODOS los accesos (sin filtro de fecha para debug)
    console.log('\n2️⃣ Obteniendo TODOS los accesos para debugging...');
    
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('fecha', { ascending: false })
      .limit(100);

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo accesos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Total de accesos de entradasalida: ${accesosEntradaSalida?.length || 0}`);

    // 3. Mostrar los últimos 20 accesos con sus fechas
    console.log('\n3️⃣ Últimos 20 accesos de entradasalida:');
    if (accesosEntradaSalida && accesosEntradaSalida.length > 0) {
      accesosEntradaSalida.slice(0, 20).forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const diaSemanaAcceso = fecha.getDay();
        const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
        const hora = fecha.getHours();
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia}), Hora: ${hora}, I/O: ${acceso.i_o}`);
      });
    }

    // 4. Filtrar accesos de la semana actual
    console.log('\n4️⃣ Filtrando accesos de la semana actual...');
    
    const accesosSemanaActual = accesosEntradaSalida?.filter(acceso => {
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
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia}), Hora: ${hora}, I/O: ${acceso.i_o}`);
      });
    }

    // 5. Simular la lógica del heatmap
    console.log('\n5️⃣ Simulando lógica del heatmap...');
    
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const bloques = [
      '00:00-03:59', '04:00-07:59', '08:00-11:59',
      '12:00-15:59', '16:00-19:59', '20:00-23:59'
    ];

    dias.forEach((dia, index) => {
      const fechaReal = new Date(lunesEstaSemana);
      fechaReal.setDate(lunesEstaSemana.getDate() + index);
      
      console.log(`\n📅 ${dia} (${fechaReal.toLocaleDateString('es-ES')}):`);
      
      bloques.forEach(bloque => {
        // Contar accesos para esta celda
        const accesosEnEstaCelda = accesosSemanaActual.filter(acceso => {
          try {
            const fecha = new Date(acceso.fecha);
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
        
        if (accesosEnEstaCelda.length > 0) {
          console.log(`   ${bloque}: ${accesosEnEstaCelda.length} accesos`);
          accesosEnEstaCelda.forEach((acceso, index) => {
            const fecha = new Date(acceso.fecha);
            console.log(`      ${index + 1}. RUT: ${acceso.rut}, ${fecha.toLocaleString('es-ES')}`);
          });
        }
      });
    });

    console.log('\n✅ Prueba de debugging completada');

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  }
}

// Ejecutar prueba
probarHeatmapDebug();
