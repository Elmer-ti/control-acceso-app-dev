/**
 * Script para verificar que el heatmap y la card de visitas coinciden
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
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(70));
  log(title, 'bright');
  console.log('='.repeat(70));
}

function logResult(label, value, status = 'info') {
  const statusColor = status === 'success' ? 'green' : status === 'error' ? 'red' : status === 'warning' ? 'yellow' : 'cyan';
  log(`  ${label}: ${value}`, statusColor);
}

async function verificarCoincidencia() {
  console.clear();
  log('\n🔍 VERIFICACIÓN: Coincidencia Heatmap vs Card de Visitas\n', 'bright');
  
  const hoy = new Date();
  const fechaHoy = hoy.toISOString().split('T')[0];
  const fechaAyer = new Date(hoy);
  fechaAyer.setDate(fechaAyer.getDate() - 1);
  const fechaAyerStr = fechaAyer.toISOString().split('T')[0];
  
  logSection('1️⃣ CARD DE VISITAS (Dashboard)');
  
  // Probar función SQL (como lo hace el dashboard)
  const { data: funcionResult } = await supabase.rpc('get_total_visitas_hoy');
  logResult('   Función SQL get_total_visitas_hoy()', funcionResult !== null ? funcionResult : 'ERROR', funcionResult > 0 ? 'success' : 'warning');
  
  // Contar visitas de hoy manualmente (como fallback del dashboard)
  const { count: countHoy } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaHoy);
  
  logResult('   Visitas con fecha_visita = hoy', countHoy || 0, 'info');
  
  // Contar visitas de ayer
  const { count: countAyer } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaAyerStr);
  
  logResult('   Visitas con fecha_visita = ayer', countAyer || 0, 'info');
  
  logSection('2️⃣ HEATMAP (Cómo cuenta las visitas)');
  
  // Simular cómo el heatmap obtiene las visitas
  // El heatmap busca visitas en un rango de 7 días
  const fechaInicio = new Date(hoy);
  fechaInicio.setDate(fechaInicio.getDate() - 7);
  const fechaFin = new Date(hoy);
  fechaFin.setDate(fechaFin.getDate() + 1);
  
  logResult('   Rango de fechas del heatmap', `${fechaInicio.toISOString().split('T')[0]} a ${fechaFin.toISOString().split('T')[0]}`, 'info');
  
  // Consultar visitas como lo hace el heatmap
  const { data: visitasHeatmap, error: errorHeatmap } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, hora_entrada, created_at, estado, observaciones')
    .gte('fecha_visita', fechaInicio.toISOString().split('T')[0])
    .lte('fecha_visita', fechaFin.toISOString().split('T')[0])
    .in('estado', ['completada', 'activa']);
  
  let visitasHoyHeatmap = [];
  
  if (errorHeatmap) {
    logResult('   ❌ Error al obtener visitas', errorHeatmap.message, 'error');
  } else {
    logResult('   Total visitas en rango del heatmap', visitasHeatmap?.length || 0, 'info');
    
    // Contar visitas de hoy en el heatmap
    visitasHoyHeatmap = visitasHeatmap?.filter(v => v.fecha_visita === fechaHoy || v.fecha_visita === fechaAyerStr) || [];
    logResult('   Visitas de hoy/ayer en heatmap', visitasHoyHeatmap.length, 'info');
    
    // Verificar si hay visitas que el heatmap cuenta pero la función SQL no
    console.log('\n   📋 Desglose de visitas en heatmap:');
    const porFecha = {};
    visitasHeatmap?.forEach(v => {
      const fecha = v.fecha_visita;
      if (!porFecha[fecha]) {
        porFecha[fecha] = [];
      }
      porFecha[fecha].push(v);
    });
    
    Object.entries(porFecha).forEach(([fecha, visitas]) => {
      const esHoy = fecha === fechaHoy;
      const esAyer = fecha === fechaAyerStr;
      console.log(`      ${fecha}: ${visitas.length} visitas ${esHoy ? '← HOY' : esAyer ? '← AYER' : ''}`);
    });
  }
  
  logSection('3️⃣ COMPARACIÓN Y COINCIDENCIA');
  
  const totalCard = funcionResult || 0;
  const totalHeatmapHoy = visitasHoyHeatmap?.length || 0;
  const diferencia = Math.abs(totalCard - totalHeatmapHoy);
  
  logResult('   Card "Visitas Hoy" muestra', totalCard, 'info');
  logResult('   Heatmap cuenta (hoy/ayer)', totalHeatmapHoy, 'info');
  logResult('   Diferencia', diferencia, diferencia === 0 ? 'success' : 'error');
  
  if (diferencia === 0) {
    log('\n   ✅ PERFECTO: El heatmap y la card coinciden', 'green');
  } else {
    log('\n   ❌ PROBLEMA: No coinciden', 'red');
    log('   💡 Posibles causas:', 'yellow');
    
    if (totalCard > totalHeatmapHoy) {
      log('      - La función SQL cuenta más visitas (puede incluir entradasalida no sincronizadas)', 'yellow');
    } else {
      log('      - El heatmap cuenta más visitas (puede incluir visitas de otros días)', 'yellow');
    }
    
    log('      - Diferencia en cómo se filtran las fechas', 'yellow');
    log('      - Diferencia en cómo se filtran los estados', 'yellow');
  }
  
  logSection('4️⃣ VERIFICACIÓN DETALLADA');
  
  // Verificar qué visitas cuenta cada uno
  console.log('\n   🔍 Visitas que cuenta la función SQL:');
  const { data: visitasFuncion } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, estado, created_at')
    .in('fecha_visita', [fechaHoy, fechaAyerStr])
    .gte('created_at', new Date(hoy.getTime() - 48 * 60 * 60 * 1000).toISOString());
  
  logResult('   Total visitas (hoy/ayer, últimas 48h)', visitasFuncion?.length || 0, 'info');
  
  console.log('\n   🔍 Visitas que cuenta el heatmap (hoy/ayer):');
  if (visitasHoyHeatmap && visitasHoyHeatmap.length > 0) {
    visitasHoyHeatmap.slice(0, 5).forEach((v, i) => {
      console.log(`      ${i + 1}. RUT: ${v.documento_visitante} | Fecha: ${v.fecha_visita} | Estado: ${v.estado}`);
    });
    if (visitasHoyHeatmap.length > 5) {
      console.log(`      ... y ${visitasHoyHeatmap.length - 5} más`);
    }
  } else {
    log('      No hay visitas de hoy/ayer en el heatmap', 'warning');
  }
  
  // Verificar entradasalida no sincronizadas (simplificado para evitar loops)
  console.log('\n   🔍 Entradasalida no sincronizadas (que la función SQL cuenta):');
  const fecha48hAtras = new Date(hoy.getTime() - 48 * 60 * 60 * 1000);
  const { data: entradasalidaHoy, count: countEntradasalida } = await supabase
    .from('entradasalida')
    .select('rut, fecha, i_o', { count: 'exact' })
    .gte('fecha', fecha48hAtras.toISOString())
    .lte('fecha', new Date(hoy.getTime() + 24 * 60 * 60 * 1000).toISOString())
    .not('rut', 'is', null)
    .neq('rut', '')
    .in('i_o', ['I', 'ENTRADA'])
    .limit(50); // Limitar para evitar consultas muy largas
  
  logResult('   Total entradasalida (últimas 48h)', countEntradasalida || 0, 'info');
  logResult('   (Verificación detallada omitida para evitar loops)', 'N/A', 'info');
  
  logSection('5️⃣ RECOMENDACIONES');
  
  if (diferencia > 0) {
    log('   💡 Para que coincidan:', 'yellow');
    log('      1. El heatmap debe contar visitas de hoy Y ayer (como la función SQL)', 'cyan');
    log('      2. El heatmap debe incluir entradasalida no sincronizadas (si aplica)', 'cyan');
    log('      3. Ambos deben usar la misma lógica de filtrado de fechas', 'cyan');
  } else {
    log('   ✅ Todo está correcto, no se necesitan cambios', 'green');
  }
  
  console.log('\n' + '='.repeat(70));
  log('\n✅ Verificación completada\n', 'green');
}

verificarCoincidencia().catch(console.error);

