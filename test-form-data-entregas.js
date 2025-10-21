/**
 * Script para probar la carga de datos en el formulario de entregas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testFormDataEntregas() {
  console.log('🔍 Probando carga de datos en formulario de entregas...\n');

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

    // PASO 2: Simular la función handleEdit
    console.log('\n📊 PASO 2: Simulando función handleEdit...');
    
    const formData = {
      nombre: entrega.nombre_completo?.split(' ')[0] || '',
      apellido: entrega.nombre_completo?.split(' ').slice(1).join(' ') || '',
      tipo_documento: entrega.tipo_documento || 'RUN',
      documento: entrega.documento || '',
      empresa: entrega.empresa || '',
      ubicacion_destino: entrega.ubicacion_destino || entrega.destino_torre || '',
      email: entrega.email || '',
      telefono: entrega.telefono || '',
      placa: entrega.vehiculo_placa || '',
      motivo_entrega: entrega.motivo_visita || '', // Campo correcto
      observaciones: entrega.observaciones || '',
      requiere_autorizacion: entrega.requiere_autorizacion || false,
      tipo_autorizacion: entrega.tipo_autorizacion || '',
      nombre_autoriza: entrega.nombre_autoriza || '',
      ingreso_vehiculo: entrega.ingreso_vehiculo || false,
      tipo_entrega: entrega.tipo_visita || '', // Campo correcto
      requiere_equipamiento: entrega.requiere_equipamiento || false,
      estado: entrega.estado || 'activa',
    };

    console.log('📋 Datos del formulario simulados:');
    console.log(`   • Nombre: "${formData.nombre}"`);
    console.log(`   • Apellido: "${formData.apellido}"`);
    console.log(`   • Documento: "${formData.documento}"`);
    console.log(`   • Empresa: "${formData.empresa}"`);
    console.log(`   • Ubicación destino: "${formData.ubicacion_destino}"`);
    console.log(`   • Motivo entrega: "${formData.motivo_entrega}"`);

    // PASO 3: Verificar validaciones
    console.log('\n📊 PASO 3: Verificando validaciones...');
    const camposFaltantes = [];
    if (!formData.nombre) camposFaltantes.push('nombre');
    if (!formData.apellido) camposFaltantes.push('apellido');
    if (!formData.documento) camposFaltantes.push('documento');
    if (!formData.empresa) camposFaltantes.push('empresa');
    if (!formData.ubicacion_destino) camposFaltantes.push('ubicacion_destino');
    if (!formData.motivo_entrega) camposFaltantes.push('motivo_entrega');

    console.log(`🔍 Campos faltantes: ${camposFaltantes.length > 0 ? camposFaltantes.join(', ') : 'NINGUNO'}`);
    console.log(`🔍 Botón habilitado: ${camposFaltantes.length === 0 ? 'SÍ' : 'NO'}`);

    if (camposFaltantes.length > 0) {
      console.log('\n❌ PROBLEMAS ENCONTRADOS:');
      camposFaltantes.forEach(campo => {
        console.log(`   • ${campo}: "${formData[campo]}" (${formData[campo] ? 'tiene valor' : 'está vacío'})`);
      });
    } else {
      console.log('\n✅ Todos los campos requeridos están presentes');
    }

    // PASO 4: Verificar datos originales
    console.log('\n📊 PASO 4: Verificando datos originales de la entrega...');
    console.log(`   • nombre_completo: "${entrega.nombre_completo}"`);
    console.log(`   • documento: "${entrega.documento}"`);
    console.log(`   • empresa: "${entrega.empresa}"`);
    console.log(`   • ubicacion_destino: "${entrega.ubicacion_destino}"`);
    console.log(`   • destino_torre: "${entrega.destino_torre}"`);
    console.log(`   • motivo_visita: "${entrega.motivo_visita}"`);
    console.log(`   • tipo_visita: "${entrega.tipo_visita}"`);

    console.log('\n✅ Prueba de datos del formulario completada');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testFormDataEntregas();
