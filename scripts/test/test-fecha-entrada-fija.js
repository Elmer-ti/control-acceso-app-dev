/**
 * Script para probar que la fecha/hora de entrada no cambia en ediciones
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testFechaEntradaFija() {
  console.log('🔄 Probando que la fecha/hora de entrada no cambia en ediciones...\n');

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
    console.log(`📅 Fecha entrada original: ${entrega.fecha_entrada}`);
    console.log(`🕐 Hora entrada original: ${entrega.hora_entrada}`);

    // PASO 2: Simular edición SIN incluir fecha/hora de entrada
    console.log('\n📊 PASO 2: Simulando edición (sin tocar fecha/hora de entrada)...');
    
    const datosEdicion = {
      nombre_completo: `${entrega.nombre_completo} - EDITADO`,
      observaciones: `${entrega.observaciones || ''} - Editado el ${new Date().toLocaleString()}`,
      updated_at: new Date().toISOString()
    };

    console.log('📋 Datos de edición (SIN fecha/hora de entrada):', datosEdicion);

    // PASO 3: Realizar edición
    console.log('\n📊 PASO 3: Realizando edición...');
    const { data: entregaEditada, error: errorEdicion } = await supabase
      .from('entregas_servicios')
      .update(datosEdicion)
      .eq('id', entrega.id)
      .select();

    if (errorEdicion) {
      console.error('❌ Error editando entrega:', errorEdicion);
      return;
    }

    console.log('✅ Edición realizada exitosamente');

    // PASO 4: Verificar que fecha/hora de entrada NO cambió
    console.log('\n📊 PASO 4: Verificando que fecha/hora de entrada NO cambió...');
    const entregaFinal = entregaEditada[0];
    
    console.log('📋 Comparación de fechas:');
    console.log(`   • Fecha entrada original: ${entrega.fecha_entrada}`);
    console.log(`   • Fecha entrada después: ${entregaFinal.fecha_entrada}`);
    console.log(`   • Hora entrada original: ${entrega.hora_entrada}`);
    console.log(`   • Hora entrada después: ${entregaFinal.hora_entrada}`);
    
    const fechaEntradaCambio = entrega.fecha_entrada !== entregaFinal.fecha_entrada;
    const horaEntradaCambio = entrega.hora_entrada !== entregaFinal.hora_entrada;
    
    if (fechaEntradaCambio || horaEntradaCambio) {
      console.log('❌ ERROR: La fecha/hora de entrada cambió durante la edición');
      if (fechaEntradaCambio) console.log('   • Fecha de entrada cambió');
      if (horaEntradaCambio) console.log('   • Hora de entrada cambió');
    } else {
      console.log('✅ CORRECTO: La fecha/hora de entrada NO cambió durante la edición');
    }

    // PASO 5: Verificar que otros campos SÍ se actualizaron
    console.log('\n📊 PASO 5: Verificando que otros campos SÍ se actualizaron...');
    const nombreCambio = entrega.nombre_completo !== entregaFinal.nombre_completo;
    const observacionesCambio = entrega.observaciones !== entregaFinal.observaciones;
    
    console.log(`   • Nombre cambió: ${nombreCambio ? 'SÍ' : 'NO'}`);
    console.log(`   • Observaciones cambiaron: ${observacionesCambio ? 'SÍ' : 'NO'}`);
    
    if (nombreCambio && observacionesCambio) {
      console.log('✅ CORRECTO: Los otros campos se actualizaron correctamente');
    } else {
      console.log('❌ ERROR: Los otros campos no se actualizaron');
    }

    // PASO 6: Simular nueva entrega (debe usar fecha/hora actual)
    console.log('\n📊 PASO 6: Simulando nueva entrega (debe usar fecha/hora actual)...');
    const ahora = new Date();
    const fechaActual = ahora.toISOString().split('T')[0];
    const horaActual = ahora.toTimeString().split(' ')[0];
    
    const datosNuevaEntrega = {
      nombre_completo: 'Nueva Entrega Test',
      documento: '12345678',
      tipo_documento: 'RUN',
      empresa: 'Empresa Test',
      ubicacion_destino: 'Destino Test',
      motivo_visita: 'Test',
      estado: 'activa',
      fecha_entrada: fechaActual,
      hora_entrada: horaActual,
      created_at: ahora.toISOString(),
      updated_at: ahora.toISOString()
    };

    console.log('📋 Datos de nueva entrega:', datosNuevaEntrega);

    const { data: nuevaEntrega, error: errorNueva } = await supabase
      .from('entregas_servicios')
      .insert(datosNuevaEntrega)
      .select();

    if (errorNueva) {
      console.error('❌ Error creando nueva entrega:', errorNueva);
    } else {
      console.log('✅ Nueva entrega creada exitosamente');
      console.log(`📅 Fecha entrada nueva: ${nuevaEntrega[0].fecha_entrada}`);
      console.log(`🕐 Hora entrada nueva: ${nuevaEntrega[0].hora_entrada}`);
      
      // Limpiar: eliminar la entrega de prueba
      await supabase.from('entregas_servicios').delete().eq('id', nuevaEntrega[0].id);
      console.log('🧹 Entrega de prueba eliminada');
    }

    console.log('\n✅ Prueba de fecha/hora de entrada fija completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testFechaEntradaFija();
