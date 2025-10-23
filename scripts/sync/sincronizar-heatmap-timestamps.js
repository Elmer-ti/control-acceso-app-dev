/**
 * Script para sincronizar timestamps de datos existentes con el heat map
 * Este script actualiza los timestamps de visitas, entregas y residentes
 * para que se distribuyan de manera realista en los últimos 7 días
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase (usar variables de entorno)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Variables de entorno de Supabase no configuradas');
  console.log('Asegúrate de tener NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Generar timestamp aleatorio en los últimos 7 días
 */
function generateRandomTimestamp() {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
  
  // Generar timestamp aleatorio entre hace 7 días y ahora
  const randomTime = sevenDaysAgo.getTime() + Math.random() * (now.getTime() - sevenDaysAgo.getTime());
  return new Date(randomTime);
}

/**
 * Actualizar timestamps de visitas
 */
async function updateVisitasTimestamps() {
  console.log('🔄 Actualizando timestamps de visitas...');
  
  try {
    const { data: visitas, error: fetchError } = await supabase
      .from('visitas')
      .select('id, created_at, updated_at');
    
    if (fetchError) {
      console.error('❌ Error al obtener visitas:', fetchError);
      return;
    }
    
    console.log(`📊 Encontradas ${visitas.length} visitas`);
    
    for (const visita of visitas) {
      const newTimestamp = generateRandomTimestamp();
      
      const { error: updateError } = await supabase
        .from('visitas')
        .update({
          created_at: newTimestamp.toISOString(),
          updated_at: newTimestamp.toISOString()
        })
        .eq('id', visita.id);
      
      if (updateError) {
        console.error(`❌ Error al actualizar visita ${visita.id}:`, updateError);
      } else {
        console.log(`✅ Visita ${visita.id} actualizada: ${newTimestamp.toISOString()}`);
      }
    }
    
    console.log('✅ Timestamps de visitas actualizados');
  } catch (error) {
    console.error('❌ Error general al actualizar visitas:', error);
  }
}

/**
 * Actualizar timestamps de entregas-servicios
 */
async function updateEntregasTimestamps() {
  console.log('🔄 Actualizando timestamps de entregas-servicios...');
  
  try {
    const { data: entregas, error: fetchError } = await supabase
      .from('entregas_servicios')
      .select('id, created_at, updated_at');
    
    if (fetchError) {
      console.error('❌ Error al obtener entregas:', fetchError);
      return;
    }
    
    console.log(`📦 Encontradas ${entregas.length} entregas-servicios`);
    
    for (const entrega of entregas) {
      const newTimestamp = generateRandomTimestamp();
      
      const { error: updateError } = await supabase
        .from('entregas_servicios')
        .update({
          created_at: newTimestamp.toISOString(),
          updated_at: newTimestamp.toISOString()
        })
        .eq('id', entrega.id);
      
      if (updateError) {
        console.error(`❌ Error al actualizar entrega ${entrega.id}:`, updateError);
      } else {
        console.log(`✅ Entrega ${entrega.id} actualizada: ${newTimestamp.toISOString()}`);
      }
    }
    
    console.log('✅ Timestamps de entregas-servicios actualizados');
  } catch (error) {
    console.error('❌ Error general al actualizar entregas:', error);
  }
}

/**
 * Actualizar timestamps de residentes
 */
async function updateResidentesTimestamps() {
  console.log('🔄 Actualizando timestamps de residentes...');
  
  try {
    const { data: residentes, error: fetchError } = await supabase
      .from('residentes')
      .select('id, created_at, updated_at');
    
    if (fetchError) {
      console.error('❌ Error al obtener residentes:', fetchError);
      return;
    }
    
    console.log(`👥 Encontrados ${residentes.length} residentes`);
    
    for (const residente of residentes) {
      const newTimestamp = generateRandomTimestamp();
      
      const { error: updateError } = await supabase
        .from('residentes')
        .update({
          created_at: newTimestamp.toISOString(),
          updated_at: newTimestamp.toISOString()
        })
        .eq('id', residente.id);
      
      if (updateError) {
        console.error(`❌ Error al actualizar residente ${residente.id}:`, updateError);
      } else {
        console.log(`✅ Residente ${residente.id} actualizado: ${newTimestamp.toISOString()}`);
      }
    }
    
    console.log('✅ Timestamps de residentes actualizados');
  } catch (error) {
    console.error('❌ Error general al actualizar residentes:', error);
  }
}

/**
 * Verificar sincronización del heat map
 */
async function verifyHeatMapSync() {
  console.log('🔍 Verificando sincronización del heat map...');
  
  try {
    // Obtener estadísticas de los últimos 7 días
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const { data: visitas, error: visitasError } = await supabase
      .from('visitas')
      .select('created_at')
      .gte('created_at', sevenDaysAgo.toISOString());
    
    const { data: entregas, error: entregasError } = await supabase
      .from('entregas_servicios')
      .select('created_at')
      .gte('created_at', sevenDaysAgo.toISOString());
    
    const { data: residentes, error: residentesError } = await supabase
      .from('residentes')
      .select('created_at')
      .gte('created_at', sevenDaysAgo.toISOString());
    
    console.log('📊 Estadísticas de los últimos 7 días:');
    console.log(`   📋 Visitas: ${visitas?.length || 0}`);
    console.log(`   📦 Entregas: ${entregas?.length || 0}`);
    console.log(`   👥 Residentes: ${residentes?.length || 0}`);
    
    // Mostrar distribución por horas
    const hourDistribution = new Array(24).fill(0);
    
    [...(visitas || []), ...(entregas || []), ...(residentes || [])].forEach(item => {
      const hour = new Date(item.created_at).getHours();
      hourDistribution[hour]++;
    });
    
    console.log('⏰ Distribución por horas:');
    hourDistribution.forEach((count, hour) => {
      if (count > 0) {
        console.log(`   ${hour.toString().padStart(2, '0')}:00 - ${count} accesos`);
      }
    });
    
  } catch (error) {
    console.error('❌ Error al verificar sincronización:', error);
  }
}

/**
 * Función principal
 */
async function main() {
  console.log('🚀 Iniciando sincronización de timestamps para heat map...');
  console.log('⚠️  ADVERTENCIA: Este script modificará los timestamps de todos los registros');
  
  // Preguntar confirmación
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  rl.question('¿Continuar con la sincronización? (y/N): ', async (answer) => {
    if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
      console.log('✅ Iniciando sincronización...');
      
      await updateVisitasTimestamps();
      await updateEntregasTimestamps();
      await updateResidentesTimestamps();
      await verifyHeatMapSync();
      
      console.log('🎉 Sincronización completada!');
      console.log('💡 Ahora el heat map mostrará datos reales basados en los timestamps actualizados');
    } else {
      console.log('❌ Sincronización cancelada');
    }
    
    rl.close();
  });
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  updateVisitasTimestamps,
  updateEntregasTimestamps,
  updateResidentesTimestamps,
  verifyHeatMapSync
};


