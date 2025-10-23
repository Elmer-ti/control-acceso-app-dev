/**
 * Script para verificar específicamente cómo el heatmap procesa los datos de visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');
const fetch = require('node-fetch');

// Configuración de Supabase (reemplazar con tus valores)
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-service-role-key';

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project') || supabaseKey.includes('your-service-role-key')) {
  console.error('❌ Por favor configura las variables de Supabase en el script');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarDatosVisitasHeatmap() {
  console.log('🔍 VERIFICANDO DATOS DE VISITAS EN EL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Verificar estructura de la tabla visitas
    console.log('1️⃣ Verificando estructura de la tabla visitas...');
    await verificarEstructuraVisitas();

    // 2. Verificar datos de visitas
    console.log('\n2️⃣ Verificando datos de visitas...');
    await verificarDatosVisitas();

    // 3. Probar la API del heatmap
    console.log('\n3️⃣ Probando la API del heatmap...');
    await probarAPIHeatmap();

    // 4. Comparar datos
    console.log('\n4️⃣ Comparando datos...');
    await compararDatos();

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error en la verificación:', error);
  }
}

async function verificarEstructuraVisitas() {
  try {
    // Obtener un registro de ejemplo para ver la estructura
    const { data: visitaEjemplo, error: errorEjemplo } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorEjemplo) {
      console.error('❌ Error obteniendo ejemplo de visita:', errorEjemplo);
      return;
    }

    if (visitaEjemplo && visitaEjemplo.length > 0) {
      console.log('📋 Estructura de la tabla visitas:');
      const campos = Object.keys(visitaEjemplo[0]);
      campos.forEach(campo => {
        const valor = visitaEjemplo[0][campo];
        const tipo = typeof valor;
        console.log(`   - ${campo}: ${tipo} (${valor})`);
      });
    } else {
      console.log('⚠️ No hay datos en la tabla visitas');
    }

  } catch (error) {
    console.error('❌ Error verificando estructura de visitas:', error);
  }
}

async function verificarDatosVisitas() {
  try {
    // Obtener todas las visitas
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .order('created_at', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Total de visitas: ${visitas?.length || 0}`);

    if (visitas && visitas.length > 0) {
      console.log('\n📋 Muestra de visitas:');
      visitas.slice(0, 5).forEach((visita, index) => {
        console.log(`   ${index + 1}. ID: ${visita.id}`);
        console.log(`      - Nombre: ${visita.nombre_visitante || visita.nombre_completo || 'N/A'}`);
        console.log(`      - Documento: ${visita.documento_visitante || visita.documento || 'N/A'}`);
        console.log(`      - Fecha: ${visita.fecha_visita || visita.fecha_entrada || 'N/A'}`);
        console.log(`      - Hora: ${visita.hora_entrada || 'N/A'}`);
        console.log(`      - Estado: ${visita.estado || 'N/A'}`);
        console.log(`      - Observaciones: ${visita.observaciones || 'N/A'}`);
        console.log('');
      });

      // Verificar campos específicos
      const visitasConDocumento = visitas.filter(v => v.documento_visitante || v.documento);
      const visitasConFecha = visitas.filter(v => v.fecha_visita || v.fecha_entrada);
      const visitasActivas = visitas.filter(v => v.estado === 'activa' || v.estado === 'completada');

      console.log('📊 Estadísticas de visitas:');
      console.log(`   - Con documento: ${visitasConDocumento.length}`);
      console.log(`   - Con fecha: ${visitasConFecha.length}`);
      console.log(`   - Activas/completadas: ${visitasActivas.length}`);
    }

  } catch (error) {
    console.error('❌ Error verificando datos de visitas:', error);
  }
}

async function probarAPIHeatmap() {
  try {
    console.log('🔍 Llamando a la API del heatmap...');
    
    const response = await fetch('http://localhost:3000/api/heatmap?days=7', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

    if (!response.ok) {
      console.error(`❌ Error HTTP: ${response.status} ${response.statusText}`);
      console.log('💡 Asegúrate de que el servidor esté ejecutándose (npm run dev)');
      return;
    }

    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ Error en la respuesta de la API:', data.error);
      return;
    }

    console.log('✅ API del heatmap respondió correctamente');

    const meta = data.meta || {};
    console.log('\n📊 Datos del heatmap:');
    console.log(`   - Accesos entradasalida: ${meta.accesosEntradaSalida || 0}`);
    console.log(`   - Visitas: ${meta.visitas || 0}`);
    console.log(`   - Entregas: ${meta.entregasServicios || 0}`);
    console.log(`   - Total combinado: ${meta.totalAccesos || 0}`);

    // Verificar si hay datos de visitas en el heatmap
    const heatMapData = data.data || [];
    const celdasConVisitas = heatMapData.filter(celda => 
      celda.detalles && celda.detalles.visita > 0
    );

    console.log(`\n📊 Celdas con visitas en el heatmap: ${celdasConVisitas.length}`);
    
    if (celdasConVisitas.length > 0) {
      console.log('\n🎯 Actividad de visitas detectada:');
      celdasConVisitas.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.detalles.visita} visitas`);
      });
    } else {
      console.log('⚠️ No se detectaron visitas en el heatmap');
    }

  } catch (error) {
    console.error('❌ Error probando API del heatmap:', error.message);
  }
}

async function compararDatos() {
  try {
    // Obtener datos de visitas directamente
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, estado, observaciones')
      .in('estado', ['completada', 'activa']);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas para comparación:', errorVisitas);
      return;
    }

    console.log(`📊 Visitas activas/completadas: ${visitas?.length || 0}`);

    // Simular el procesamiento del heatmap
    const visitasProcesadas = (visitas || []).map(visita => {
      return {
        id: visita.id,
        rut: visita.documento_visitante,
        fecha: `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`,
        i_o: 'ENTRADA',
        tipo: 'visita',
        nombre: visita.nombre_visitante,
        fecha_original: `${visita.fecha_visita}T${visita.hora_entrada || '00:00:00'}`,
        sincronizado: visita.observaciones === 'Sincronizado desde entradasalida'
      };
    });

    console.log(`📊 Visitas procesadas: ${visitasProcesadas.length}`);

    // Verificar fechas válidas
    const visitasConFechasValidas = visitasProcesadas.filter(visita => {
      try {
        const fecha = new Date(visita.fecha_original);
        return !isNaN(fecha.getTime());
      } catch (error) {
        return false;
      }
    });

    console.log(`📊 Visitas con fechas válidas: ${visitasConFechasValidas.length}`);

    if (visitasConFechasValidas.length > 0) {
      console.log('\n📋 Muestra de visitas procesadas:');
      visitasConFechasValidas.slice(0, 3).forEach((visita, index) => {
        console.log(`   ${index + 1}. RUT: ${visita.rut}, Fecha: ${visita.fecha_original}, Nombre: ${visita.nombre}`);
      });
    }

  } catch (error) {
    console.error('❌ Error comparando datos:', error);
  }
}

// Ejecutar verificación
verificarDatosVisitasHeatmap();
