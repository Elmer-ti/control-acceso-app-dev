/**
 * Script para probar que la tabla de visitas muestre todos los datos
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function probarTablaVisitas() {
  console.log('🧪 Probando tabla de visitas...\n');

  try {
    // 1. Obtener todas las visitas como lo haría la API
    console.log('1️⃣ Obteniendo todas las visitas...');
    
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .order('fecha_visita', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Total visitas: ${visitas?.length || 0}`);

    // 2. Simular la carga con paginación (como lo hace el frontend)
    console.log('\n2️⃣ Simulando carga con paginación...');
    
    const page = 1;
    const limit = 50; // Como configuramos en el frontend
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

    // 3. Calcular estadísticas como lo hace el frontend
    console.log('\n3️⃣ Calculando estadísticas...');
    
    const stats = {
      total: visitasPaginadas?.length || 0,
      activas: visitasPaginadas?.filter(v => v.estado === 'activa').length || 0,
      completadas: visitasPaginadas?.filter(v => v.estado === 'completada').length || 0,
      canceladas: visitasPaginadas?.filter(v => v.estado === 'cancelada').length || 0,
      sincronizadas: visitasPaginadas?.filter(v => v.observaciones?.includes('entradasalida')).length || 0,
      manuales: visitasPaginadas?.filter(v => !v.observaciones?.includes('entradasalida')).length || 0,
    };

    console.log('📊 Estadísticas:');
    console.log(`   - Total: ${stats.total}`);
    console.log(`   - Activas: ${stats.activas}`);
    console.log(`   - Completadas: ${stats.completadas}`);
    console.log(`   - Canceladas: ${stats.canceladas}`);
    console.log(`   - Sincronizadas: ${stats.sincronizadas}`);
    console.log(`   - Manuales: ${stats.manuales}`);

    // 4. Mostrar muestra de datos como se verían en la tabla
    console.log('\n4️⃣ Muestra de datos para la tabla:');
    
    if (visitasPaginadas && visitasPaginadas.length > 0) {
      visitasPaginadas.slice(0, 5).forEach((visita, index) => {
        console.log(`\n   Fila ${index + 1}:`);
        console.log(`     Nombre: ${visita.nombre_visitante}`);
        console.log(`     Documento: ${visita.documento_visitante} (${visita.tipo_documento || 'RUN'})`);
        console.log(`     Departamento: ${visita.departamento_visita || '-'}`);
        console.log(`     Vehículo: ${visita.ingreso_vehiculo ? 'Sí' : 'No'} ${visita.vehiculo_placa ? `(${visita.vehiculo_placa})` : ''}`);
        console.log(`     Fecha: ${visita.fecha_visita}`);
        console.log(`     Hora entrada: ${visita.hora_entrada || 'No registrada'}`);
        console.log(`     Hora salida: ${visita.hora_salida || 'No registrada'}`);
        console.log(`     Estado: ${visita.estado}`);
        console.log(`     Origen: ${visita.observaciones?.includes('entradasalida') ? 'Sincronizado' : 'Manual'}`);
        console.log(`     Observaciones: ${visita.observaciones || 'Sin observaciones'}`);
      });
    }

    // 5. Verificar que todos los datos de entradasalida están presentes
    console.log('\n5️⃣ Verificando datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo entradasalida:', errorEntradasalida);
      return;
    }

    const rutsEntradasalida = [...new Set(entradasalidaData?.map(e => e.rut) || [])];
    const documentosVisitas = [...new Set(visitasPaginadas?.map(v => v.documento_visitante) || [])];

    console.log(`📊 RUTs en entradasalida: ${rutsEntradasalida.length}`);
    console.log(`📊 Documentos en visitas: ${documentosVisitas.length}`);

    const rutsFaltantes = rutsEntradasalida.filter(rut => 
      !documentosVisitas.includes(rut)
    );

    if (rutsFaltantes.length === 0) {
      console.log('✅ Todos los RUTs de entradasalida están en visitas');
    } else {
      console.log('⚠️  RUTs faltantes en visitas:');
      rutsFaltantes.forEach(rut => {
        console.log(`   ${rut}`);
      });
    }

    // 6. Verificar distribución por fecha
    console.log('\n6️⃣ Distribución por fecha:');
    
    const fechas = {};
    visitasPaginadas?.forEach(visita => {
      const fecha = visita.fecha_visita || 'SIN_FECHA';
      if (!fechas[fecha]) {
        fechas[fecha] = 0;
      }
      fechas[fecha]++;
    });

    Object.entries(fechas).forEach(([fecha, count]) => {
      console.log(`   ${fecha}: ${count} visitas`);
    });

    // 7. Verificar distribución por estado
    console.log('\n7️⃣ Distribución por estado:');
    
    const estados = {};
    visitasPaginadas?.forEach(visita => {
      const estado = visita.estado || 'SIN_ESTADO';
      if (!estados[estado]) {
        estados[estado] = 0;
      }
      estados[estado]++;
    });

    Object.entries(estados).forEach(([estado, count]) => {
      console.log(`   ${estado}: ${count} visitas`);
    });

    console.log('\n✅ Prueba de tabla completada');
    console.log('\n📋 RESUMEN:');
    console.log(`   - Total visitas cargadas: ${visitasPaginadas?.length || 0}`);
    console.log(`   - Visitas sincronizadas: ${stats.sincronizadas}`);
    console.log(`   - Visitas manuales: ${stats.manuales}`);
    console.log(`   - Sincronización con entradasalida: ${rutsFaltantes.length === 0 ? '✅ Completa' : '⚠️  Parcial'}`);
    console.log(`   - Estados únicos: ${Object.keys(estados).length}`);
    console.log(`   - Fechas únicas: ${Object.keys(fechas).length}`);

  } catch (error) {
    console.error('❌ Error en prueba de tabla:', error);
  }
}

// Exportar función
module.exports = {
  probarTablaVisitas
};

// Si se ejecuta directamente
if (require.main === module) {
  probarTablaVisitas();
}
