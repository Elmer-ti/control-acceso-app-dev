/**
 * Script para diagnosticar los datos reales que están causando el problema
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

async function diagnosticarDatosReales() {
  console.log('🔍 DIAGNOSTICANDO DATOS REALES\n');
  console.log('=' .repeat(50));

  try {
    // 1. Obtener TODOS los accesos de entradasalida
    console.log('1️⃣ Obteniendo TODOS los accesos de entradasalida...');
    const { data: todosLosAccesos, error: errorTodos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('fecha', { ascending: false });

    if (errorTodos) {
      console.error('❌ Error obteniendo accesos:', errorTodos);
      return;
    }

    console.log(`📊 Total de accesos en entradasalida: ${todosLosAccesos?.length || 0}`);

    // 2. Mostrar los últimos 30 accesos con análisis detallado
    console.log('\n2️⃣ Últimos 30 accesos con análisis detallado:');
    if (todosLosAccesos && todosLosAccesos.length > 0) {
      todosLosAccesos.slice(0, 30).forEach((acceso, index) => {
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

    // 3. Buscar específicamente accesos del miércoles
    console.log('3️⃣ Buscando accesos del miércoles...');
    const accesosMiercoles = todosLosAccesos?.filter(acceso => {
      const fecha = new Date(acceso.fecha);
      return fecha.getDay() === 3; // 3 = Miércoles
    }) || [];

    console.log(`📊 Accesos del miércoles: ${accesosMiercoles.length}`);

    if (accesosMiercoles.length > 0) {
      console.log('\n📋 Detalles de accesos del miércoles:');
      accesosMiercoles.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const hora = fecha.getHours();
        const minuto = fecha.getMinutes();
        
        let bloque = '';
        if (hora >= 0 && hora <= 3) bloque = '00:00-03:59';
        else if (hora >= 4 && hora <= 7) bloque = '04:00-07:59';
        else if (hora >= 8 && hora <= 11) bloque = '08:00-11:59';
        else if (hora >= 12 && hora <= 15) bloque = '12:00-15:59';
        else if (hora >= 16 && hora <= 19) bloque = '16:00-19:59';
        else if (hora >= 20 && hora <= 23) bloque = '20:00-23:59';
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}`);
        console.log(`      Fecha: ${fecha.toLocaleString('es-ES')}`);
        console.log(`      Hora: ${hora}:${minuto.toString().padStart(2, '0')}`);
        console.log(`      Bloque: ${bloque}`);
        console.log(`      I/O: ${acceso.i_o}`);
        console.log('');
      });
    }

    // 4. Buscar accesos en el bloque 20:00-23:59 de cualquier día
    console.log('4️⃣ Buscando accesos en el bloque 20:00-23:59...');
    const accesosBloqueNoche = todosLosAccesos?.filter(acceso => {
      const fecha = new Date(acceso.fecha);
      const hora = fecha.getHours();
      return hora >= 20 && hora <= 23;
    }) || [];

    console.log(`📊 Accesos en bloque 20:00-23:59: ${accesosBloqueNoche.length}`);

    if (accesosBloqueNoche.length > 0) {
      console.log('\n📋 Detalles de accesos en bloque 20:00-23:59:');
      accesosBloqueNoche.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        const diaSemanaAcceso = fecha.getDay();
        const nombreDia = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][diaSemanaAcceso];
        const hora = fecha.getHours();
        const minuto = fecha.getMinutes();
        
        console.log(`   ${index + 1}. RUT: ${acceso.rut}`);
        console.log(`      Fecha: ${fecha.toLocaleString('es-ES')} (${nombreDia})`);
        console.log(`      Hora: ${hora}:${minuto.toString().padStart(2, '0')}`);
        console.log(`      I/O: ${acceso.i_o}`);
        console.log('');
      });
    }

    // 5. Verificar si hay datos de fechas incorrectas o duplicados
    console.log('5️⃣ Verificando datos duplicados o incorrectos...');
    const rutsUnicos = [...new Set(todosLosAccesos?.map(a => a.rut) || [])];
    console.log(`📊 RUTs únicos: ${rutsUnicos.length}`);
    console.log(`📊 Total de accesos: ${todosLosAccesos?.length || 0}`);

    // Buscar accesos duplicados
    const accesosDuplicados = todosLosAccesos?.filter((acceso, index, array) => {
      return array.findIndex(a => a.rut === acceso.rut && a.fecha === acceso.fecha) !== index;
    }) || [];

    console.log(`📊 Accesos duplicados: ${accesosDuplicados.length}`);

    if (accesosDuplicados.length > 0) {
      console.log('\n📋 Accesos duplicados encontrados:');
      accesosDuplicados.forEach((acceso, index) => {
        const fecha = new Date(acceso.fecha);
        console.log(`   ${index + 1}. RUT: ${acceso.rut}, Fecha: ${fecha.toLocaleString('es-ES')}`);
      });
    }

    console.log('\n✅ Diagnóstico completado');

  } catch (error) {
    console.error('❌ Error en el diagnóstico:', error);
  }
}

// Ejecutar diagnóstico
diagnosticarDatosReales();
