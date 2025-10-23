/**
 * Script para aplicar la sincronización completa usando la lógica existente
 * Sistema de Control de Acceso V2
 * Aplica la misma lógica que los scripts SQL existentes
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

async function aplicarSincronizacionCompleta() {
  console.log('🔄 APLICANDO SINCRONIZACIÓN COMPLETA\n');
  console.log('=' .repeat(60));

  try {
    // 1. Obtener todos los RUTs de entradasalida
    console.log('1️⃣ Obteniendo RUTs de entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('created_at', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);

    // 2. Sincronizar con VISITAS (aplicando lógica existente)
    console.log('\n2️⃣ Sincronizando con VISITAS...');
    await sincronizarVisitas(rutsUnicos, entradasalida);

    // 3. Sincronizar con ENTREGAS (aplicando lógica existente)
    console.log('\n3️⃣ Sincronizando con ENTREGAS...');
    await sincronizarEntregas(rutsUnicos, entradasalida);

    // 4. Sincronizar con RESIDENTES (aplicando lógica existente)
    console.log('\n4️⃣ Sincronizando con RESIDENTES...');
    await sincronizarResidentes(rutsUnicos, entradasalida);

    // 5. Verificar sincronización final
    console.log('\n5️⃣ Verificando sincronización final...');
    await verificarSincronizacionFinal(rutsUnicos);

    console.log('\n✅ Sincronización completa aplicada');

  } catch (error) {
    console.error('❌ Error en la sincronización:', error);
  }
}

async function sincronizarVisitas(rutsUnicos, entradasalida) {
  try {
    // Obtener visitas existentes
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

    console.log(`📊 RUTs ya en visitas: ${documentosExistentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con visitas');
      return;
    }

    // Crear visitas para RUTs pendientes (aplicando lógica del SQL)
    const visitasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      const fecha = entradaOriginal?.fecha ? new Date(entradaOriginal.fecha) : new Date();
      
      return {
        residente_id: 1, // ID temporal como en el SQL
        nombre_visitante: 'Visitante', // Como en el SQL
        documento_visitante: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fecha.toISOString().split('T')[0],
        hora_entrada: fecha.toTimeString().split(' ')[0],
        estado: 'programada', // Como en el SQL
        observaciones: 'Sincronizado desde entradasalida', // Como en el SQL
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

async function sincronizarEntregas(rutsUnicos, entradasalida) {
  try {
    // Obtener entregas existentes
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

    console.log(`📊 RUTs ya en entregas: ${documentosExistentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con entregas');
      return;
    }

    // Crear entregas para RUTs pendientes (aplicando lógica del SQL)
    const entregasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      const fecha = entradaOriginal?.fecha ? new Date(entradaOriginal.fecha) : new Date();
      
      return {
        nombre_completo: 'Visitante', // Como en el SQL
        documento: rut,
        tipo_documento: 'RUN',
        telefono: '',
        email: '',
        empresa: 'Sin especificar', // Como en el SQL
        motivo_visita: 'Sincronizado desde entradasalida', // Como en el SQL
        ubicacion_destino: 'Sin especificar', // Como en el SQL
        fecha_entrada: fecha.toISOString().split('T')[0],
        hora_entrada: fecha.toTimeString().split(' ')[0],
        estado: 'activa', // Como en el SQL
        observaciones: 'Sincronizado desde entradasalida', // Como en el SQL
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

async function sincronizarResidentes(rutsUnicos, entradasalida) {
  try {
    // Obtener residentes existentes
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

    console.log(`📊 RUTs ya en residentes: ${documentosExistentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con residentes');
      return;
    }

    // Crear residentes para RUTs pendientes (aplicando lógica del SQL)
    const residentesParaCrear = rutsPendientes.map(rut => {
      return {
        nombre: 'Residente', // Como en el SQL
        apellido_paterno: 'Sin', // Como en el SQL
        apellido_materno: 'Apellido', // Como en el SQL
        documento: rut,
        tipo_documento: 'RUN',
        estado: 'activo', // Como en el SQL
        tipo_residente: 'propietario', // Como en el SQL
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

async function verificarSincronizacionFinal(rutsUnicos) {
  try {
    // Obtener estadísticas finales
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
      console.error('❌ Error obteniendo estadísticas finales');
      return;
    }

    const documentosVisitas = [...new Set(visitas?.map(v => v.documento) || [])];
    const documentosEntregas = [...new Set(entregas?.map(e => e.documento) || [])];
    const documentosResidentes = [...new Set(residentes?.map(r => r.documento) || [])];

    const rutsEnVisitas = rutsUnicos.filter(rut => documentosVisitas.includes(rut));
    const rutsEnEntregas = rutsUnicos.filter(rut => documentosEntregas.includes(rut));
    const rutsEnResidentes = rutsUnicos.filter(rut => documentosResidentes.includes(rut));

    console.log('📊 ESTADÍSTICAS FINALES:');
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
    console.error('❌ Error verificando sincronización final:', error);
  }
}

// Ejecutar sincronización completa
aplicarSincronizacionCompleta();
