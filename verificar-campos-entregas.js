/**
 * Script para verificar los campos reales de la tabla entregas_servicios
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarCamposEntregas() {
  console.log('🔍 Verificando campos de la tabla entregas_servicios...\n');

  try {
    // PASO 1: Obtener una entrega para ver sus campos
    console.log('📊 PASO 1: Obteniendo estructura de campos...');
    const { data: entrega, error: errorEntrega } = await supabase
      .from('entregas_servicios')
      .select('*')
      .limit(1);

    if (errorEntrega) {
      console.error('❌ Error obteniendo entrega:', errorEntrega);
      return;
    }

    if (!entrega || entrega.length === 0) {
      console.log('❌ No hay entregas para analizar');
      return;
    }

    const campos = Object.keys(entrega[0]);
    console.log(`✅ Campos encontrados en entregas_servicios: ${campos.length}`);
    console.log('📋 Lista de campos:');
    campos.forEach((campo, index) => {
      console.log(`   ${index + 1}. ${campo}: ${typeof entrega[0][campo]} = ${entrega[0][campo]}`);
    });

    // PASO 2: Verificar campos específicos que estamos usando
    console.log('\n📊 PASO 2: Verificando campos específicos...');
    const camposRequeridos = [
      'nombre_completo',
      'documento', 
      'empresa',
      'ubicacion_destino',
      'destino_torre',
      'motivo_entrega',
      'motivo_visita',
      'observaciones',
      'telefono',
      'email',
      'vehiculo_placa',
      'estado'
    ];

    camposRequeridos.forEach(campo => {
      const existe = campos.includes(campo);
      const valor = entrega[0][campo];
      console.log(`   • ${campo}: ${existe ? '✅' : '❌'} ${existe ? `(${typeof valor})` : '(NO EXISTE)'}`);
    });

    // PASO 3: Probar actualización con campos correctos
    console.log('\n📊 PASO 3: Probando actualización con campos correctos...');
    const datosActualizacion = {
      nombre_completo: `${entrega[0].nombre_completo} - ACTUALIZADO`,
      observaciones: `${entrega[0].observaciones || ''} - Actualizado el ${new Date().toLocaleString()}`,
      updated_at: new Date().toISOString()
    };

    // Solo incluir campos que existen
    if (entrega[0].empresa) datosActualizacion.empresa = entrega[0].empresa + ' - ACTUALIZADO';
    if (entrega[0].ubicacion_destino) datosActualizacion.ubicacion_destino = entrega[0].ubicacion_destino + ' - ACTUALIZADO';
    if (entrega[0].destino_torre) datosActualizacion.destino_torre = entrega[0].destino_torre + ' - ACTUALIZADO';

    console.log('📋 Datos de actualización (solo campos existentes):', datosActualizacion);

    const { data: entregaActualizada, error: errorActualizacion } = await supabase
      .from('entregas_servicios')
      .update(datosActualizacion)
      .eq('id', entrega[0].id)
      .select();

    if (errorActualizacion) {
      console.error('❌ Error actualizando:', errorActualizacion);
    } else {
      console.log('✅ Actualización exitosa');
      console.log('📋 Entrega actualizada:', entregaActualizada);
    }

    console.log('\n✅ Verificación de campos completada');

  } catch (error) {
    console.error('❌ Error durante la verificación:', error);
  }
}

// Ejecutar la verificación
verificarCamposEntregas();
