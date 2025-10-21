/**
 * Script para ejecutar la sincronización de visitas y entregas desde entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function ejecutarSincronizacionVisitasEntregas() {
  console.log('🔄 Ejecutando sincronización de visitas y entregas desde entradasalida...\n');

  try {
    // PASO 1: Obtener RUTs únicos de entradasalida
    console.log('📊 PASO 1: Obteniendo RUTs de entradasalida...');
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
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);
    console.log('📋 RUTs encontrados:', rutsUnicos);

    // PASO 2: Sincronizar VISITAS
    console.log('\n🔄 PASO 2: Sincronizando VISITAS...');
    
    // Verificar visitas existentes
    const { data: visitasExistentes, error: errorVisitasExistentes } = await supabase
      .from('visitas')
      .select('documento_visitante')
      .in('documento_visitante', rutsUnicos);

    if (errorVisitasExistentes) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitasExistentes);
      return;
    }

    const rutsVisitasExistentes = visitasExistentes?.map(v => v.documento_visitante) || [];
    const rutsPendientesVisitas = rutsUnicos.filter(rut => !rutsVisitasExistentes.includes(rut));
    
    console.log(`🔄 RUTs pendientes para visitas: ${rutsPendientesVisitas.length}`);
    
    if (rutsPendientesVisitas.length > 0) {
      const visitasParaCrear = rutsPendientesVisitas.map(rut => {
        const entradaOriginal = entradasalida?.find(e => e.rut === rut);
        return {
          residente_id: 1, // ID temporal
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

      const { data: visitasCreadas, error: errorCreacionVisitas } = await supabase
        .from('visitas')
        .insert(visitasParaCrear)
        .select();

      if (errorCreacionVisitas) {
        console.error('❌ Error creando visitas:', errorCreacionVisitas);
      } else {
        console.log(`✅ Visitas creadas exitosamente: ${visitasCreadas?.length || 0}`);
      }
    } else {
      console.log('✅ No hay visitas pendientes de sincronización');
    }

    // PASO 3: Sincronizar ENTREGAS
    console.log('\n🔄 PASO 3: Sincronizando ENTREGAS...');
    
    // Verificar entregas existentes
    const { data: entregasExistentes, error: errorEntregasExistentes } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorEntregasExistentes) {
      console.error('❌ Error obteniendo entregas existentes:', errorEntregasExistentes);
      return;
    }

    const rutsEntregasExistentes = entregasExistentes?.map(e => e.documento) || [];
    const rutsPendientesEntregas = rutsUnicos.filter(rut => !rutsEntregasExistentes.includes(rut));
    
    console.log(`🔄 RUTs pendientes para entregas: ${rutsPendientesEntregas.length}`);
    
    if (rutsPendientesEntregas.length > 0) {
      const entregasParaCrear = rutsPendientesEntregas.map(rut => {
        const entradaOriginal = entradasalida?.find(e => e.rut === rut);
        return {
          nombre_completo: 'Visitante',
          documento: rut,
          tipo_documento: 'RUN',
          telefono: '',
          email: '',
          empresa: 'Sin especificar',
          motivo_visita: 'Sincronizado desde entradasalida',
          ubicacion_destino: 'Sin especificar',
          fecha_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
          estado: 'activa',
          observaciones: 'Sincronizado desde entradasalida',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      });

      const { data: entregasCreadas, error: errorCreacionEntregas } = await supabase
        .from('entregas_servicios')
        .insert(entregasParaCrear)
        .select();

      if (errorCreacionEntregas) {
        console.error('❌ Error creando entregas:', errorCreacionEntregas);
      } else {
        console.log(`✅ Entregas creadas exitosamente: ${entregasCreadas?.length || 0}`);
      }
    } else {
      console.log('✅ No hay entregas pendientes de sincronización');
    }

    // PASO 4: Estadísticas finales
    console.log('\n📈 ESTADÍSTICAS FINALES:');
    console.log(`   • RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   • Visitas ya sincronizadas: ${rutsVisitasExistentes.length}`);
    console.log(`   • Visitas creadas: ${rutsPendientesVisitas.length}`);
    console.log(`   • Entregas ya sincronizadas: ${rutsEntregasExistentes.length}`);
    console.log(`   • Entregas creadas: ${rutsPendientesEntregas.length}`);

    console.log('\n✅ Sincronización completada exitosamente');
    console.log('💡 Los registros creados necesitan ser editados para completar su información');

  } catch (error) {
    console.error('❌ Error durante la sincronización:', error);
  }
}

// Ejecutar la sincronización
ejecutarSincronizacionVisitasEntregas();
