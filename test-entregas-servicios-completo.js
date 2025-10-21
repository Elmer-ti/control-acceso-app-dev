/**
 * Script para probar la funcionalidad completa de entregas-servicios
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testEntregasServiciosCompleto() {
  console.log('🔄 Probando funcionalidad completa de entregas-servicios...\n');

  try {
    // PASO 1: Verificar entregas existentes
    console.log('📊 PASO 1: Verificando entregas existentes...');
    const { data: entregasExistentes, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .order('created_at', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    console.log(`✅ Total de entregas en la base de datos: ${entregasExistentes?.length || 0}`);
    
    if (entregasExistentes?.length > 0) {
      console.log('📋 Primeras 5 entregas:');
      entregasExistentes.slice(0, 5).forEach((entrega, index) => {
        console.log(`   ${index + 1}. ID: ${entrega.id}, Nombre: ${entrega.nombre_completo}, Documento: ${entrega.documento}, Estado: ${entrega.estado}`);
      });
    }

    // PASO 2: Verificar entregas sincronizadas
    console.log('\n📊 PASO 2: Verificando entregas sincronizadas...');
    const { data: entregasSincronizadas, error: errorSincronizadas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .eq('nombre_completo', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    if (errorSincronizadas) {
      console.error('❌ Error obteniendo entregas sincronizadas:', errorSincronizadas);
      return;
    }

    console.log(`✅ Entregas sincronizadas: ${entregasSincronizadas?.length || 0}`);
    if (entregasSincronizadas?.length > 0) {
      console.log('📋 Entregas sincronizadas:');
      entregasSincronizadas.forEach((entrega, index) => {
        console.log(`   ${index + 1}. ID: ${entrega.id}, Documento: ${entrega.documento}, Estado: ${entrega.estado}, Creado: ${new Date(entrega.created_at).toLocaleString()}`);
      });
    }

    // PASO 3: Verificar estadísticas por estado
    console.log('\n📊 PASO 3: Estadísticas por estado...');
    const estados = ['activa', 'completada', 'cancelada'];
    
    for (const estado of estados) {
      const { data: entregasPorEstado, error: errorEstado } = await supabase
        .from('entregas_servicios')
        .select('id')
        .eq('estado', estado);

      if (errorEstado) {
        console.error(`❌ Error obteniendo entregas ${estado}:`, errorEstado);
      } else {
        console.log(`   • ${estado}: ${entregasPorEstado?.length || 0} entregas`);
      }
    }

    // PASO 4: Verificar campos requeridos
    console.log('\n📊 PASO 4: Verificando campos requeridos...');
    const { data: entregasIncompletas, error: errorIncompletas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, empresa, estado')
      .or('nombre_completo.is.null,documento.is.null,empresa.is.null');

    if (errorIncompletas) {
      console.error('❌ Error verificando campos:', errorIncompletas);
    } else {
      console.log(`⚠️  Entregas con campos incompletos: ${entregasIncompletas?.length || 0}`);
      if (entregasIncompletas?.length > 0) {
        console.log('📋 Entregas incompletas:');
        entregasIncompletas.forEach((entrega, index) => {
          console.log(`   ${index + 1}. ID: ${entrega.id}, Nombre: ${entrega.nombre_completo || 'N/A'}, Documento: ${entrega.documento || 'N/A'}, Empresa: ${entrega.empresa || 'N/A'}`);
        });
      }
    }

    // PASO 5: Verificar estructura de la tabla
    console.log('\n📊 PASO 5: Verificando estructura de la tabla...');
    const { data: estructura, error: errorEstructura } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type, is_nullable')
      .eq('table_name', 'entregas_servicios')
      .order('ordinal_position');

    if (errorEstructura) {
      console.error('❌ Error obteniendo estructura:', errorEstructura);
    } else {
      console.log('✅ Estructura de la tabla entregas_servicios:');
      estructura?.forEach((columna, index) => {
        console.log(`   ${index + 1}. ${columna.column_name}: ${columna.data_type} (${columna.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
    }

    // PASO 6: Estadísticas finales
    console.log('\n📈 ESTADÍSTICAS FINALES:');
    console.log(`   • Total de entregas: ${entregasExistentes?.length || 0}`);
    console.log(`   • Entregas sincronizadas: ${entregasSincronizadas?.length || 0}`);
    console.log(`   • Entregas activas: ${entregasExistentes?.filter(e => e.estado === 'activa').length || 0}`);
    console.log(`   • Entregas completadas: ${entregasExistentes?.filter(e => e.estado === 'completada').length || 0}`);
    console.log(`   • Entregas canceladas: ${entregasExistentes?.filter(e => e.estado === 'cancelada').length || 0}`);

    console.log('\n✅ Prueba de entregas-servicios completada exitosamente');
    console.log('💡 La página de entregas-servicios debería mostrar todos estos datos con iconos alineados');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testEntregasServiciosCompleto();
