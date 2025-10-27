/**
 * Script para verificar la estructura real de la tabla entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarEstructuraEntradasalida() {
  console.log('🔍 Verificando estructura de la tabla entradasalida...\n');

  try {
    // 1. Verificar estructura de la tabla
    console.log('1️⃣ Verificando estructura de la tabla...');
    
    const { data: columnas, error: errorColumnas } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable, column_default')
      .eq('table_name', 'entradasalida')
      .eq('table_schema', 'public')
      .order('ordinal_position');

    if (errorColumnas) {
      console.error('❌ Error obteniendo estructura:', errorColumnas);
      return;
    }

    console.log('📊 Estructura de la tabla entradasalida:');
    columnas.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });

    // 2. Verificar datos existentes
    console.log('\n2️⃣ Verificando datos existentes...');
    
    const { data: datosExistentes, error: errorDatos } = await supabase
      .from('entradasalida')
      .select('*')
      .limit(3);

    if (errorDatos) {
      console.error('❌ Error obteniendo datos:', errorDatos);
      return;
    }

    console.log('📊 Muestra de datos existentes:');
    if (datosExistentes && datosExistentes.length > 0) {
      const primerRegistro = datosExistentes[0];
      console.log('🔍 Campos disponibles en el primer registro:');
      Object.keys(primerRegistro).forEach(campo => {
        console.log(`   - ${campo}: ${primerRegistro[campo]}`);
      });
    } else {
      console.log('⚠️  No hay datos en la tabla');
    }

    // 3. Probar inserción con estructura correcta
    console.log('\n3️⃣ Probando inserción con estructura correcta...');
    
    const testRut = `TEST-${Date.now()}`;
    const testData = {
      rut: testRut,
      fecha: new Date().toISOString(),
      i_o: 'I'
      // Solo incluir campos que existen
    };

    console.log('📝 Datos a insertar:', testData);

    const { data: insertData, error: insertError } = await supabase
      .from('entradasalida')
      .insert([testData])
      .select();

    if (insertError) {
      console.error('❌ Error insertando:', insertError);
    } else {
      console.log('✅ Inserción exitosa:', insertData);
      
      // Limpiar datos de prueba
      console.log('🧹 Limpiando datos de prueba...');
      await supabase
        .from('entradasalida')
        .delete()
        .eq('rut', testRut);
      console.log('✅ Datos de prueba eliminados');
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar verificación
verificarEstructuraEntradasalida().catch(console.error);

