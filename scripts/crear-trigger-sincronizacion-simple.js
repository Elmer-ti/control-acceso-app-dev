/**
 * Script para crear un trigger simple de sincronización
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function crearTriggerSincronizacion() {
  console.log('🔧 Creando trigger de sincronización simple...\n');

  try {
    // 1. Crear función de sincronización simple
    console.log('1️⃣ Creando función de sincronización...');
    
    const funcionSQL = `
      CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
      RETURNS TRIGGER AS $$
      BEGIN
          -- Solo procesar si el RUT no es nulo
          IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
              -- Insertar visita para CADA registro de entradasalida
              INSERT INTO visitas (
                  residente_id, 
                  nombre_visitante, 
                  documento_visitante, 
                  tipo_documento,
                  telefono_visitante, 
                  fecha_visita, 
                  hora_entrada, 
                  hora_salida,
                  estado, 
                  observaciones,
                  created_at, 
                  updated_at
              )
              VALUES (
                  1, 
                  'Visitante', 
                  NEW.rut, 
                  'RUN',
                  '', 
                  NEW.fecha::DATE,
                  CASE WHEN NEW.i_o = 'ENTRADA' THEN NEW.fecha::TIME ELSE NULL END,
                  CASE WHEN NEW.i_o = 'SALIDA' THEN NEW.fecha::TIME ELSE NULL END,
                  CASE 
                      WHEN NEW.i_o = 'ENTRADA' THEN 'activa'
                      WHEN NEW.i_o = 'SALIDA' THEN 'completada'
                      ELSE 'activa'
                  END,
                  'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                  NOW(), 
                  NOW()
              );
          END IF;
          
          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `;

    // Ejecutar la función SQL directamente
    const { data: funcionResult, error: funcionError } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (funcionError) {
      console.log('⚠️  No se puede ejecutar SQL directamente desde el cliente');
      console.log('💡 Necesitas ejecutar el SQL manualmente en Supabase Studio');
      console.log('\n📋 SQL para ejecutar en Supabase Studio:');
      console.log('```sql');
      console.log(funcionSQL);
      console.log('```');
    }

    // 2. Crear trigger
    console.log('\n2️⃣ Creando trigger...');
    
    const triggerSQL = `
      DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
      CREATE TRIGGER tr_sync_entradasalida_simple
          AFTER INSERT ON entradasalida
          FOR EACH ROW
          EXECUTE FUNCTION sync_entradasalida_to_visitas_simple();
    `;

    console.log('\n📋 SQL del trigger para ejecutar en Supabase Studio:');
    console.log('```sql');
    console.log(triggerSQL);
    console.log('```');

    // 3. Probar el trigger con un registro de prueba
    console.log('\n3️⃣ Probando el trigger...');
    
    const testRut = `TEST-${Date.now().toString().slice(-6)}`;
    const testData = {
      rut: testRut,
      fecha: new Date().toISOString(),
      i_o: 'ENTRADA'
    };

    console.log('📝 Insertando registro de prueba:', testData);

    const { data: insertData, error: insertError } = await supabase
      .from('entradasalida')
      .insert([testData])
      .select();

    if (insertError) {
      console.error('❌ Error insertando registro de prueba:', insertError);
    } else {
      console.log('✅ Registro insertado exitosamente:', insertData);
      
      // Esperar un momento para que el trigger procese
      console.log('⏳ Esperando 3 segundos para que el trigger procese...');
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Verificar si se creó la visita
      const { data: visitaCreada, error: errorVisitaCreada } = await supabase
        .from('visitas')
        .select('*')
        .eq('documento_visitante', testRut);

      if (errorVisitaCreada) {
        console.error('❌ Error verificando visita:', errorVisitaCreada);
      } else if (visitaCreada && visitaCreada.length > 0) {
        console.log('✅ ¡VISITA CREADA AUTOMÁTICAMENTE POR EL TRIGGER!');
        console.log('📊 Datos de la visita:', visitaCreada[0]);
      } else {
        console.log('❌ NO SE CREÓ VISITA AUTOMÁTICAMENTE');
        console.log('⚠️  El trigger no está funcionando');
        console.log('💡 Necesitas ejecutar el SQL manualmente en Supabase Studio');
      }
      
      // Limpiar datos de prueba
      console.log('\n4️⃣ Limpiando datos de prueba...');
      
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
    }

    console.log('\n🎯 Instrucciones para completar la configuración:');
    console.log('1. Ve a Supabase Studio → SQL Editor');
    console.log('2. Ejecuta el SQL de la función (paso 1)');
    console.log('3. Ejecuta el SQL del trigger (paso 2)');
    console.log('4. ¡Listo! La sincronización automática estará activa');

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar creación del trigger
crearTriggerSincronizacion().catch(console.error);

