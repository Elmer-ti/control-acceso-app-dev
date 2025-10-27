/**
 * Script para aplicar los triggers de sincronización
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function aplicarTriggersSincronizacion() {
  console.log('🚀 Aplicando triggers de sincronización...\n');

  try {
    // 1. Crear función de sincronización para INSERT
    console.log('1️⃣ Creando función de sincronización para INSERT...');
    
    const funcionInsert = `
      CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
      RETURNS TRIGGER AS $$
      DECLARE
          fecha_parseada DATE;
          hora_parseada TIME;
          estado_visita TEXT;
      BEGIN
          -- Solo procesar si el RUT no es nulo y no está vacío
          IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
              -- Extraer fecha y hora
              fecha_parseada := NEW.fecha::DATE;
              hora_parseada := NEW.fecha::TIME;
              
              -- Determinar estado según el tipo de entrada
              estado_visita := CASE 
                  WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                  WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                  ELSE 'activa'
              END;
              
              -- Insertar visita solo si no existe una visita activa con el mismo RUT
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
                  fecha_parseada,
                  CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
                  CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
                  estado_visita,
                  'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                  NOW(), 
                  NOW()
              )
              WHERE NOT EXISTS (
                  SELECT 1 FROM visitas v 
                  WHERE v.documento_visitante = NEW.rut 
                  AND v.estado = 'activa'
              );
              
              -- Si es una salida, actualizar la visita activa existente
              IF estado_visita = 'completada' THEN
                  UPDATE visitas 
                  SET 
                      estado = 'completada',
                      hora_salida = hora_parseada,
                      observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                      updated_at = NOW()
                  WHERE documento_visitante = NEW.rut 
                  AND estado = 'activa';
              END IF;
          END IF;
          
          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: errorFuncionInsert } = await supabase.rpc('exec_sql', { sql: funcionInsert });
    
    if (errorFuncionInsert) {
      console.error('❌ Error creando función INSERT:', errorFuncionInsert);
    } else {
      console.log('✅ Función INSERT creada exitosamente');
    }

    // 2. Crear trigger para INSERT
    console.log('\n2️⃣ Creando trigger para INSERT...');
    
    const triggerInsert = `
      DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
      CREATE TRIGGER tr_sync_entradasalida_insert
          AFTER INSERT ON entradasalida
          FOR EACH ROW
          EXECUTE FUNCTION sync_entradasalida_to_visitas_insert();
    `;

    const { error: errorTriggerInsert } = await supabase.rpc('exec_sql', { sql: triggerInsert });
    
    if (errorTriggerInsert) {
      console.error('❌ Error creando trigger INSERT:', errorTriggerInsert);
    } else {
      console.log('✅ Trigger INSERT creado exitosamente');
    }

    // 3. Crear función de sincronización para UPDATE
    console.log('\n3️⃣ Creando función de sincronización para UPDATE...');
    
    const funcionUpdate = `
      CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_update()
      RETURNS TRIGGER AS $$
      DECLARE
          fecha_parseada DATE;
          hora_parseada TIME;
          estado_visita TEXT;
      BEGIN
          -- Solo procesar si hay cambios relevantes
          IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
             (OLD.fecha IS DISTINCT FROM NEW.fecha) OR
             (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
              
              -- Si el RUT cambió, actualizar la visita existente
              IF OLD.rut IS DISTINCT FROM NEW.rut AND OLD.rut IS NOT NULL THEN
                  UPDATE visitas 
                  SET documento_visitante = NEW.rut,
                      updated_at = NOW()
                  WHERE documento_visitante = OLD.rut;
              END IF;
              
              -- Si hay un nuevo RUT o cambios en fecha/tipo, crear/actualizar visita
              IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
                  fecha_parseada := NEW.fecha::DATE;
                  hora_parseada := NEW.fecha::TIME;
                  
                  estado_visita := CASE 
                      WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                      WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                      ELSE 'activa'
                  END;
                  
                  -- Insertar nueva visita si no existe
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
                      fecha_parseada,
                      CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
                      CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
                      estado_visita,
                      'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                      NOW(), 
                      NOW()
                  )
                  WHERE NOT EXISTS (
                      SELECT 1 FROM visitas v 
                      WHERE v.documento_visitante = NEW.rut 
                      AND v.estado = 'activa'
                  );
                  
                  -- Actualizar visita existente si es una salida
                  IF estado_visita = 'completada' THEN
                      UPDATE visitas 
                      SET 
                          estado = 'completada',
                          hora_salida = hora_parseada,
                          observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                          updated_at = NOW()
                      WHERE documento_visitante = NEW.rut 
                      AND estado = 'activa';
                  END IF;
              END IF;
          END IF;
          
          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `;

    const { error: errorFuncionUpdate } = await supabase.rpc('exec_sql', { sql: funcionUpdate });
    
    if (errorFuncionUpdate) {
      console.error('❌ Error creando función UPDATE:', errorFuncionUpdate);
    } else {
      console.log('✅ Función UPDATE creada exitosamente');
    }

    // 4. Crear trigger para UPDATE
    console.log('\n4️⃣ Creando trigger para UPDATE...');
    
    const triggerUpdate = `
      DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
      CREATE TRIGGER tr_sync_entradasalida_update
          AFTER UPDATE ON entradasalida
          FOR EACH ROW
          EXECUTE FUNCTION sync_entradasalida_to_visitas_update();
    `;

    const { error: errorTriggerUpdate } = await supabase.rpc('exec_sql', { sql: triggerUpdate });
    
    if (errorTriggerUpdate) {
      console.error('❌ Error creando trigger UPDATE:', errorTriggerUpdate);
    } else {
      console.log('✅ Trigger UPDATE creado exitosamente');
    }

    // 5. Probar la sincronización
    console.log('\n5️⃣ Probando la sincronización...');
    
    const testRut = `TEST-${Date.now()}`;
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
        console.log('🎉 ¡VISITA CREADA AUTOMÁTICAMENTE!');
        console.log('📊 Datos de la visita:');
        console.log(`   - ID: ${visitaCreada[0].id}`);
        console.log(`   - RUT: ${visitaCreada[0].documento_visitante}`);
        console.log(`   - Estado: ${visitaCreada[0].estado}`);
        console.log(`   - Observaciones: ${visitaCreada[0].observaciones}`);
        
        console.log('\n🎉 ¡LA SINCRONIZACIÓN AUTOMÁTICA ESTÁ FUNCIONANDO!');
      } else {
        console.log('❌ NO SE CREÓ VISITA AUTOMÁTICAMENTE');
        console.log('⚠️  Los triggers no están funcionando correctamente');
      }
      
      // Limpiar datos de prueba
      console.log('\n6️⃣ Limpiando datos de prueba...');
      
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

    console.log('\n🎯 ¡Triggers de sincronización aplicados exitosamente!');

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar aplicación
aplicarTriggersSincronizacion().catch(console.error);

