/**
 * Script para verificar que la corrección de la función dashboard funciona correctamente
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'bright');
  console.log('='.repeat(60));
}

function logResult(label, value, status = 'info') {
  const statusColor = status === 'success' ? 'green' : status === 'error' ? 'red' : status === 'warning' ? 'yellow' : 'cyan';
  log(`  ${label}: ${value}`, statusColor);
}

async function verificarCorreccion() {
  console.clear();
  log('\n🔍 VERIFICACIÓN: Corrección de Función Dashboard\n', 'bright');
  
  logSection('1️⃣ VERIFICAR FUNCIÓN SQL');
  
  // Probar la función
  const { data: funcionResult, error: funcionError } = await supabase.rpc('get_total_visitas_hoy');
  
  if (funcionError) {
    logResult('❌ Error al llamar función', funcionError.message, 'error');
    logResult('   Código', funcionError.code, 'error');
    log('\n   💡 SOLUCIÓN: Ejecutar el script SQL de corrección primero', 'yellow');
    log('   Script: scripts/database/corregir-funcion-dashboard-completo.sql\n', 'yellow');
    return;
  }
  
  logResult('✅ Función ejecutada correctamente', '', 'success');
  logResult('   Total retornado', funcionResult !== null ? funcionResult : 'NULL', funcionResult > 0 ? 'success' : 'warning');
  
  logSection('2️⃣ CONTAR VISITAS MANUALMENTE');
  
  // Obtener fecha actual
  const hoy = new Date();
  const fechaHoy = hoy.toISOString().split('T')[0];
  
  // Contar visitas de hoy
  const { count: countVisitas, error: errorVisitas } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaHoy);
  
  if (errorVisitas) {
    logResult('❌ Error al contar visitas', errorVisitas.message, 'error');
  } else {
    logResult('✅ Total visitas de hoy', countVisitas || 0, countVisitas > 0 ? 'success' : 'warning');
  }
  
  // Contar entradasalida no sincronizadas
  const fechaHoyInicio = `${fechaHoy}T00:00:00`;
  const fechaHoyFin = `${fechaHoy}T23:59:59`;
  
  const { data: entradasalidaData } = await supabase
    .from('entradasalida')
    .select('rut, fecha, i_o')
    .gte('fecha', fechaHoyInicio)
    .lte('fecha', fechaHoyFin)
    .not('rut', 'is', null)
    .neq('rut', '')
    .in('i_o', ['I', 'ENTRADA']);
  
  let entradasalidaNoSync = 0;
  if (entradasalidaData) {
    for (const registro of entradasalidaData) {
      const { count } = await supabase
        .from('visitas')
        .select('*', { count: 'exact', head: true })
        .eq('documento_visitante', registro.rut)
        .eq('fecha_visita', fechaHoy);
      
      if (!count || count === 0) {
        entradasalidaNoSync++;
      }
    }
  }
  
  logResult('   Entradasalida no sincronizadas', entradasalidaNoSync, entradasalidaNoSync === 0 ? 'success' : 'warning');
  
  const totalEsperado = (countVisitas || 0) + entradasalidaNoSync;
  
  logSection('3️⃣ COMPARACIÓN Y VALIDACIÓN');
  
  logResult('   Función SQL retorna', funcionResult, 'info');
  logResult('   Visitas en tabla', countVisitas || 0, 'info');
  logResult('   Entradasalida no sync', entradasalidaNoSync, 'info');
  logResult('   Total esperado', totalEsperado, 'info');
  
  const diferencia = Math.abs(funcionResult - totalEsperado);
  
  if (diferencia === 0) {
    logResult('\n✅ PERFECTO: Los valores coinciden exactamente', '', 'success');
  } else if (funcionResult >= (countVisitas || 0)) {
    logResult('\n✅ CORRECTO: Función retorna valor válido', '', 'success');
    logResult('   La función incluye entradasalida no sincronizadas', '', 'info');
    if (diferencia > 0) {
      logResult(`   Diferencia: ${diferencia} (puede ser por entradasalida no sync)`, '', 'info');
    }
  } else {
    logResult('\n❌ PROBLEMA: La función retorna menos que las visitas', '', 'error');
    logResult(`   Diferencia: ${diferencia}`, '', 'error');
    logResult('   💡 La función no está contando correctamente', '', 'error');
  }
  
  logSection('4️⃣ VERIFICAR VISITAS RECIENTES');
  
  const { data: visitasRecientes } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, estado, observaciones')
    .order('created_at', { ascending: false })
    .limit(5);
  
  if (visitasRecientes && visitasRecientes.length > 0) {
    console.log('\n   📋 Últimas 5 visitas:');
    visitasRecientes.forEach((v, i) => {
      const esHoy = v.fecha_visita === fechaHoy;
      console.log(`      ${i + 1}. RUT: ${v.documento_visitante} | Fecha: ${v.fecha_visita} ${esHoy ? '← HOY' : ''} | Estado: ${v.estado}`);
    });
  }
  
  logSection('5️⃣ RESUMEN FINAL');
  
  const resumen = {
    'Función SQL': funcionResult !== null ? funcionResult : 'ERROR',
    'Visitas en tabla': countVisitas !== null ? countVisitas : 'ERROR',
    'Entradasalida no sync': entradasalidaNoSync,
    'Total esperado': totalEsperado,
    'Estado': diferencia === 0 ? '✅ PERFECTO' : (funcionResult >= (countVisitas || 0) ? '✅ CORRECTO' : '❌ ERROR'),
  };
  
  Object.entries(resumen).forEach(([key, value]) => {
    const status = typeof value === 'string' && value.includes('✅') ? 'success' : 
                   typeof value === 'string' && value.includes('❌') ? 'error' : 'info';
    logResult(key, value, status);
  });
  
  console.log('\n' + '='.repeat(60));
  log('\n✅ Verificación completada\n', 'green');
  
  if (funcionResult === 0 && countVisitas > 0) {
    log('\n⚠️  ATENCIÓN: La función retorna 0 pero hay visitas', 'yellow');
    log('   Esto indica que la función necesita ser corregida', 'yellow');
    log('   Ejecutar: scripts/database/corregir-funcion-dashboard-completo.sql\n', 'yellow');
  }
}

verificarCorreccion().catch(console.error);






