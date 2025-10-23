/**
 * Script para sincronización automática de visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarVisitasAutomatico() {
  console.log('🔄 Iniciando sincronización automática de visitas...\n');

  try {
    // 1. Obtener todos los RUTs de entradasalida
    console.log('1️⃣ Obteniendo RUTs de entradasalida...');
    
    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorRuts) {
      console.error('❌ Error obteniendo RUTs:', errorRuts);
      return;
    }

    console.log(`✅ RUTs encontrados en entradasalida: ${rutsEntradasalida?.length || 0}`);

    // 2. Obtener RUTs que ya existen en visitas
    console.log('2️⃣ Verificando RUTs existentes en visitas...');
    
    const { data: rutsExistentes, error: errorExistentes } = await supabase
      .from('visitas')
      .select('documento_visitante');

    if (errorExistentes) {
      console.error('❌ Error obteniendo RUTs existentes:', errorExistentes);
      return;
    }

    const rutsExistentesSet = new Set(rutsExistentes?.map(v => v.documento_visitante) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    console.log(`✅ RUTs únicos para sincronizar: ${rutsUnicos.length}`);

    if (rutsUnicos.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización');
      return;
    }

    // 3. Crear visitas para los RUTs únicos
    console.log('3️⃣ Creando visitas para RUTs únicos...');
    
    const visitasParaCrear = rutsUnicos.map(rut => {
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rut);
      return {
        residente_id: 1,
        nombre_visitante: 'Visitante',
        documento_visitante: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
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

    console.log(`✅ Visitas creadas exitosamente: ${visitasCreadas?.length || 0}`);

    // 4. Verificar sincronización final
    console.log('4️⃣ Verificando sincronización final...');
    
    const { data: rutsFinales, error: errorFinales } = await supabase
      .from('visitas')
      .select('documento_visitante')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorFinales) {
      console.error('❌ Error verificando sincronización final:', errorFinales);
      return;
    }

    const rutsUnicosFinales = [...new Set(rutsFinales?.map(v => v.documento_visitante) || [])];
    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    
    const rutsCoincidentes = rutsUnicosEntradasalida.filter(rut => 
      rutsUnicosFinales.includes(rut)
    );

    const porcentajeSincronizacion = rutsUnicosEntradasalida.length > 0 
      ? Math.round((rutsCoincidentes.length / rutsUnicosEntradasalida.length) * 100)
      : 0;

    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);
    console.log(`📊 RUTs únicos en visitas: ${rutsUnicosFinales.length}`);
    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);
    console.log(`📊 Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

    if (porcentajeSincronizacion === 100) {
      console.log('✅ Sincronización completada al 100%');
    } else {
      console.log(`⚠️  Sincronización incompleta: ${porcentajeSincronizacion}%`);
    }

    console.log('\n✅ Sincronización automática completada');

  } catch (error) {
    console.error('❌ Error en sincronización automática:', error);
  }
}

// Función para verificar el estado de sincronización
async function verificarEstadoSincronizacion() {
  console.log('📊 Verificando estado de sincronización...\n');

  try {
    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: rutsVisitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorRuts || errorVisitas) {
      console.error('❌ Error verificando estado:', errorRuts || errorVisitas);
      return;
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsUnicosVisitas = [...new Set(rutsVisitas?.map(v => v.documento_visitante) || [])];
    
    const rutsCoincidentes = rutsUnicosEntradasalida.filter(rut => 
      rutsUnicosVisitas.includes(rut)
    );

    const rutsPendientes = rutsUnicosEntradasalida.filter(rut => 
      !rutsUnicosVisitas.includes(rut)
    );

    const porcentajeSincronizacion = rutsUnicosEntradasalida.length > 0 
      ? Math.round((rutsCoincidentes.length / rutsUnicosEntradasalida.length) * 100)
      : 0;

    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);
    console.log(`📊 RUTs únicos en visitas: ${rutsUnicosVisitas.length}`);
    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);
    console.log(`📊 Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

    if (rutsPendientes.length > 0) {
      console.log('\n⚠️  RUTs pendientes de sincronización:');
      rutsPendientes.forEach((rut, index) => {
        console.log(`   ${index + 1}. ${rut}`);
      });
    }

    return {
      rutsEntradasalida: rutsUnicosEntradasalida.length,
      rutsVisitas: rutsUnicosVisitas.length,
      rutsCoincidentes: rutsCoincidentes.length,
      rutsPendientes: rutsPendientes.length,
      porcentajeSincronizacion
    };

  } catch (error) {
    console.error('❌ Error verificando estado:', error);
    return null;
  }
}

// Función para ejecutar sincronización periódica
async function sincronizacionPeriodica(intervaloMinutos = 5) {
  console.log(`🔄 Iniciando sincronización periódica cada ${intervaloMinutos} minutos...\n`);

  const ejecutarSincronizacion = async () => {
    console.log(`\n⏰ ${new Date().toLocaleString()} - Ejecutando sincronización...`);
    
    const estado = await verificarEstadoSincronizacion();
    
    if (estado && estado.rutsPendientes > 0) {
      console.log(`🔄 Sincronizando ${estado.rutsPendientes} RUTs pendientes...`);
      await sincronizarVisitasAutomatico();
    } else {
      console.log('✅ No hay RUTs pendientes de sincronización');
    }
  };

  // Ejecutar inmediatamente
  await ejecutarSincronizacion();

  // Programar ejecución periódica
  setInterval(ejecutarSincronizacion, intervaloMinutos * 60 * 1000);
}

// Exportar funciones
module.exports = {
  sincronizarVisitasAutomatico,
  verificarEstadoSincronizacion,
  sincronizacionPeriodica
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--periodica')) {
    const intervalo = parseInt(args[args.indexOf('--periodica') + 1]) || 5;
    sincronizacionPeriodica(intervalo);
  } else if (args.includes('--estado')) {
    verificarEstadoSincronizacion();
  } else {
    sincronizarVisitasAutomatico();
  }
}
