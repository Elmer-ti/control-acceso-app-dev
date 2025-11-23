/**
 * ANÁLISIS COMPLETO: Cards del Dashboard
 * 
 * Este script analiza en detalle el estado actual de las cards del dashboard
 * para identificar por qué no están mostrando los totales correctamente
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
  magenta: '\x1b[35m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(70));
  log(title, 'bright');
  console.log('='.repeat(70));
}

function logSubSection(title) {
  console.log('\n' + '─'.repeat(70));
  log(title, 'cyan');
  console.log('─'.repeat(70));
}

function logResult(label, value, status = 'info') {
  const statusColor = status === 'success' ? 'green' : status === 'error' ? 'red' : status === 'warning' ? 'yellow' : 'cyan';
  log(`  ${label}: ${value}`, statusColor);
}

async function analizarCompleto() {
  console.clear();
  log('\n🔍 ANÁLISIS COMPLETO: Cards del Dashboard\n', 'bright');
  log('Verificando por qué las cards no muestran los totales correctamente\n', 'cyan');
  
  // ============================================
  // PARTE 1: ANÁLISIS DE VISITAS
  // ============================================
  logSection('1️⃣ ANÁLISIS: Card "Visitas Hoy"');
  
  // 1.1 Verificar función SQL
  logSubSection('1.1 Función SQL get_total_visitas_hoy()');
  
  const { data: funcionResult, error: funcionError } = await supabase.rpc('get_total_visitas_hoy');
  
  if (funcionError) {
    logResult('❌ Error al llamar función', funcionError.message, 'error');
    logResult('   Código', funcionError.code, 'error');
    logResult('   Detalles', JSON.stringify(funcionError, null, 2), 'error');
    log('\n   💡 PROBLEMA CRÍTICO: La función SQL no está disponible', 'red');
    log('   Esto causa que el dashboard use el fallback, que puede no contar correctamente', 'yellow');
  } else {
    logResult('✅ Función ejecutada correctamente', '', 'success');
    logResult('   Total retornado', funcionResult !== null ? funcionResult : 'NULL', funcionResult > 0 ? 'success' : 'warning');
    logResult('   Tipo de dato', typeof funcionResult, 'info');
  }
  
  // 1.2 Verificar datos en BD
  logSubSection('1.2 Datos en Base de Datos - Tabla visitas');
  
  const hoy = new Date();
  const fechaHoy = hoy.toISOString().split('T')[0];
  
  logResult('   Fecha de hoy (local)', fechaHoy, 'info');
  
  // Contar visitas de hoy
  const { count: countVisitasHoy, error: errorVisitasHoy } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaHoy);
  
  if (errorVisitasHoy) {
    logResult('❌ Error al contar visitas', errorVisitasHoy.message, 'error');
  } else {
    logResult('✅ Total visitas de hoy', countVisitasHoy || 0, countVisitasHoy > 0 ? 'success' : 'warning');
  }
  
  // Verificar visitas activas
  const { count: countVisitasActivas } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('estado', 'activa');
  
  logResult('   Visitas activas (total)', countVisitasActivas || 0, 'info');
  
  // Obtener ejemplos
  const { data: visitasEjemplos } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, estado, observaciones, created_at')
    .eq('fecha_visita', fechaHoy)
    .order('created_at', { ascending: false })
    .limit(5);
  
  if (visitasEjemplos && visitasEjemplos.length > 0) {
    console.log('\n   📋 Ejemplos de visitas de hoy:');
    visitasEjemplos.forEach((v, i) => {
      console.log(`      ${i + 1}. RUT: ${v.documento_visitante} | Estado: ${v.estado} | Obs: ${(v.observaciones || '').substring(0, 40)}...`);
    });
  } else {
    log('   ⚠️  No hay visitas de hoy en la base de datos', 'warning');
  }
  
  // 1.3 Comparar función vs conteo manual
  logSubSection('1.3 Comparación: Función SQL vs Conteo Manual');
  
  if (!funcionError && funcionResult !== null) {
    const diferencia = Math.abs(funcionResult - (countVisitasHoy || 0));
    logResult('   Función SQL retorna', funcionResult, 'info');
    logResult('   Conteo manual retorna', countVisitasHoy || 0, 'info');
    logResult('   Diferencia', diferencia, diferencia === 0 ? 'success' : 'warning');
    
    if (diferencia === 0) {
      log('   ✅ Los valores coinciden perfectamente', 'green');
    } else if (funcionResult > (countVisitasHoy || 0)) {
      log('   ℹ️  La función retorna más (puede incluir entradasalida no sincronizadas)', 'cyan');
    } else {
      log('   ❌ PROBLEMA: La función retorna menos que el conteo manual', 'red');
      log('   Esto indica un bug en la función SQL', 'red');
    }
  }
  
  // ============================================
  // PARTE 2: ANÁLISIS DE ENTREGAS Y SERVICIOS
  // ============================================
  logSection('2️⃣ ANÁLISIS: Card "Entregas y Servicios"');
  
  // 2.1 Verificar datos en BD
  logSubSection('2.1 Datos en Base de Datos - Tabla entregas_servicios');
  
  // Contar entregas de hoy
  const { count: countEntregasHoy, error: errorEntregasHoy } = await supabase
    .from('entregas_servicios')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_entrada', fechaHoy);
  
  if (errorEntregasHoy) {
    logResult('❌ Error al contar entregas', errorEntregasHoy.message, 'error');
    logResult('   Código', errorEntregasHoy.code, 'error');
    logResult('   Detalles', JSON.stringify(errorEntregasHoy, null, 2), 'error');
  } else {
    logResult('✅ Total entregas de hoy', countEntregasHoy || 0, countEntregasHoy > 0 ? 'success' : 'warning');
  }
  
  // Verificar entregas activas
  const { count: countEntregasActivas } = await supabase
    .from('entregas_servicios')
    .select('*', { count: 'exact', head: true })
    .eq('estado', 'activa');
  
  logResult('   Entregas activas (total)', countEntregasActivas || 0, 'info');
  
  // Obtener ejemplos
  const { data: entregasEjemplos } = await supabase
    .from('entregas_servicios')
    .select('id, nombre_completo, documento, fecha_entrada, estado, created_at')
    .eq('fecha_entrada', fechaHoy)
    .order('created_at', { ascending: false })
    .limit(5);
  
  if (entregasEjemplos && entregasEjemplos.length > 0) {
    console.log('\n   📋 Ejemplos de entregas de hoy:');
    entregasEjemplos.forEach((e, i) => {
      console.log(`      ${i + 1}. ${e.nombre_completo || 'N/A'} | Doc: ${e.documento} | Estado: ${e.estado}`);
    });
  } else {
    log('   ⚠️  No hay entregas de hoy en la base de datos', 'warning');
  }
  
  // 2.2 Verificar formato de fecha
  logSubSection('2.2 Verificación de Formato de Fecha');
  
  // Obtener una entrega para ver el formato de fecha_entrada
  const { data: entregaEjemplo } = await supabase
    .from('entregas_servicios')
    .select('fecha_entrada, created_at')
    .limit(1)
    .single();
  
  if (entregaEjemplo) {
    logResult('   Formato fecha_entrada en BD', entregaEjemplo.fecha_entrada, 'info');
    logResult('   Tipo de dato', typeof entregaEjemplo.fecha_entrada, 'info');
    logResult('   Fecha buscada por dashboard', fechaHoy, 'info');
    
    // Verificar si hay diferencia de formato
    if (entregaEjemplo.fecha_entrada && entregaEjemplo.fecha_entrada !== fechaHoy) {
      const fechaBD = new Date(entregaEjemplo.fecha_entrada).toISOString().split('T')[0];
      if (fechaBD !== fechaHoy) {
        log('   ⚠️  Posible problema de formato de fecha', 'warning');
        log(`   BD tiene: ${fechaBD}, Dashboard busca: ${fechaHoy}`, 'warning');
      }
    }
  }
  
  // ============================================
  // PARTE 3: SIMULACIÓN DEL DASHBOARD SERVICE
  // ============================================
  logSection('3️⃣ SIMULACIÓN: Dashboard Service');
  
  logSubSection('3.1 Simulando _fetchStats()');
  
  // Simular exactamente lo que hace el dashboard service
  const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
  const startDateStr = startDate.toISOString().split('T')[0];
  
  logResult('   Fecha calculada por dashboard', startDateStr, 'info');
  
  // Simular consulta de visitas
  let totalVisitasHoySimulado = 0;
  const { data: visitasHoyData, error: visitasHoyError } = await supabase.rpc('get_total_visitas_hoy');
  
  if (!visitasHoyError && visitasHoyData !== null) {
    totalVisitasHoySimulado = Number(visitasHoyData) || 0;
    logResult('   ✅ RPC get_total_visitas_hoy exitoso', totalVisitasHoySimulado, 'success');
  } else {
    logResult('   ⚠️  RPC falló, usando fallback', visitasHoyError?.message || 'Error desconocido', 'warning');
    
    // Fallback
    const { data: visitasData } = await supabase
      .from('visitas')
      .select('documento_visitante, fecha_visita')
      .eq('fecha_visita', startDateStr);
    
    if (visitasData) {
      const visitantesUnicos = new Set(visitasData.map(v => `${v.documento_visitante}-${v.fecha_visita}`));
      totalVisitasHoySimulado = visitantesUnicos.size;
      logResult('   ✅ Fallback exitoso', totalVisitasHoySimulado, 'success');
    }
  }
  
  // Simular consulta de entregas
  const { count: entregasHoySimulado, error: errorEntregasSimulado } = await supabase
    .from('entregas_servicios')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_entrada', startDateStr);
  
  if (errorEntregasSimulado) {
    logResult('   ❌ Error en consulta de entregas', errorEntregasSimulado.message, 'error');
  } else {
    logResult('   ✅ Consulta de entregas exitosa', entregasHoySimulado || 0, 'success');
  }
  
  // Simular stats finales
  logSubSection('3.2 Stats Finales Simulados');
  
  const statsSimulados = {
    visitasHoy: totalVisitasHoySimulado,
    visitasActivas: countVisitasActivas || 0,
    visitasExternasHoy: entregasHoySimulado || 0,
    visitasExternasActivas: countEntregasActivas || 0,
  };
  
  Object.entries(statsSimulados).forEach(([key, value]) => {
    logResult(`   ${key}`, value, value > 0 ? 'success' : 'warning');
  });
  
  // ============================================
  // PARTE 4: IDENTIFICACIÓN DE PROBLEMAS
  // ============================================
  logSection('4️⃣ IDENTIFICACIÓN DE PROBLEMAS');
  
  const problemas = [];
  
  // Problema 1: Función SQL
  if (funcionError) {
    problemas.push({
      tipo: 'CRÍTICO',
      descripcion: 'La función SQL get_total_visitas_hoy() no está disponible',
      impacto: 'El dashboard usa fallback que puede no contar correctamente',
      solucion: 'Ejecutar script: scripts/database/corregir-funcion-dashboard-completo.sql'
    });
  } else if (funcionResult === 0 && (countVisitasHoy || 0) > 0) {
    problemas.push({
      tipo: 'CRÍTICO',
      descripcion: 'La función SQL retorna 0 pero hay visitas en la BD',
      impacto: 'La card "Visitas Hoy" muestra 0 incorrectamente',
      solucion: 'La función SQL tiene un bug, necesita corrección'
    });
  }
  
  // Problema 2: Entregas
  if (errorEntregasHoy) {
    problemas.push({
      tipo: 'CRÍTICO',
      descripcion: `Error al consultar entregas: ${errorEntregasHoy.message}`,
      impacto: 'La card "Entregas y Servicios" no puede mostrar datos',
      solucion: 'Verificar permisos y estructura de tabla entregas_servicios'
    });
  } else if ((countEntregasHoy || 0) === 0 && entregasEjemplos && entregasEjemplos.length > 0) {
    problemas.push({
      tipo: 'ADVERTENCIA',
      descripcion: 'Hay entregas pero el conteo retorna 0',
      impacto: 'Posible problema de formato de fecha',
      solucion: 'Verificar formato de fecha_entrada en la BD'
    });
  }
  
  // Problema 3: Fecha
  if (startDateStr !== fechaHoy) {
    problemas.push({
      tipo: 'ADVERTENCIA',
      descripcion: `Desfase de fecha: Dashboard usa ${startDateStr}, BD tiene ${fechaHoy}`,
      impacto: 'Puede no encontrar registros de hoy',
      solucion: 'Verificar zona horaria y cálculo de fecha'
    });
  }
  
  if (problemas.length === 0) {
    log('\n✅ No se detectaron problemas críticos', 'green');
    log('   Los datos deberían mostrarse correctamente en el dashboard', 'green');
  } else {
    console.log('\n📋 PROBLEMAS DETECTADOS:');
    problemas.forEach((p, i) => {
      const color = p.tipo === 'CRÍTICO' ? 'red' : 'yellow';
      log(`\n   ${i + 1}. [${p.tipo}] ${p.descripcion}`, color);
      log(`      Impacto: ${p.impacto}`, 'cyan');
      log(`      Solución: ${p.solucion}`, 'cyan');
    });
  }
  
  // ============================================
  // PARTE 5: RESUMEN Y RECOMENDACIONES
  // ============================================
  logSection('5️⃣ RESUMEN Y RECOMENDACIONES');
  
  console.log('\n📊 RESUMEN DE DATOS:');
  logResult('   Visitas hoy (función SQL)', funcionResult !== null ? funcionResult : 'ERROR', funcionError ? 'error' : 'info');
  logResult('   Visitas hoy (conteo manual)', countVisitasHoy || 0, 'info');
  logResult('   Visitas activas', countVisitasActivas || 0, 'info');
  logResult('   Entregas hoy', countEntregasHoy || 0, 'info');
  logResult('   Entregas activas', countEntregasActivas || 0, 'info');
  
  console.log('\n💡 RECOMENDACIONES:');
  
  if (funcionError) {
    log('   1. Ejecutar script de corrección de función SQL', 'yellow');
    log('      scripts/database/corregir-funcion-dashboard-completo.sql', 'cyan');
  }
  
  if ((funcionResult || 0) === 0 && (countVisitasHoy || 0) > 0) {
    log('   2. La función SQL necesita corrección', 'yellow');
    log('      Verificar que CURRENT_DATE en el servidor sea correcto', 'cyan');
  }
  
  if (errorEntregasHoy) {
    log('   3. Verificar permisos y estructura de tabla entregas_servicios', 'yellow');
  }
  
  if ((countEntregasHoy || 0) === 0) {
    log('   4. Verificar que haya entregas registradas hoy', 'yellow');
    log('      O que el formato de fecha_entrada sea correcto', 'cyan');
  }
  
  console.log('\n' + '='.repeat(70));
  log('\n✅ Análisis completado\n', 'green');
}

analizarCompleto().catch(console.error);






