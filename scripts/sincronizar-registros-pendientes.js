/**
 * Script para sincronizar todos los registros pendientes de entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarRegistrosPendientes() {
  console.log('🔄 Sincronizando registros pendientes de entradasalida...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('id', { ascending: true });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Total registros en entradasalida: ${entradasalidaData?.length || 0}`);

    if (!entradasalidaData || entradasalidaData.length === 0) {
      console.log('⚠️  No hay datos en entradasalida para sincronizar');
      return;
    }

    // 2. Obtener visitas existentes
    console.log('\n2️⃣ Obteniendo visitas existentes...');
    
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante, observaciones');

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    console.log(`📊 Total visitas existentes: ${visitasExistentes?.length || 0}`);

    // 3. Identificar registros que necesitan sincronización
    console.log('\n3️⃣ Identificando registros para sincronización...');
    
    const rutsExistentes = new Set(visitasExistentes?.map(v => v.documento_visitante) || []);
    
    // Filtrar registros que no tienen visita correspondiente
    const registrosParaSincronizar = entradasalidaData.filter(registro => 
      registro.rut && 
      registro.rut !== '' && 
      !rutsExistentes.has(registro.rut)
    );

    console.log(`📊 Registros para sincronizar: ${registrosParaSincronizar.length}`);

    if (registrosParaSincronizar.length === 0) {
      console.log('✅ No hay registros pendientes de sincronización');
      return;
    }

    // Mostrar algunos registros que se van a sincronizar
    console.log('\n📋 Muestra de registros a sincronizar:');
    registrosParaSincronizar.slice(0, 5).forEach((registro, index) => {
      console.log(`   ${index + 1}. ID: ${registro.id}, RUT: ${registro.rut}, Fecha: ${registro.fecha}, Tipo: ${registro.i_o}`);
    });

    if (registrosParaSincronizar.length > 5) {
      console.log(`   ... y ${registrosParaSincronizar.length - 5} más`);
    }

    // 4. Crear visitas para registros pendientes
    console.log('\n4️⃣ Creando visitas para registros pendientes...');
    
    let visitasCreadas = 0;
    let errores = 0;

    for (const registro of registrosParaSincronizar) {
      try {
        const fechaParseada = new Date(registro.fecha);
        const fechaVisita = fechaParseada.toISOString().split('T')[0];
        const horaEntrada = fechaParseada.toTimeString().split(' ')[0].substring(0, 5);
        
        const estadoVisita = registro.i_o === 'ENTRADA' ? 'activa' : 'completada';
        
        const visitaData = {
          residente_id: 1,
          nombre_visitante: 'Visitante',
          documento_visitante: registro.rut,
          tipo_documento: 'RUN',
          telefono_visitante: '',
          fecha_visita: fechaVisita,
          hora_entrada: estadoVisita === 'activa' ? horaEntrada : null,
          hora_salida: estadoVisita === 'completada' ? horaEntrada : null,
          estado: estadoVisita,
          observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };

        const { data: visitaCreada, error: errorCrearVisita } = await supabase
          .from('visitas')
          .insert([visitaData])
          .select();

        if (errorCrearVisita) {
          console.error(`❌ Error creando visita para RUT ${registro.rut}:`, errorCrearVisita);
          errores++;
        } else {
          console.log(`✅ Visita creada para RUT ${registro.rut}: ID ${visitaCreada[0].id}`);
          visitasCreadas++;
        }
      } catch (error) {
        console.error(`❌ Error procesando RUT ${registro.rut}:`, error);
        errores++;
      }
    }

    // 5. Resumen de sincronización
    console.log('\n5️⃣ Resumen de sincronización:');
    console.log(`📊 Visitas creadas: ${visitasCreadas}`);
    console.log(`📊 Errores: ${errores}`);
    console.log(`📊 Total procesados: ${registrosParaSincronizar.length}`);

    if (visitasCreadas > 0) {
      console.log('\n🎉 ¡Sincronización completada exitosamente!');
      console.log('📋 Las nuevas visitas ya están disponibles en la tabla visitas');
      console.log('🔄 Ahora deberías ver los datos actualizados en el frontend');
    } else {
      console.log('\n⚠️  No se crearon nuevas visitas');
    }

    // 6. Verificar estado final
    console.log('\n6️⃣ Verificando estado final...');
    
    const { count: countFinalEntradasalida } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true });
    
    const { count: countFinalVisitas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true });
    
    console.log(`📊 Estado final:`);
    console.log(`   - entradasalida: ${countFinalEntradasalida} registros`);
    console.log(`   - visitas: ${countFinalVisitas} registros`);

  } catch (error) {
    console.error('❌ Error general en sincronización:', error);
  }
}

// Ejecutar sincronización
sincronizarRegistrosPendientes().catch(console.error);

