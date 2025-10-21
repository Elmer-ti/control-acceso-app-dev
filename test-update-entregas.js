/**
 * Script para probar la actualización de entregas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testUpdateEntregas() {
  console.log('🔄 Probando actualización de entregas...\n');

  try {
    // PASO 1: Obtener una entrega existente
    console.log('📊 PASO 1: Obteniendo entrega existente...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .limit(1);

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    if (!entregas || entregas.length === 0) {
      console.log('❌ No hay entregas para probar');
      return;
    }

    const entrega = entregas[0];
    console.log(`✅ Entrega encontrada: ID ${entrega.id}, Nombre: ${entrega.nombre_completo}`);

    // PASO 2: Preparar datos de actualización
    console.log('\n📊 PASO 2: Preparando datos de actualización...');
    const datosActualizacion = {
      nombre_completo: `${entrega.nombre_completo} - ACTUALIZADO`,
      empresa: entrega.empresa || 'Empresa Actualizada',
      ubicacion_destino: entrega.ubicacion_destino || 'Destino Actualizado',
      motivo_entrega: entrega.motivo_entrega || 'Motivo Actualizado',
      observaciones: `${entrega.observaciones || ''} - Actualizado el ${new Date().toLocaleString()}`,
      updated_at: new Date().toISOString()
    };

    console.log('📋 Datos a actualizar:', datosActualizacion);

    // PASO 3: Intentar actualización
    console.log('\n📊 PASO 3: Ejecutando actualización...');
    const { data: entregaActualizada, error: errorActualizacion } = await supabase
      .from('entregas_servicios')
      .update(datosActualizacion)
      .eq('id', entrega.id)
      .select();

    if (errorActualizacion) {
      console.error('❌ Error actualizando entrega:', errorActualizacion);
      console.error('Detalles del error:', errorActualizacion.message);
      console.error('Código del error:', errorActualizacion.code);
      return;
    }

    console.log('✅ Entrega actualizada exitosamente');
    console.log('📋 Datos actualizados:', entregaActualizada);

    // PASO 4: Verificar la actualización
    console.log('\n📊 PASO 4: Verificando actualización...');
    const { data: entregaVerificada, error: errorVerificacion } = await supabase
      .from('entregas_servicios')
      .select('*')
      .eq('id', entrega.id)
      .single();

    if (errorVerificacion) {
      console.error('❌ Error verificando entrega:', errorVerificacion);
      return;
    }

    console.log('✅ Verificación exitosa');
    console.log('📋 Entrega después de actualización:');
    console.log(`   • ID: ${entregaVerificada.id}`);
    console.log(`   • Nombre: ${entregaVerificada.nombre_completo}`);
    console.log(`   • Empresa: ${entregaVerificada.empresa}`);
    console.log(`   • Destino: ${entregaVerificada.ubicacion_destino}`);
    console.log(`   • Motivo: ${entregaVerificada.motivo_entrega}`);
    console.log(`   • Observaciones: ${entregaVerificada.observaciones}`);
    console.log(`   • Actualizado: ${entregaVerificada.updated_at}`);

    console.log('\n✅ Prueba de actualización completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testUpdateEntregas();
