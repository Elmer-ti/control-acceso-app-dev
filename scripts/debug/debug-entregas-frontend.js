/**
 * Script para depurar el problema de iconos en el frontend de entregas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugEntregasFrontend() {
  console.log('🔍 Depurando problema de iconos en frontend de entregas...\n');

  try {
    // PASO 1: Obtener todas las entregas con todos los campos
    console.log('📊 PASO 1: Obteniendo todas las entregas con detalles...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .order('created_at', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    console.log(`✅ Total de entregas: ${entregas?.length || 0}\n`);

    // PASO 2: Analizar cada entrega en detalle
    console.log('📊 PASO 2: Análisis detallado de cada entrega...');
    
    entregas?.forEach((entrega, index) => {
      console.log(`\n--- ENTREGA ${index + 1} ---`);
      console.log(`ID: ${entrega.id}`);
      console.log(`Nombre: ${entrega.nombre_completo}`);
      console.log(`Documento: ${entrega.documento}`);
      console.log(`Estado: "${entrega.estado}"`);
      console.log(`Tipo: ${typeof entrega.estado}`);
      console.log(`Estado === 'activa': ${entrega.estado === 'activa'}`);
      console.log(`Estado === 'completada': ${entrega.estado === 'completada'}`);
      console.log(`Estado === 'cancelada': ${entrega.estado === 'cancelada'}`);
      console.log(`Tiene ID: ${!!entrega.id}`);
      console.log(`ID válido: ${entrega.id && entrega.id > 0}`);
      
      // Simular la lógica del frontend
      let iconosEsperados = ['Editar'];
      
      if (entrega.estado === 'activa') {
        iconosEsperados.push('Registrar Salida (verde)');
      } else if (entrega.estado === 'completada') {
        iconosEsperados.push('Completada (gris)');
      } else if (entrega.estado === 'cancelada') {
        iconosEsperados.push('Cancelada (gris)');
      } else {
        iconosEsperados.push('Registrar Salida (naranja - estado desconocido)');
      }
      
      console.log(`Iconos esperados: ${iconosEsperados.join(', ')}`);
      
      // Verificar si hay problemas
      if (!entrega.id) {
        console.log('⚠️  PROBLEMA: Sin ID');
      }
      if (!entrega.estado) {
        console.log('⚠️  PROBLEMA: Sin estado');
      }
      if (entrega.estado && !['activa', 'completada', 'cancelada'].includes(entrega.estado)) {
        console.log(`⚠️  PROBLEMA: Estado inválido "${entrega.estado}"`);
      }
    });

    // PASO 3: Verificar estados únicos
    console.log('\n📊 PASO 3: Verificando estados únicos...');
    const estadosUnicos = [...new Set(entregas?.map(e => e.estado) || [])];
    console.log(`Estados encontrados: ${estadosUnicos.join(', ')}`);
    
    estadosUnicos.forEach(estado => {
      const count = entregas?.filter(e => e.estado === estado).length || 0;
      console.log(`  • "${estado}": ${count} entregas`);
    });

    // PASO 4: Verificar entregas sin ID
    console.log('\n📊 PASO 4: Verificando entregas sin ID...');
    const entregasSinId = entregas?.filter(e => !e.id) || [];
    console.log(`Entregas sin ID: ${entregasSinId.length}`);
    
    if (entregasSinId.length > 0) {
      console.log('Entregas sin ID:');
      entregasSinId.forEach((entrega, index) => {
        console.log(`  ${index + 1}. Nombre: ${entrega.nombre_completo}, Estado: ${entrega.estado}`);
      });
    }

    // PASO 5: Verificar entregas con estados inválidos
    console.log('\n📊 PASO 5: Verificando estados inválidos...');
    const estadosValidos = ['activa', 'completada', 'cancelada'];
    const entregasConEstadoInvalido = entregas?.filter(e => e.estado && !estadosValidos.includes(e.estado)) || [];
    console.log(`Entregas con estado inválido: ${entregasConEstadoInvalido.length}`);
    
    if (entregasConEstadoInvalido.length > 0) {
      console.log('Entregas con estado inválido:');
      entregasConEstadoInvalido.forEach((entrega, index) => {
        console.log(`  ${index + 1}. ID: ${entrega.id}, Nombre: ${entrega.nombre_completo}, Estado: "${entrega.estado}"`);
      });
    }

    // PASO 6: Resumen final
    console.log('\n📈 RESUMEN FINAL:');
    console.log(`   • Total de entregas: ${entregas?.length || 0}`);
    console.log(`   • Entregas con ID: ${entregas?.filter(e => e.id).length || 0}`);
    console.log(`   • Entregas sin ID: ${entregasSinId.length}`);
    console.log(`   • Estados válidos: ${estadosUnicos.filter(e => estadosValidos.includes(e)).length}`);
    console.log(`   • Estados inválidos: ${entregasConEstadoInvalido.length}`);
    
    if (entregasSinId.length === 0 && entregasConEstadoInvalido.length === 0) {
      console.log('\n✅ No se encontraron problemas en los datos');
      console.log('💡 El problema puede estar en el renderizado del frontend');
    } else {
      console.log('\n⚠️  Se encontraron problemas en los datos que pueden causar iconos faltantes');
    }

    console.log('\n✅ Depuración completada');

  } catch (error) {
    console.error('❌ Error durante la depuración:', error);
  }
}

// Ejecutar la depuración
debugEntregasFrontend();
