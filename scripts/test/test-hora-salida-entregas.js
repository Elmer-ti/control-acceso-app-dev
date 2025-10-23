/**
 * Script para probar la funcionalidad de hora de salida en entregas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testHoraSalidaEntregas() {
  console.log('🔄 Probando funcionalidad de hora de salida en entregas...\n');

  try {
    // PASO 1: Obtener una entrega activa
    console.log('📊 PASO 1: Obteniendo entrega activa...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .eq('estado', 'activa')
      .limit(1);

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    if (!entregas || entregas.length === 0) {
      console.log('❌ No hay entregas activas para probar');
      return;
    }

    const entrega = entregas[0];
    console.log(`✅ Entrega activa encontrada: ID ${entrega.id}, Nombre: ${entrega.nombre_completo}`);
    console.log(`📅 Fecha entrada: ${entrega.fecha_entrada}, Hora entrada: ${entrega.hora_entrada}`);

    // PASO 2: Simular registro de salida con hora actual
    console.log('\n📊 PASO 2: Simulando registro de salida...');
    const ahora = new Date();
    const fechaSalida = ahora.toISOString().split('T')[0];
    const horaSalida = ahora.toTimeString().split(' ')[0];
    
    console.log(`🕐 Hora actual: ${ahora.toLocaleString()}`);
    console.log(`📅 Fecha salida: ${fechaSalida}`);
    console.log(`🕐 Hora salida: ${horaSalida}`);

    const datosSalida = {
      fecha_salida: fechaSalida,
      hora_salida: horaSalida,
      estado: 'completada',
      updated_at: ahora.toISOString()
    };

    console.log('📋 Datos de salida:', datosSalida);

    // PASO 3: Registrar salida
    console.log('\n📊 PASO 3: Registrando salida...');
    const { data: entregaActualizada, error: errorSalida } = await supabase
      .from('entregas_servicios')
      .update(datosSalida)
      .eq('id', entrega.id)
      .select();

    if (errorSalida) {
      console.error('❌ Error registrando salida:', errorSalida);
      return;
    }

    console.log('✅ Salida registrada exitosamente');
    console.log('📋 Entrega actualizada:', entregaActualizada[0]);

    // PASO 4: Verificar que la hora de salida es la actual
    console.log('\n📊 PASO 4: Verificando hora de salida...');
    const entregaFinal = entregaActualizada[0];
    console.log(`📅 Fecha entrada: ${entregaFinal.fecha_entrada}`);
    console.log(`🕐 Hora entrada: ${entregaFinal.hora_entrada}`);
    console.log(`📅 Fecha salida: ${entregaFinal.fecha_salida}`);
    console.log(`🕐 Hora salida: ${entregaFinal.hora_salida}`);
    console.log(`📊 Estado: ${entregaFinal.estado}`);

    // PASO 5: Simular cambio de completado a activo (reiniciar hora salida)
    console.log('\n📊 PASO 5: Simulando cambio de completado a activo...');
    const datosReactivacion = {
      estado: 'activa',
      fecha_salida: null,
      hora_salida: null,
      updated_at: new Date().toISOString()
    };

    console.log('📋 Datos de reactivación:', datosReactivacion);

    const { data: entregaReactivada, error: errorReactivacion } = await supabase
      .from('entregas_servicios')
      .update(datosReactivacion)
      .eq('id', entrega.id)
      .select();

    if (errorReactivacion) {
      console.error('❌ Error reactivando entrega:', errorReactivacion);
      return;
    }

    console.log('✅ Entrega reactivada exitosamente');
    console.log('📋 Entrega reactivada:', entregaReactivada[0]);

    // PASO 6: Verificar que la hora de salida se reinició
    console.log('\n📊 PASO 6: Verificando reinicio de hora de salida...');
    const entregaFinalReactivada = entregaReactivada[0];
    console.log(`📅 Fecha entrada: ${entregaFinalReactivada.fecha_entrada}`);
    console.log(`🕐 Hora entrada: ${entregaFinalReactivada.hora_entrada}`);
    console.log(`📅 Fecha salida: ${entregaFinalReactivada.fecha_salida}`);
    console.log(`🕐 Hora salida: ${entregaFinalReactivada.hora_salida}`);
    console.log(`📊 Estado: ${entregaFinalReactivada.estado}`);

    if (entregaFinalReactivada.fecha_salida === null && entregaFinalReactivada.hora_salida === null) {
      console.log('✅ Hora de salida reiniciada correctamente');
    } else {
      console.log('❌ Error: Hora de salida no se reinició');
    }

    console.log('\n✅ Prueba de hora de salida completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testHoraSalidaEntregas();
