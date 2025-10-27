/**
 * Script para sincronizar manualmente entradasalida con visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarManualmente() {
  console.log('🔄 Sincronizando manualmente entradasalida con visitas...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .not('rut', 'is', null)
      .neq('rut', '');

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

    // 3. Identificar RUTs que necesitan sincronización
    console.log('\n3️⃣ Identificando RUTs para sincronización...');
    
    const rutsExistentes = new Set(visitasExistentes?.map(v => v.documento_visitante) || []);
    const rutsParaSincronizar = entradasalidaData.filter(registro => 
      registro.rut && 
      registro.rut !== '' && 
      !rutsExistentes.has(registro.rut)
    );

    console.log(`📊 RUTs para sincronizar: ${rutsParaSincronizar.length}`);

    if (rutsParaSincronizar.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización');
      return;
    }

    // 4. Crear visitas para RUTs pendientes
    console.log('\n4️⃣ Creando visitas para RUTs pendientes...');
    
    let visitasCreadas = 0;
    let errores = 0;

    for (const registro of rutsParaSincronizar) {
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
    console.log(`📊 Total procesados: ${rutsParaSincronizar.length}`);

    if (visitasCreadas > 0) {
      console.log('\n🎉 ¡Sincronización completada exitosamente!');
      console.log('📋 Las nuevas visitas ya están disponibles en la tabla visitas');
    } else {
      console.log('\n⚠️  No se crearon nuevas visitas');
    }

  } catch (error) {
    console.error('❌ Error general en sincronización:', error);
  }
}

// Ejecutar sincronización
sincronizarManualmente().catch(console.error);

