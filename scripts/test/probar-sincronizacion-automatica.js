/**
 * Script para probar el sistema de sincronización automática
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarSincronizacionAutomatica() {
  try {
    console.log('🔍 Probando sistema de sincronización automática...\n');

    // 1. Verificar estado del servicio
    console.log('📊 1. Verificando estado del servicio:');
    const response = await fetch('http://localhost:3000/api/sync-automatico', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.log('   ⚠️ No se puede conectar al servicio (servidor no está corriendo)');
      console.log('   💡 Para probar, ejecuta: npm run dev');
      return;
    }

    const serviceData = await response.json();
    console.log('   ✅ Servicio respondiendo:', serviceData.data.stats);

    // 2. Crear un registro de prueba en entradasalida
    console.log('\n📊 2. Creando registro de prueba en entradasalida:');
    const testRut = 'TEST' + Date.now().toString().slice(-8); // RUT de prueba único
    const testFecha = new Date().toISOString();
    
    const { data: testInsert, error: testError } = await supabase
      .from('entradasalida')
      .insert({
        rut: testRut,
        fecha: testFecha,
        i_o: 'ENTRADA'
      })
      .select();

    if (testError) {
      console.error('   ❌ Error creando registro de prueba:', testError);
      return;
    }

    console.log('   ✅ Registro de prueba creado:', testInsert[0].id, 'RUT:', testRut);

    // 3. Esperar a que la sincronización automática procese el registro
    console.log('\n📊 3. Esperando sincronización automática (30 segundos)...');
    await new Promise(resolve => setTimeout(resolve, 35000)); // Esperar 35 segundos

    // 4. Verificar si se creó la visita automáticamente
    console.log('\n📊 4. Verificando si se creó la visita automáticamente:');
    const { data: visitasTest, error: errorVisitasTest } = await supabase
      .from('visitas')
      .select('*')
      .eq('documento_visitante', testRut);

    if (errorVisitasTest) {
      console.error('   ❌ Error verificando visita de prueba:', errorVisitasTest);
    } else if (visitasTest && visitasTest.length > 0) {
      console.log('   ✅ ¡Sincronización automática funcionando!');
      console.log('   📝 Visita creada automáticamente:', visitasTest[0].id);
      console.log('   📝 Detalles:', {
        documento: visitasTest[0].documento_visitante,
        fecha: visitasTest[0].fecha_visita,
        hora: visitasTest[0].hora_entrada,
        estado: visitasTest[0].estado
      });
    } else {
      console.log('   ❌ Sincronización automática NO funcionando');
      console.log('   💡 Verifica que el servicio esté ejecutándose');
    }

    // 5. Limpiar registros de prueba
    console.log('\n📊 5. Limpiando registros de prueba...');
    await supabase.from('entradasalida').delete().eq('id', testInsert[0].id);
    if (visitasTest && visitasTest.length > 0) {
      await supabase.from('visitas').delete().eq('id', visitasTest[0].id);
    }
    console.log('   🧹 Registros de prueba eliminados');

    // 6. Verificar estado final del servicio
    console.log('\n📊 6. Estado final del servicio:');
    const finalResponse = await fetch('http://localhost:3000/api/sync-automatico', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (finalResponse.ok) {
      const finalData = await finalResponse.json();
      console.log('   📊 Estadísticas finales:', finalData.data.stats);
    }

  } catch (error) {
    console.error('❌ Error en prueba:', error);
  }
}

// Ejecutar prueba
probarSincronizacionAutomatica();

