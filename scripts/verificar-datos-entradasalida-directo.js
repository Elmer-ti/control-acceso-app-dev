/**
 * Script para verificar datos de entradasalida directamente
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarDatosEntradasalida() {
  console.log('🔍 Verificando datos de entradasalida...\n');

  try {
    // 1. Obtener datos existentes
    console.log('1️⃣ Obteniendo datos existentes...');
    
    const { data: datosExistentes, error: errorDatos } = await supabase
      .from('entradasalida')
      .select('*')
      .limit(5);

    if (errorDatos) {
      console.error('❌ Error obteniendo datos:', errorDatos);
      return;
    }

    console.log(`📊 Total de registros obtenidos: ${datosExistentes?.length || 0}`);
    
    if (datosExistentes && datosExistentes.length > 0) {
      console.log('\n📋 Estructura de los datos:');
      const primerRegistro = datosExistentes[0];
      console.log('🔍 Campos disponibles:');
      Object.keys(primerRegistro).forEach(campo => {
        const valor = primerRegistro[campo];
        console.log(`   - ${campo}: ${valor} (${typeof valor})`);
      });

      console.log('\n📊 Muestra de registros:');
      datosExistentes.forEach((registro, index) => {
        console.log(`   ${index + 1}. ID: ${registro.id}, RUT: ${registro.rut || 'N/A'}, Fecha: ${registro.fecha || 'N/A'}, I/O: ${registro.i_o || 'N/A'}`);
      });
    }

    // 2. Probar inserción con campos mínimos
    console.log('\n2️⃣ Probando inserción con campos mínimos...');
    
    const testRut = `TEST-${Date.now()}`;
    const testData = {
      rut: testRut,
      fecha: new Date().toISOString(),
      i_o: 'I'
    };

    console.log('📝 Datos a insertar:', testData);

    const { data: insertData, error: insertError } = await supabase
      .from('entradasalida')
      .insert([testData])
      .select();

    if (insertError) {
      console.error('❌ Error insertando:', insertError);
      console.log('💡 Posibles campos requeridos que faltan');
    } else {
      console.log('✅ Inserción exitosa:', insertData);
      
      // 3. Verificar si se creó visita automáticamente
      console.log('\n3️⃣ Verificando si se creó visita automáticamente...');
      
      // Esperar un momento
      console.log('⏳ Esperando 3 segundos para que el trigger procese...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      const { data: visitaCreada, error: errorVisitaCreada } = await supabase
        .from('visitas')
        .select('*')
        .eq('documento_visitante', testRut);

      if (errorVisitaCreada) {
        console.error('❌ Error verificando visita:', errorVisitaCreada);
      } else if (visitaCreada && visitaCreada.length > 0) {
        console.log('✅ ¡VISITA CREADA AUTOMÁTICAMENTE!');
        console.log('📊 Datos de la visita:');
        console.log(`   - ID: ${visitaCreada[0].id}`);
        console.log(`   - RUT: ${visitaCreada[0].documento_visitante}`);
        console.log(`   - Estado: ${visitaCreada[0].estado}`);
        console.log(`   - Observaciones: ${visitaCreada[0].observaciones}`);
      } else {
        console.log('❌ NO SE CREÓ VISITA AUTOMÁTICAMENTE');
        console.log('⚠️  Los triggers no están funcionando');
      }
      
      // Limpiar datos de prueba
      console.log('\n4️⃣ Limpiando datos de prueba...');
      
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
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar verificación
verificarDatosEntradasalida().catch(console.error);

