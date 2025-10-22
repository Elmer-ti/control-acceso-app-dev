/**
 * Script para ejecutar la sincronización completa del heatmap
 * Sistema de Control de Acceso V2
 * Aplica toda la lógica de sincronización existente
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

async function ejecutarSincronizacionHeatmap() {
  console.log('🚀 EJECUTANDO SINCRONIZACIÓN COMPLETA DEL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Verificar estado inicial
    console.log('1️⃣ Verificando estado inicial...');
    await verificarEstadoInicial();

    // 2. Ejecutar sincronización de visitas
    console.log('\n2️⃣ Sincronizando visitas...');
    await sincronizarVisitas();

    // 3. Ejecutar sincronización de entregas
    console.log('\n3️⃣ Sincronizando entregas...');
    await sincronizarEntregas();

    // 4. Ejecutar sincronización de residentes
    console.log('\n4️⃣ Sincronizando residentes...');
    await sincronizarResidentes();

    // 5. Verificar estado final
    console.log('\n5️⃣ Verificando estado final...');
    await verificarEstadoFinal();

    // 6. Probar el heatmap
    console.log('\n6️⃣ Probando el heatmap...');
    await probarHeatmap();

    console.log('\n✅ Sincronización del heatmap completada exitosamente');

  } catch (error) {
    console.error('❌ Error en la sincronización:', error);
  }
}

async function verificarEstadoInicial() {
  try {
    // Obtener RUTs de entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicos.length}`);

    // Verificar visitas existentes
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento')
      .in('documento', rutsUnicos);

    // Verificar entregas existentes
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .in('documento', rutsUnicos);

    // Verificar residentes existentes
    const { data: residentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorVisitas || errorEntregas || errorResidentes) {
      console.error('❌ Error obteniendo datos de sincronización');
      return;
    }

    const documentosVisitas = [...new Set(visitas?.map(v => v.documento) || [])];
    const documentosEntregas = [...new Set(entregas?.map(e => e.documento) || [])];
    const documentosResidentes = [...new Set(residentes?.map(r => r.documento) || [])];

    console.log(`📊 RUTs en visitas: ${documentosVisitas.length}/${rutsUnicos.length} (${Math.round((documentosVisitas.length/rutsUnicos.length)*100)}%)`);
    console.log(`📊 RUTs en entregas: ${documentosEntregas.length}/${rutsUnicos.length} (${Math.round((documentosEntregas.length/rutsUnicos.length)*100)}%)`);
    console.log(`📊 RUTs en residentes: ${documentosResidentes.length}/${rutsUnicos.length} (${Math.round((documentosResidentes.length/rutsUnicos.length)*100)}%)`);

  } catch (error) {
    console.error('❌ Error verificando estado inicial:', error);
  }
}

async function sincronizarVisitas() {
  try {
    // Obtener RUTs de entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];

    // Verificar RUTs existentes en visitas
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    const documentosExistentes = visitasExistentes?.map(v => v.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !documentosExistentes.includes(rut));

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con visitas');
      return;
    }

    // Crear visitas para RUTs pendientes
    const visitasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      const fecha = entradaOriginal?.fecha ? new Date(entradaOriginal.fecha) : new Date();
      
      return {
        residente_id: 1,
        nombre_visitante: 'Visitante',
        documento_visitante: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fecha.toISOString().split('T')[0],
        hora_entrada: fecha.toTimeString().split(' ')[0],
        estado: 'programada',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: visitasCreadas, error: errorCreacion } = await supabase
      .from('visitas')
      .insert(visitasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando visitas:', errorCreacion);
      return;
    }

    console.log(`✅ ${visitasCreadas?.length || 0} visitas creadas`);

  } catch (error) {
    console.error('❌ Error sincronizando visitas:', error);
  }
}

async function sincronizarEntregas() {
  try {
    // Obtener RUTs de entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];

    // Verificar RUTs existentes en entregas
    const { data: entregasExistentes, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas existentes:', errorEntregas);
      return;
    }

    const documentosExistentes = entregasExistentes?.map(e => e.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !documentosExistentes.includes(rut));

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con entregas');
      return;
    }

    // Crear entregas para RUTs pendientes
    const entregasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      const fecha = entradaOriginal?.fecha ? new Date(entradaOriginal.fecha) : new Date();
      
      return {
        nombre_completo: 'Visitante',
        documento: rut,
        tipo_documento: 'RUN',
        telefono: '',
        email: '',
        empresa: 'Sin especificar',
        motivo_visita: 'Sincronizado desde entradasalida',
        ubicacion_destino: 'Sin especificar',
        fecha_entrada: fecha.toISOString().split('T')[0],
        hora_entrada: fecha.toTimeString().split(' ')[0],
        estado: 'activa',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: entregasCreadas, error: errorCreacion } = await supabase
      .from('entregas_servicios')
      .insert(entregasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando entregas:', errorCreacion);
      return;
    }

    console.log(`✅ ${entregasCreadas?.length || 0} entregas creadas`);

  } catch (error) {
    console.error('❌ Error sincronizando entregas:', error);
  }
}

async function sincronizarResidentes() {
  try {
    // Obtener RUTs de entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];

    // Verificar RUTs existentes en residentes
    const { data: residentesExistentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorResidentes) {
      console.error('❌ Error obteniendo residentes existentes:', errorResidentes);
      return;
    }

    const documentosExistentes = residentesExistentes?.map(r => r.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !documentosExistentes.includes(rut));

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con residentes');
      return;
    }

    // Crear residentes para RUTs pendientes
    const residentesParaCrear = rutsPendientes.map(rut => {
      return {
        nombre: 'Residente',
        apellido_paterno: 'Sin',
        apellido_materno: 'Apellido',
        documento: rut,
        tipo_documento: 'RUN',
        estado: 'activo',
        tipo_residente: 'propietario',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: residentesCreados, error: errorCreacion } = await supabase
      .from('residentes')
      .insert(residentesParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando residentes:', errorCreacion);
      return;
    }

    console.log(`✅ ${residentesCreados?.length || 0} residentes creados`);

  } catch (error) {
    console.error('❌ Error sincronizando residentes:', error);
  }
}

async function verificarEstadoFinal() {
  try {
    // Obtener RUTs de entradasalida
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];

    // Verificar sincronización final
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento')
      .in('documento', rutsUnicos);

    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .in('documento', rutsUnicos);

    const { data: residentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorVisitas || errorEntregas || errorResidentes) {
      console.error('❌ Error obteniendo datos de sincronización final');
      return;
    }

    const documentosVisitas = [...new Set(visitas?.map(v => v.documento) || [])];
    const documentosEntregas = [...new Set(entregas?.map(e => e.documento) || [])];
    const documentosResidentes = [...new Set(residentes?.map(r => r.documento) || [])];

    const rutsEnVisitas = rutsUnicos.filter(rut => documentosVisitas.includes(rut));
    const rutsEnEntregas = rutsUnicos.filter(rut => documentosEntregas.includes(rut));
    const rutsEnResidentes = rutsUnicos.filter(rut => documentosResidentes.includes(rut));

    console.log('📊 ESTADO FINAL DE SINCRONIZACIÓN:');
    console.log(`   - RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   - RUTs sincronizados con visitas: ${rutsEnVisitas.length}/${rutsUnicos.length} (${Math.round((rutsEnVisitas.length/rutsUnicos.length)*100)}%)`);
    console.log(`   - RUTs sincronizados con entregas: ${rutsEnEntregas.length}/${rutsUnicos.length} (${Math.round((rutsEnEntregas.length/rutsUnicos.length)*100)}%)`);
    console.log(`   - RUTs sincronizados con residentes: ${rutsEnResidentes.length}/${rutsUnicos.length} (${Math.round((rutsEnResidentes.length/rutsUnicos.length)*100)}%)`);

    const totalSincronizado = Math.min(rutsEnVisitas.length, rutsEnEntregas.length, rutsEnResidentes.length);
    if (totalSincronizado === rutsUnicos.length) {
      console.log('✅ ¡Sincronización completa!');
    } else {
      console.log('⚠️ Aún hay RUTs pendientes de sincronización');
    }

  } catch (error) {
    console.error('❌ Error verificando estado final:', error);
  }
}

async function probarHeatmap() {
  try {
    console.log('🔍 Probando el heatmap...');
    
    // Simular una llamada a la API del heatmap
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

    const heatMapData = data.data || [];
    const stats = data.stats || {};
    const meta = data.meta || {};

    console.log('✅ API del heatmap respondió correctamente');
    console.log(`📊 Total de celdas: ${heatMapData.length}`);
    console.log(`📊 Total de accesos: ${stats.totalAccesos || 0}`);
    console.log(`📊 Accesos entradasalida: ${meta.accesosEntradaSalida || 0}`);
    console.log(`📊 Visitas: ${meta.visitas || 0}`);
    console.log(`📊 Entregas: ${meta.entregasServicios || 0}`);

    const celdasConActividad = heatMapData.filter(celda => celda.activity > 0);
    console.log(`📊 Celdas con actividad: ${celdasConActividad.length}`);

    if (celdasConActividad.length > 0) {
      console.log('\n🎯 Actividad detectada en el heatmap:');
      celdasConActividad.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.activity} accesos`);
      });
    }

  } catch (error) {
    console.error('❌ Error probando el heatmap:', error.message);
    console.log('💡 Posibles soluciones:');
    console.log('   1. Asegúrate de que el servidor esté ejecutándose (npm run dev)');
    console.log('   2. Verifica que la API /api/heatmap esté funcionando');
    console.log('   3. Revisa la configuración de Supabase');
  }
}

// Ejecutar sincronización completa
ejecutarSincronizacionHeatmap();
