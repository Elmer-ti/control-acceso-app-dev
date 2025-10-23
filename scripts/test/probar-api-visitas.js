/**
 * Script para probar la API de visitas y verificar que se muestran todos los datos
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarApiVisitas() {
  console.log('🧪 Probando API de visitas...\n');

  try {
    // 1. Probar consulta directa a Supabase (como lo hace la API)
    console.log('1️⃣ Probando consulta directa a Supabase...');
    
    const { data: visitasDirectas, error: errorDirectas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact' })
      .order('fecha_visita', { ascending: false });

    if (errorDirectas) {
      console.error('❌ Error en consulta directa:', errorDirectas);
      return;
    }

    console.log(`📊 Total visitas (consulta directa): ${visitasDirectas?.length || 0}`);
    console.log(`📊 Conteo total: ${visitasDirectas?.length || 0}`);

    // 2. Probar con paginación (como lo hace la API)
    console.log('\n2️⃣ Probando con paginación...');
    
    const page = 1;
    const limit = 10;
    const offset = (page - 1) * limit;

    const { data: visitasPaginadas, error: errorPaginadas, count } = await supabase
      .from('visitas')
      .select('*', { count: 'exact' })
      .order('fecha_visita', { ascending: false })
      .range(offset, offset + limit - 1);

    if (errorPaginadas) {
      console.error('❌ Error en consulta paginada:', errorPaginadas);
      return;
    }

    console.log(`📊 Visitas en página ${page}: ${visitasPaginadas?.length || 0}`);
    console.log(`📊 Total en base de datos: ${count || 0}`);

    // 3. Probar con búsqueda (como lo hace la API)
    console.log('\n3️⃣ Probando con búsqueda...');
    
    const searchTerm = '12854313'; // RUT que sabemos que existe
    const { data: visitasBuscadas, error: errorBuscadas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact' })
      .or(`nombre_visitante.ilike.%${searchTerm}%,documento_visitante.ilike.%${searchTerm}%,telefono_visitante.ilike.%${searchTerm}%`)
      .order('fecha_visita', { ascending: false });

    if (errorBuscadas) {
      console.error('❌ Error en búsqueda:', errorBuscadas);
      return;
    }

    console.log(`📊 Visitas encontradas para "${searchTerm}": ${visitasBuscadas?.length || 0}`);

    // 4. Mostrar muestra de visitas
    console.log('\n4️⃣ Muestra de visitas:');
    
    if (visitasDirectas && visitasDirectas.length > 0) {
      visitasDirectas.slice(0, 5).forEach((visita, index) => {
        console.log(`\n   Visita ${index + 1}:`);
        console.log(`     ID: ${visita.id}`);
        console.log(`     Nombre: ${visita.nombre_visitante}`);
        console.log(`     Documento: ${visita.documento_visitante}`);
        console.log(`     Estado: ${visita.estado}`);
        console.log(`     Fecha: ${visita.fecha_visita}`);
        console.log(`     Hora entrada: ${visita.hora_entrada || 'No registrada'}`);
        console.log(`     Hora salida: ${visita.hora_salida || 'No registrada'}`);
        console.log(`     Observaciones: ${visita.observaciones || 'Sin observaciones'}`);
      });
    }

    // 5. Verificar visitas sincronizadas
    console.log('\n5️⃣ Verificando visitas sincronizadas...');
    
    const { data: visitasSincronizadas, error: errorSincronizadas } = await supabase
      .from('visitas')
      .select('*')
      .ilike('observaciones', '%entradasalida%')
      .order('created_at', { ascending: false });

    if (errorSincronizadas) {
      console.error('❌ Error obteniendo visitas sincronizadas:', errorSincronizadas);
      return;
    }

    console.log(`📊 Visitas sincronizadas desde entradasalida: ${visitasSincronizadas?.length || 0}`);

    if (visitasSincronizadas && visitasSincronizadas.length > 0) {
      console.log('\n📊 Muestra de visitas sincronizadas:');
      visitasSincronizadas.slice(0, 3).forEach((visita, index) => {
        console.log(`\n   Sincronizada ${index + 1}:`);
        console.log(`     ID: ${visita.id}`);
        console.log(`     Nombre: ${visita.nombre_visitante}`);
        console.log(`     Documento: ${visita.documento_visitante}`);
        console.log(`     Estado: ${visita.estado}`);
        console.log(`     Observaciones: ${visita.observaciones}`);
      });
    }

    // 6. Verificar distribución por estado
    console.log('\n6️⃣ Distribución por estado:');
    
    const estados = {};
    visitasDirectas?.forEach(visita => {
      const estado = visita.estado || 'SIN_ESTADO';
      if (!estados[estado]) {
        estados[estado] = 0;
      }
      estados[estado]++;
    });

    Object.entries(estados).forEach(([estado, count]) => {
      console.log(`   ${estado}: ${count} visitas`);
    });

    // 7. Verificar distribución por fecha
    console.log('\n7️⃣ Distribución por fecha:');
    
    const fechas = {};
    visitasDirectas?.forEach(visita => {
      const fecha = visita.fecha_visita || 'SIN_FECHA';
      if (!fechas[fecha]) {
        fechas[fecha] = 0;
      }
      fechas[fecha]++;
    });

    Object.entries(fechas).forEach(([fecha, count]) => {
      console.log(`   ${fecha}: ${count} visitas`);
    });

    // 8. Verificar documentos únicos
    console.log('\n8️⃣ Documentos únicos:');
    
    const documentos = [...new Set(visitasDirectas?.map(v => v.documento_visitante).filter(doc => doc && doc.trim() !== '') || [])];
    console.log(`📊 Total documentos únicos: ${documentos.length}`);
    
    if (documentos.length > 0) {
      console.log('📊 Documentos encontrados:');
      documentos.slice(0, 10).forEach((doc, index) => {
        console.log(`   ${index + 1}. ${doc}`);
      });
      
      if (documentos.length > 10) {
        console.log(`   ... y ${documentos.length - 10} más`);
      }
    }

    console.log('\n✅ Prueba de API completada');
    console.log('\n📋 RESUMEN:');
    console.log(`   - Total visitas: ${visitasDirectas?.length || 0}`);
    console.log(`   - Visitas sincronizadas: ${visitasSincronizadas?.length || 0}`);
    console.log(`   - Documentos únicos: ${documentos.length}`);
    console.log(`   - Estados: ${Object.keys(estados).length}`);
    console.log(`   - Fechas: ${Object.keys(fechas).length}`);

  } catch (error) {
    console.error('❌ Error en prueba de API:', error);
  }
}

// Exportar función
module.exports = {
  probarApiVisitas
};

// Si se ejecuta directamente
if (require.main === module) {
  probarApiVisitas();
}
