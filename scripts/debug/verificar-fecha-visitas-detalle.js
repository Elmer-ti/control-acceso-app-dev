/**
 * Script para verificar en detalle las fechas de las visitas
 * y por qué la función retorna 0 cuando hay visitas
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verificarFechas() {
  console.log('\n🔍 VERIFICACIÓN DETALLADA DE FECHAS\n');
  console.log('='.repeat(60));
  
  // Obtener fecha actual del servidor (usando consulta directa)
  let fechaServidor = null;
  try {
    // Intentar obtener fecha del servidor de otra manera
    const { data: visitasTest } = await supabase
      .from('visitas')
      .select('fecha_visita')
      .limit(1);
    fechaServidor = visitasTest;
  } catch (err) {
    // Ignorar
  }
  
  // Obtener fecha local
  const hoy = new Date();
  const fechaLocal = hoy.toISOString().split('T')[0];
  
  console.log('\n📅 FECHAS:');
  console.log(`   Fecha local (JS): ${fechaLocal}`);
  if (fechaServidor) {
    console.log(`   Fecha servidor (SQL): ${fechaServidor[0]?.fecha_servidor || 'N/A'}`);
  }
  
  // Obtener visitas recientes con sus fechas
  console.log('\n📋 VISITAS RECIENTES (últimas 10):');
  const { data: visitas } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, created_at, observaciones')
    .order('created_at', { ascending: false })
    .limit(10);
  
  if (visitas && visitas.length > 0) {
    visitas.forEach((v, i) => {
      console.log(`\n   ${i + 1}. ID: ${v.id}`);
      console.log(`      RUT: ${v.documento_visitante}`);
      console.log(`      fecha_visita: ${v.fecha_visita}`);
      console.log(`      created_at: ${v.created_at}`);
      console.log(`      ¿Coincide con hoy? ${v.fecha_visita === fechaLocal ? '✅ SÍ' : '❌ NO'}`);
      console.log(`      Observaciones: ${(v.observaciones || '').substring(0, 60)}...`);
    });
  }
  
  // Verificar qué retorna la función SQL
  console.log('\n🔍 FUNCIÓN SQL get_total_visitas_hoy():');
  const { data: resultadoFuncion, error: errorFuncion } = await supabase.rpc('get_total_visitas_hoy');
  
  if (errorFuncion) {
    console.log(`   ❌ Error: ${errorFuncion.message}`);
  } else {
    console.log(`   ✅ Retorna: ${resultadoFuncion}`);
  }
  
  // Contar manualmente visitas de hoy
  console.log('\n🔍 CONTEO MANUAL:');
  const { count: countHoy, error: errorCount } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaLocal);
  
  if (errorCount) {
    console.log(`   ❌ Error: ${errorCount.message}`);
  } else {
    console.log(`   ✅ Total visitas con fecha_visita = ${fechaLocal}: ${countHoy || 0}`);
  }
  
  // Verificar si hay visitas con fecha diferente
  console.log('\n🔍 VISITAS POR FECHA (últimos 7 días):');
  const fechas = [];
  for (let i = 0; i < 7; i++) {
    const fecha = new Date(hoy);
    fecha.setDate(fecha.getDate() - i);
    fechas.push(fecha.toISOString().split('T')[0]);
  }
  
  for (const fecha of fechas) {
    const { count } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_visita', fecha);
    
    if (count && count > 0) {
      console.log(`   ${fecha}: ${count} visitas ${fecha === fechaLocal ? '← HOY' : ''}`);
    }
  }
  
  // Verificar CURRENT_DATE en SQL
  console.log('\n🔍 VERIFICACIÓN SQL DIRECTA:');
  try {
    const { data: sqlCheck } = await supabase
      .from('visitas')
      .select('fecha_visita')
      .limit(1);
    
    if (sqlCheck && sqlCheck.length > 0) {
      console.log(`   Ejemplo de fecha_visita en BD: ${sqlCheck[0].fecha_visita}`);
    }
  } catch (err) {
    console.log(`   No se pudo verificar: ${err.message}`);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n✅ Verificación completada\n');
}

verificarFechas().catch(console.error);

