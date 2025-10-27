/**
 * Script para probar la sincronización con RUT corto
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarSincronizacionCorta() {
  console.log('🧪 Probando sincronización con RUT corto...\n');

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

    // 2. Crear un registro de prueba con RUT corto
    const testRut = `T${Date.now().toString().slice(-8)}`; // RUT de máximo 9 caracteres
    const testData = {
      rut: testRut,
      fecha: new Date().toISOString(),
      i_o: 'ENTRADA'
    };

    console.log(`\n2️⃣ Creando registro de prueba...`);
    console.log(`   - RUT: ${testRut} (${testRut.length} caracteres)`);
    console.log(`   - Fecha: ${testData.fecha}`);
    console.log(`   - Tipo: ${testData.i_o}`);

    const { data: insertData, error: insertError } = await supabase
      .from('entradasalida')
      .insert([testData])
      .select();

    if (insertError) {
      console.error('❌ Error insertando registro de prueba:', insertError);
      return;
    }

    console.log('✅ Registro insertado exitosamente:', insertData);

    // 3. Esperar un momento para que el trigger procese
    console.log('\n3️⃣ Esperando procesamiento del trigger...');
    console.log('⏳ Esperando 5 segundos...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 4. Verificar si se creó la visita automáticamente
    console.log('\n4️⃣ Verificando si se creó la visita automáticamente...');
    
    const { data: visitaCreada, error: errorVisitaCreada } = await supabase
      .from('visitas')
      .select('*')
      .eq('documento_visitante', testRut);

    if (errorVisitaCreada) {
      console.error('❌ Error verificando visita creada:', errorVisitaCreada);
    } else if (visitaCreada && visitaCreada.length > 0) {
      console.log('✅ ¡VISITA CREADA AUTOMÁTICAMENTE!');
      console.log('📊 Datos de la visita creada:');
      console.log(`   - ID: ${visitaCreada[0].id}`);
      console.log(`   - RUT: ${visitaCreada[0].documento_visitante}`);
      console.log(`   - Nombre: ${visitaCreada[0].nombre_visitante}`);
      console.log(`   - Estado: ${visitaCreada[0].estado}`);
      console.log(`   - Fecha: ${visitaCreada[0].fecha_visita}`);
      console.log(`   - Hora: ${visitaCreada[0].hora_entrada}`);
      console.log(`   - Observaciones: ${visitaCreada[0].observaciones}`);
      
      console.log('\n🎉 ¡LA SINCRONIZACIÓN AUTOMÁTICA ESTÁ FUNCIONANDO!');
    } else {
      console.log('❌ NO SE CREÓ VISITA AUTOMÁTICAMENTE');
      console.log('⚠️  Los triggers no están funcionando correctamente');
      
      // Intentar sincronización manual
      console.log('\n5️⃣ Intentando sincronización manual...');
      
      const fechaParseada = new Date(testData.fecha);
      const fechaVisita = fechaParseada.toISOString().split('T')[0];
      const horaEntrada = fechaParseada.toTimeString().split(' ')[0].substring(0, 5);
      
      const visitaData = {
        residente_id: 1,
        nombre_visitante: 'Visitante',
        documento_visitante: testRut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fechaVisita,
        hora_entrada: horaEntrada,
        hora_salida: null,
        estado: 'activa',
        observaciones: `Sincronizado manualmente desde entradasalida - ID: ${insertData[0].id} - Tipo: ${testData.i_o} - Fecha original: ${testData.fecha}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data: visitaManual, error: errorVisitaManual } = await supabase
        .from('visitas')
        .insert([visitaData])
        .select();

      if (errorVisitaManual) {
        console.error('❌ Error creando visita manual:', errorVisitaManual);
      } else {
        console.log('✅ Visita creada manualmente:', visitaManual);
        console.log('💡 La sincronización automática no está funcionando, pero la manual sí');
      }
    }

    // 5. Verificar estado final
    console.log('\n6️⃣ Verificando estado final...');
    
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
    console.log('\n7️⃣ Limpiando datos de prueba...');
    
    // Eliminar de visitas
    const { error: deleteVisitaError } = await supabase
      .from('visitas')
      .delete()
      .eq('documento_visitante', testRut);
    
    if (deleteVisitaError) {
      console.warn('⚠️  Error eliminando visita:', deleteVisitaError);
    } else {
      console.log('✅ Visita de prueba eliminada');
    }
    
    // Eliminar de entradasalida
    const { error: deleteEntradaError } = await supabase
      .from('entradasalida')
      .delete()
      .eq('rut', testRut);
    
    if (deleteEntradaError) {
      console.warn('⚠️  Error eliminando entrada:', deleteEntradaError);
    } else {
      console.log('✅ Entrada de prueba eliminada');
    }

    console.log('\n🎯 Prueba completada');
    
  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  }
}

// Ejecutar la prueba
probarSincronizacionCorta().catch(console.error);

