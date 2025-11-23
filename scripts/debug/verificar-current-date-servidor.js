/**
 * Script para verificar qué CURRENT_DATE está usando el servidor
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verificarCurrentDate() {
  console.log('\n🔍 VERIFICANDO CURRENT_DATE DEL SERVIDOR\n');
  console.log('='.repeat(60));
  
  // Obtener fecha local
  const hoy = new Date();
  const fechaLocal = hoy.toISOString().split('T')[0];
  const horaLocal = hoy.toLocaleTimeString();
  
  console.log('\n📅 FECHA LOCAL (tu máquina):');
  console.log(`   Fecha: ${fechaLocal}`);
  console.log(`   Hora: ${horaLocal}`);
  console.log(`   Zona horaria: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);
  
  // Intentar obtener CURRENT_DATE del servidor usando una consulta
  console.log('\n📅 FECHA DEL SERVIDOR (Supabase):');
  
  // Obtener una visita reciente para ver su fecha_visita
  const { data: visitaReciente } = await supabase
    .from('visitas')
    .select('fecha_visita, created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  
  if (visitaReciente) {
    console.log(`   Última visita - fecha_visita: ${visitaReciente.fecha_visita}`);
    console.log(`   Última visita - created_at: ${visitaReciente.created_at}`);
    
    // Comparar
    const fechaVisita = visitaReciente.fecha_visita;
    const fechaCreated = new Date(visitaReciente.created_at).toISOString().split('T')[0];
    
    console.log(`\n   Comparación:`);
    console.log(`   fecha_visita en BD: ${fechaVisita}`);
    console.log(`   created_at (convertido): ${fechaCreated}`);
    console.log(`   Fecha local: ${fechaLocal}`);
    
    // Probar la función SQL
    const { data: funcionResult } = await supabase.rpc('get_total_visitas_hoy');
    console.log(`\n   Función get_total_visitas_hoy() retorna: ${funcionResult}`);
    
    // Contar visitas del 18 manualmente
    const { count: count18 } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_visita', '2025-11-18');
    
    console.log(`   Visitas con fecha_visita = '2025-11-18': ${count18}`);
    
    // Contar visitas del 19 manualmente
    const { count: count19 } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_visita', '2025-11-19');
    
    console.log(`   Visitas con fecha_visita = '2025-11-19': ${count19}`);
    
    // DIAGNÓSTICO
    console.log('\n🔍 DIAGNÓSTICO:');
    
    if (funcionResult === 0 && count18 > 0) {
      console.log('   ❌ PROBLEMA: La función retorna 0 pero hay visitas del 18');
      console.log('   💡 CAUSA: CURRENT_DATE en el servidor probablemente es 2025-11-19');
      console.log('   💡 La función busca: WHERE fecha_visita = CURRENT_DATE (2025-11-19)');
      console.log('   💡 Pero las visitas tienen: fecha_visita = 2025-11-18');
      console.log('\n   🔧 SOLUCIÓN:');
      console.log('      La función SQL debe usar la fecha correcta o ser más flexible');
      console.log('      Ejecutar: scripts/database/corregir-funcion-dashboard-completo.sql');
    } else if (funcionResult === count18) {
      console.log('   ✅ La función retorna el valor correcto');
    } else {
      console.log(`   ⚠️  Diferencia: Función=${funcionResult}, Manual=${count18}`);
    }
  }
  
  console.log('\n' + '='.repeat(60));
}

verificarCurrentDate().catch(console.error);






