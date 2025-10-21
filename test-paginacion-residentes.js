/**
 * Script para probar la paginación de residentes sincronizados
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tu-proyecto.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testPaginacionResidentes() {
  console.log('🔄 Probando paginación de residentes sincronizados...\n');

  try {
    // PASO 1: Obtener estadísticas generales
    console.log('📊 PASO 1: Estadísticas generales...');
    const { data: totalResidentes, error: errorTotal } = await supabase
      .from('residentes')
      .select('id', { count: 'exact' });

    if (errorTotal) {
      console.error('❌ Error obteniendo total de residentes:', errorTotal);
      return;
    }

    const { data: residentesSincronizados, error: errorSincronizados } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin');

    if (errorSincronizados) {
      console.error('❌ Error obteniendo residentes sincronizados:', errorSincronizados);
      return;
    }

    console.log(`✅ Total de residentes en la base de datos: ${totalResidentes?.length || 0}`);
    console.log(`✅ Residentes sincronizados desde entradasalida: ${residentesSincronizados?.length || 0}`);

    // PASO 2: Probar paginación con diferentes tamaños de página
    const pageSizes = [5, 10, 25, 50];
    
    for (const pageSize of pageSizes) {
      console.log(`\n📊 PASO 2: Probando paginación con ${pageSize} elementos por página...`);
      
      const totalPages = Math.ceil((residentesSincronizados?.length || 0) / pageSize);
      console.log(`   • Total de páginas: ${totalPages}`);
      
      // Probar las primeras 3 páginas o todas si hay menos de 3
      const pagesToTest = Math.min(3, totalPages);
      
      for (let page = 1; page <= pagesToTest; page++) {
        const offset = (page - 1) * pageSize;
        const limit = pageSize;
        
        const { data: residentesPage, error: errorPage } = await supabase
          .from('residentes')
          .select('id, documento, nombre, apellido_paterno, created_at')
          .eq('nombre', 'Residente')
          .eq('apellido_paterno', 'Sin')
          .order('created_at', { ascending: false })
          .range(offset, offset + limit - 1);

        if (errorPage) {
          console.error(`❌ Error obteniendo página ${page}:`, errorPage);
          continue;
        }

        console.log(`   📄 Página ${page}/${totalPages}: ${residentesPage?.length || 0} residentes`);
        if (residentesPage?.length > 0) {
          console.log(`      • Primer RUT: ${residentesPage[0].documento}`);
          console.log(`      • Último RUT: ${residentesPage[residentesPage.length - 1].documento}`);
        }
      }
    }

    // PASO 3: Probar búsqueda con paginación
    console.log('\n📊 PASO 3: Probando búsqueda con paginación...');
    
    // Buscar residentes que contengan "123" en el documento
    const { data: residentesBusqueda, error: errorBusqueda } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .ilike('documento', '%123%')
      .order('created_at', { ascending: false });

    if (errorBusqueda) {
      console.error('❌ Error en búsqueda:', errorBusqueda);
    } else {
      console.log(`✅ Residentes encontrados con "123" en el RUT: ${residentesBusqueda?.length || 0}`);
      if (residentesBusqueda?.length > 0) {
        console.log('📋 RUTs encontrados:', residentesBusqueda.map(r => r.documento).slice(0, 10));
      }
    }

    // PASO 4: Mostrar distribución de residentes por fecha
    console.log('\n📊 PASO 4: Distribución de residentes por fecha de creación...');
    
    const { data: distribucionFechas, error: errorDistribucion } = await supabase
      .from('residentes')
      .select('created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .order('created_at', { ascending: false });

    if (errorDistribucion) {
      console.error('❌ Error obteniendo distribución:', errorDistribucion);
    } else {
      const fechasUnicas = [...new Set(distribucionFechas?.map(r => new Date(r.created_at).toDateString()) || [])];
      console.log(`✅ Residentes creados en ${fechasUnicas.length} fechas diferentes:`);
      fechasUnicas.slice(0, 5).forEach((fecha, index) => {
        const count = distribucionFechas?.filter(r => new Date(r.created_at).toDateString() === fecha).length || 0;
        console.log(`   ${index + 1}. ${fecha}: ${count} residentes`);
      });
      if (fechasUnicas.length > 5) {
        console.log(`   ... y ${fechasUnicas.length - 5} fechas más`);
      }
    }

    // PASO 5: Recomendaciones de paginación
    console.log('\n💡 RECOMENDACIONES DE PAGINACIÓN:');
    const totalResidentesSincronizados = residentesSincronizados?.length || 0;
    
    if (totalResidentesSincronizados === 0) {
      console.log('   • No hay residentes sincronizados para mostrar');
      console.log('   • Ejecuta la sincronización primero');
    } else if (totalResidentesSincronizados <= 10) {
      console.log('   • Pocos residentes sincronizados, no se necesita paginación');
      console.log('   • Puedes mostrar todos los residentes en una sola página');
    } else if (totalResidentesSincronizados <= 50) {
      console.log('   • Cantidad moderada de residentes');
      console.log('   • Recomendado: 10-25 elementos por página');
    } else {
      console.log('   • Muchos residentes sincronizados');
      console.log('   • Recomendado: 25-50 elementos por página');
      console.log('   • Considera implementar búsqueda y filtros');
    }

    console.log('\n✅ Prueba de paginación completada exitosamente');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testPaginacionResidentes();
