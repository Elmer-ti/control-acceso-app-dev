/**
 * Migración: Cambiar estado 'programada' a 'activa' en visitas
 * 
 * Este script actualiza todas las visitas que tienen estado 'programada'
 * cambiándolo a 'activa', ya que 'programada' no es un estado válido
 * según las reglas de negocio.
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Variables de entorno no configuradas');
  console.error('Se requieren NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrarVisitasProgramada() {
  console.log('🔄 Iniciando migración de estado "programada" a "activa"...\n');

  try {
    // 1. Contar visitas con estado 'programada'
    console.log('1️⃣ Contando visitas con estado "programada"...');
    const { data: visitasProgramada, error: errorCount } = await supabase
      .from('visitas')
      .select('id, estado')
      .eq('estado', 'programada');

    if (errorCount) {
      console.error('❌ Error al contar visitas:', errorCount);
      return;
    }

    const totalVisitas = visitasProgramada?.length || 0;
    console.log(`📊 Total de visitas con estado "programada": ${totalVisitas}\n`);

    if (totalVisitas === 0) {
      console.log('✅ No hay visitas con estado "programada" para migrar');
      return;
    }

    // 2. Actualizar visitas
    console.log('2️⃣ Actualizando visitas de "programada" a "activa"...');
    const { data: visitasActualizadas, error: errorUpdate } = await supabase
      .from('visitas')
      .update({ 
        estado: 'activa',
        updated_at: new Date().toISOString()
      })
      .eq('estado', 'programada')
      .select('id');

    if (errorUpdate) {
      console.error('❌ Error al actualizar visitas:', errorUpdate);
      return;
    }

    const actualizadas = visitasActualizadas?.length || 0;
    console.log(`✅ Visitas actualizadas: ${actualizadas}\n`);

    // 3. Verificar que no quedaron visitas con estado 'programada'
    console.log('3️⃣ Verificando migración...');
    const { data: visitasRestantes, error: errorVerify } = await supabase
      .from('visitas')
      .select('id')
      .eq('estado', 'programada');

    if (errorVerify) {
      console.error('❌ Error al verificar visitas:', errorVerify);
      return;
    }

    const restantes = visitasRestantes?.length || 0;
    
    if (restantes === 0) {
      console.log('✅ Migración completada exitosamente');
      console.log(`📊 Resumen: ${actualizadas} visitas migradas de "programada" a "activa"`);
    } else {
      console.log(`⚠️  Advertencia: Quedaron ${restantes} visitas con estado "programada"`);
    }

    // 4. Mostrar estadísticas finales
    console.log('\n📊 Estadísticas de estados de visitas:');
    const { data: stats, error: errorStats } = await supabase
      .from('visitas')
      .select('estado');

    if (!errorStats && stats) {
      const estados = {};
      stats.forEach(v => {
        estados[v.estado] = (estados[v.estado] || 0) + 1;
      });

      Object.entries(estados).forEach(([estado, count]) => {
        console.log(`   ${estado}: ${count}`);
      });
    }

  } catch (error) {
    console.error('❌ Error durante la migración:', error);
  }
}

// Ejecutar migración
migrarVisitasProgramada()
  .then(() => {
    console.log('\n✅ Proceso de migración finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });


