/**
 * Script simple para verificar datos de visitas en el heatmap
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase (reemplazar con tus valores)
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-service-role-key';

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project') || supabaseKey.includes('your-service-role-key')) {
  console.error('❌ Por favor configura las variables de Supabase en el script');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarVisitasSimple() {
  console.log('🔍 VERIFICANDO DATOS DE VISITAS EN EL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Verificar estructura de la tabla visitas
    console.log('1️⃣ Verificando estructura de la tabla visitas...');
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
    }

    // 2. Verificar datos de visitas
    console.log('\n2️⃣ Verificando datos de visitas...');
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

    // 3. Simular el procesamiento del heatmap
    console.log('\n3️⃣ Simulando procesamiento del heatmap...');
    const visitasActivas = visitas?.filter(v => v.estado === 'activa' || v.estado === 'completada') || [];
    
    const visitasProcesadas = visitasActivas.map(visita => {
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

    // 4. Verificar problemas específicos
    console.log('\n4️⃣ Verificando problemas específicos...');
    
    const visitasSinDocumento = visitasActivas.filter(v => !v.documento_visitante && !v.documento);
    const visitasSinFecha = visitasActivas.filter(v => !v.fecha_visita && !v.fecha_entrada);
    const visitasConFechasInvalidas = visitasProcesadas.filter(visita => {
      try {
        const fecha = new Date(visita.fecha_original);
        return isNaN(fecha.getTime());
      } catch (error) {
        return true;
      }
    });

    if (visitasSinDocumento.length > 0) {
      console.log(`⚠️ Visitas sin documento: ${visitasSinDocumento.length}`);
    }
    
    if (visitasSinFecha.length > 0) {
      console.log(`⚠️ Visitas sin fecha: ${visitasSinFecha.length}`);
    }
    
    if (visitasConFechasInvalidas.length > 0) {
      console.log(`⚠️ Visitas con fechas inválidas: ${visitasConFechasInvalidas.length}`);
    }

    if (visitasSinDocumento.length === 0 && visitasSinFecha.length === 0 && visitasConFechasInvalidas.length === 0) {
      console.log('✅ No se encontraron problemas en los datos de visitas');
    }

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error en la verificación:', error);
  }
}

// Ejecutar verificación
verificarVisitasSimple();
