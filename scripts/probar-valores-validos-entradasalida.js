/**
 * Script para probar valores válidos en entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarValoresValidos() {
  console.log('🧪 Probando valores válidos en entradasalida...\n');

  try {
    // 1. Verificar valores existentes en i_o
    console.log('1️⃣ Verificando valores existentes en i_o...');
    
    const { data: valoresExistentes, error: errorValores } = await supabase
      .from('entradasalida')
      .select('i_o')
      .not('i_o', 'is', null);

    if (errorValores) {
      console.error('❌ Error obteniendo valores:', errorValores);
      return;
    }

    const valoresUnicos = [...new Set(valoresExistentes?.map(v => v.i_o) || [])];
    console.log('📊 Valores únicos encontrados en i_o:');
    valoresUnicos.forEach(valor => {
      console.log(`   - "${valor}"`);
    });

    // 2. Probar con valores existentes
    console.log('\n2️⃣ Probando inserción con valores existentes...');
    
    const testRut = `TEST-${Date.now()}`;
    const valoresParaProbar = ['ENTRADA', 'I', 'SALIDA', 'O'];
    
    for (const valorIO of valoresParaProbar) {
      console.log(`\n🔍 Probando con i_o = "${valorIO}"`);
      
      const testData = {
        rut: testRut,
        fecha: new Date().toISOString(),
        i_o: valorIO
      };

      const { data: insertData, error: insertError } = await supabase
        .from('entradasalida')
        .insert([testData])
        .select();

      if (insertError) {
        console.log(`❌ Error con "${valorIO}":`, insertError.message);
      } else {
        console.log(`✅ Éxito con "${valorIO}":`, insertData);
        
        // Verificar si se creó visita automáticamente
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
        console.log('🧹 Limpiando datos de prueba...');
        
        // Eliminar de visitas
        await supabase
          .from('visitas')
          .delete()
          .eq('documento_visitante', testRut);
        
        // Eliminar de entradasalida
        await supabase
          .from('entradasalida')
          .delete()
          .eq('rut', testRut);
        
        console.log('✅ Datos de prueba eliminados');
        break; // Salir del bucle si encontramos un valor válido
      }
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar prueba
probarValoresValidos().catch(console.error);

