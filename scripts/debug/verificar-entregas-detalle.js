/**
 * Script para verificar en detalle las entregas y servicios
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verificarEntregas() {
  console.log('\n🔍 VERIFICACIÓN DETALLADA: Entregas y Servicios\n');
  console.log('='.repeat(60));
  
  const hoy = new Date();
  const fechaHoy = hoy.toISOString().split('T')[0];
  const fechaAyer = new Date(hoy);
  fechaAyer.setDate(fechaAyer.getDate() - 1);
  const fechaAyerStr = fechaAyer.toISOString().split('T')[0];
  
  console.log('\n📅 FECHAS:');
  console.log(`   Fecha hoy: ${fechaHoy}`);
  console.log(`   Fecha ayer: ${fechaAyerStr}`);
  
  // Obtener todas las entregas recientes
  const { data: todasEntregas } = await supabase
    .from('entregas_servicios')
    .select('id, nombre_completo, documento, fecha_entrada, estado, created_at')
    .order('created_at', { ascending: false })
    .limit(20);
  
  if (todasEntregas && todasEntregas.length > 0) {
    console.log(`\n📊 Total entregas recientes: ${todasEntregas.length}`);
    
    // Agrupar por fecha_entrada
    const porFecha = {};
    todasEntregas.forEach(e => {
      const fecha = e.fecha_entrada;
      if (!porFecha[fecha]) {
        porFecha[fecha] = [];
      }
      porFecha[fecha].push(e);
    });
    
    console.log('\n📅 Entregas por fecha_entrada:');
    Object.entries(porFecha).forEach(([fecha, entregas]) => {
      const esHoy = fecha === fechaHoy;
      const esAyer = fecha === fechaAyerStr;
      console.log(`   ${fecha}: ${entregas.length} entregas ${esHoy ? '← HOY' : esAyer ? '← AYER' : ''}`);
      
      if (esHoy || esAyer) {
        entregas.slice(0, 3).forEach((e, i) => {
          console.log(`      ${i + 1}. ${e.nombre_completo || 'N/A'} | Doc: ${e.documento} | Estado: ${e.estado}`);
        });
      }
    });
    
    // Contar entregas de hoy
    const { count: countHoy } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_entrada', fechaHoy);
    
    console.log(`\n🔍 Conteo con fecha_entrada = '${fechaHoy}': ${countHoy || 0}`);
    
    // Contar entregas de ayer
    const { count: countAyer } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_entrada', fechaAyerStr);
    
    console.log(`🔍 Conteo con fecha_entrada = '${fechaAyerStr}': ${countAyer || 0}`);
    
    // Contar entregas creadas hoy (por created_at)
    const { count: countCreatedHoy } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${fechaHoy}T00:00:00`)
      .lt('created_at', `${fechaHoy}T23:59:59`);
    
    console.log(`🔍 Conteo con created_at de hoy: ${countCreatedHoy || 0}`);
    
    // Verificar si hay entregas recientes (últimas 48 horas)
    const fecha48hAtras = new Date(hoy);
    fecha48hAtras.setHours(fecha48hAtras.getHours() - 48);
    const fecha48hAtrasStr = fecha48hAtras.toISOString();
    
    const { count: count48h } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', fecha48hAtrasStr);
    
    console.log(`🔍 Conteo con created_at últimas 48h: ${count48h || 0}`);
    
    // DIAGNÓSTICO
    console.log('\n🔍 DIAGNÓSTICO:');
    
    if (countHoy === 0 && countAyer > 0) {
      console.log('   ❌ PROBLEMA: Hay entregas de ayer pero no de hoy');
      console.log('   💡 CAUSA: Desfase de zona horaria (mismo problema que visitas)');
      console.log('   💡 Solución: Buscar entregas de hoy Y de ayer');
    } else if (countHoy > 0) {
      console.log('   ✅ Hay entregas de hoy');
    } else if (countCreatedHoy > 0) {
      console.log('   ⚠️  Hay entregas creadas hoy pero con fecha_entrada diferente');
      console.log('   💡 Esto indica un problema en cómo se asigna fecha_entrada');
    } else {
      console.log('   ℹ️  No hay entregas de hoy ni de ayer');
      console.log('   💡 Esto es normal si no se han registrado entregas recientemente');
    }
  } else {
    console.log('   ⚠️  No hay entregas en la base de datos');
  }
  
  console.log('\n' + '='.repeat(60));
}

verificarEntregas().catch(console.error);






