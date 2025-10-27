/**
 * Script para probar el trigger de sincronización
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarTriggerFinal() {
  console.log('🧪 Probando trigger de sincronización final...\n');

  try {
    // 1. Verificar estado inicial
    console.log('1️⃣ Verificando estado inicial...');
    
    const { count: countInicialEntradasalida } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true });
    
    const { count: countInicialVisitas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true });
    
    console.log(`📊 Estado inicial:`);
    console.log(`   - entradasalida: ${countInicialEntradasalida} registros`);
    console.log(`   - visitas: ${countInicialVisitas} registros`);

    // 2. Crear registros de prueba
    console.log('\n2️⃣ Creando registros de prueba...');
    
    const testRut1 = `TEST1-${Date.now().toString().slice(-6)}`;
    const testRut2 = `TEST2-${Date.now().toString().slice(-6)}`;
    
    const testData1 = {
      rut: testRut1,
      fecha: new Date().toISOString(),
      i_o: 'ENTRADA'
    };

    const testData2 = {
      rut: testRut2,
      fecha: new Date().toISOString(),
      i_o: 'ENTRADA'
    };

    console.log('📝 Insertando registro 1:', testData1);
    console.log('📝 Insertando registro 2:', testData2);

    const { data: insertData1, error: insertError1 } = await supabase
      .from('entradasalida')
      .insert([testData1])
      .select();

    if (insertError1) {
      console.error('❌ Error insertando registro 1:', insertError1);
      return;
    }

    console.log('✅ Registro 1 insertado:', insertData1);

    // Esperar un momento
    await new Promise(resolve => setTimeout(resolve, 2000));

    const { data: insertData2, error: insertError2 } = await supabase
      .from('entradasalida')
      .insert([testData2])
      .select();

    if (insertError2) {
      console.error('❌ Error insertando registro 2:', insertError2);
      return;
    }

    console.log('✅ Registro 2 insertado:', insertData2);

    // 3. Esperar que el trigger procese
    console.log('\n3️⃣ Esperando que el trigger procese...');
    console.log('⏳ Esperando 5 segundos...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 4. Verificar si se crearon las visitas automáticamente
    console.log('\n4️⃣ Verificando visitas creadas automáticamente...');
    
    const { data: visitasCreadas1, error: errorVisitas1 } = await supabase
      .from('visitas')
      .select('*')
      .eq('documento_visitante', testRut1);

    const { data: visitasCreadas2, error: errorVisitas2 } = await supabase
      .from('visitas')
      .select('*')
      .eq('documento_visitante', testRut2);

    if (errorVisitas1 || errorVisitas2) {
      console.error('❌ Error verificando visitas:', errorVisitas1 || errorVisitas2);
    } else {
      if (visitasCreadas1 && visitasCreadas1.length > 0) {
        console.log('✅ ¡VISITA 1 CREADA AUTOMÁTICAMENTE!');
        console.log('📊 Datos de la visita 1:', visitasCreadas1[0]);
      } else {
        console.log('❌ NO SE CREÓ VISITA 1 AUTOMÁTICAMENTE');
      }

      if (visitasCreadas2 && visitasCreadas2.length > 0) {
        console.log('✅ ¡VISITA 2 CREADA AUTOMÁTICAMENTE!');
        console.log('📊 Datos de la visita 2:', visitasCreadas2[0]);
      } else {
        console.log('❌ NO SE CREÓ VISITA 2 AUTOMÁTICAMENTE');
      }

      if ((visitasCreadas1 && visitasCreadas1.length > 0) && (visitasCreadas2 && visitasCreadas2.length > 0)) {
        console.log('\n🎉 ¡EL TRIGGER ESTÁ FUNCIONANDO PERFECTAMENTE!');
        console.log('✅ Ambas visitas se crearon automáticamente');
        console.log('🚀 La sincronización automática está activa');
      } else {
        console.log('\n⚠️  El trigger no está funcionando correctamente');
        console.log('💡 Verifica que hayas ejecutado el SQL en Supabase Studio');
      }
    }

    // 5. Verificar estado final
    console.log('\n5️⃣ Verificando estado final...');
    
    const { count: countFinalEntradasalida } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true });
    
    const { count: countFinalVisitas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true });
    
    console.log(`📊 Estado final:`);
    console.log(`   - entradasalida: ${countFinalEntradasalida} registros`);
    console.log(`   - visitas: ${countFinalVisitas} registros`);

    // 6. Limpiar datos de prueba
    console.log('\n6️⃣ Limpiando datos de prueba...');
    
    // Eliminar visitas
    await supabase
      .from('visitas')
      .delete()
      .eq('documento_visitante', testRut1);
    
    await supabase
      .from('visitas')
      .delete()
      .eq('documento_visitante', testRut2);
    
    // Eliminar entradas
    await supabase
      .from('entradasalida')
      .delete()
      .eq('rut', testRut1);
    
    await supabase
      .from('entradasalida')
      .delete()
      .eq('rut', testRut2);
    
    console.log('✅ Datos de prueba eliminados');

    console.log('\n🎯 Prueba completada');

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  }
}

// Ejecutar la prueba
probarTriggerFinal().catch(console.error);

