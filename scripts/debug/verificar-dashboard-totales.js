/**
 * Script de Verificación: Dashboard Totales
 * 
 * Este script verifica el problema de los totales en las cards del dashboard
 * después de los últimos cambios al trigger.
 * 
 * Ejecutar: node scripts/debug/verificar-dashboard-totales.js
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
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

async function verificarFuncionSQL() {
  logSection('1️⃣ VERIFICACIÓN: Función SQL get_total_visitas_hoy()');
  
  try {
    const { data, error } = await supabase.rpc('get_total_visitas_hoy');
    
    if (error) {
      logResult('❌ Error al llamar función', error.message, 'error');
      logResult('   Código', error.code, 'error');
      logResult('   Detalles', JSON.stringify(error, null, 2), 'error');
      
      // Verificar si la función existe
      logResult('\n   🔍 Verificando si la función existe...', '', 'info');
      try {
        // Intentar verificar existencia de la función
        const { data: funciones } = await supabase
          .from('pg_proc')
          .select('proname')
          .eq('proname', 'get_total_visitas_hoy')
          .limit(1);
        
        if (!funciones || funciones.length === 0) {
          logResult('   ⚠️ La función NO existe en la base de datos', '', 'error');
          logResult('   💡 Solución', 'Ejecutar el script: scripts/database/diagnostico-y-fix-trigger-dashboard.sql', 'warning');
        }
      } catch (err) {
        // No se puede verificar directamente, continuar
      }
      
      return null;
    }
    
    logResult('✅ Función ejecutada correctamente', '', 'success');
    logResult('   Total retornado', data !== null ? data : 'NULL', data !== null && data > 0 ? 'success' : 'warning');
    logResult('   Tipo de dato', typeof data, 'info');
    
    // Si retorna 0, verificar si realmente hay visitas hoy
    if (data === 0 || data === null) {
      logResult('\n   ⚠️ La función retorna 0', 'Verificando si hay visitas hoy...', 'warning');
    }
    
    return data;
  } catch (error) {
    logResult('❌ Excepción al llamar función', error.message, 'error');
    return null;
  }
}

async function verificarConteoManual() {
  logSection('2️⃣ VERIFICACIÓN: Conteo Manual de Visitas');
  
  try {
    // Obtener fecha de hoy en formato YYYY-MM-DD
    const hoy = new Date();
    const fechaHoy = hoy.toISOString().split('T')[0];
    
    // También verificar días anteriores (últimos 7 días)
    const fechasVerificar = [];
    for (let i = 0; i < 7; i++) {
      const fecha = new Date(hoy);
      fecha.setDate(fecha.getDate() - i);
      fechasVerificar.push(fecha.toISOString().split('T')[0]);
    }
    
    logResult('   Fecha de hoy (local)', fechaHoy, 'info');
    logResult('   Verificando también', `últimos ${fechasVerificar.length} días`, 'info');
    
    // Contar todas las visitas de hoy
    const { count: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_visita', fechaHoy);
    
    if (errorTotal) {
      logResult('❌ Error al contar visitas', errorTotal.message, 'error');
      return null;
    }
    
    logResult('✅ Total visitas de hoy (COUNT)', totalVisitas || 0, totalVisitas > 0 ? 'success' : 'warning');
    
    // Obtener visitas con detalles
    const { data: visitas, error: errorDetalle } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, estado, observaciones, created_at')
      .eq('fecha_visita', fechaHoy)
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (errorDetalle) {
      logResult('⚠️ Error al obtener detalles', errorDetalle.message, 'warning');
    } else {
      logResult('   Visitas encontradas (primeras 10)', visitas?.length || 0, 'info');
      
      if (visitas && visitas.length > 0) {
        console.log('\n   📋 Ejemplos de visitas:');
        visitas.slice(0, 5).forEach((v, i) => {
          console.log(`      ${i + 1}. RUT: ${v.documento_visitante || 'N/A'} | Estado: ${v.estado} | Observaciones: ${(v.observaciones || '').substring(0, 50)}...`);
        });
      }
    }
    
    // Contar por estado
    const { data: visitasPorEstado } = await supabase
      .from('visitas')
      .select('estado')
      .eq('fecha_visita', fechaHoy);
    
    if (visitasPorEstado) {
      const estados = {};
      visitasPorEstado.forEach(v => {
        estados[v.estado] = (estados[v.estado] || 0) + 1;
      });
      
      console.log('\n   📊 Visitas por estado (hoy):');
      Object.entries(estados).forEach(([estado, count]) => {
        logResult(`      ${estado}`, count, 'info');
      });
    }
    
    // Verificar días anteriores
    console.log('\n   📅 Verificando días anteriores:');
    for (const fecha of fechasVerificar.slice(1)) { // Excluir hoy
      const { count } = await supabase
        .from('visitas')
        .select('*', { count: 'exact', head: true })
        .eq('fecha_visita', fecha);
      
      if (count && count > 0) {
        logResult(`      ${fecha}`, count, 'info');
        
        // Obtener detalles de esas visitas
        const { data: visitasDetalle } = await supabase
          .from('visitas')
          .select('id, documento_visitante, fecha_visita, estado, observaciones')
          .eq('fecha_visita', fecha)
          .limit(5);
        
        if (visitasDetalle && visitasDetalle.length > 0) {
          console.log(`\n      📋 Ejemplos de visitas del ${fecha}:`);
          visitasDetalle.forEach((v, i) => {
            console.log(`         ${i + 1}. RUT: ${v.documento_visitante} | Estado: ${v.estado} | Obs: ${(v.observaciones || '').substring(0, 40)}...`);
          });
        }
      }
    }
    
    return totalVisitas;
  } catch (error) {
    logResult('❌ Excepción al contar manualmente', error.message, 'error');
    return null;
  }
}

async function verificarEntradasalida() {
  logSection('3️⃣ VERIFICACIÓN: Registros en entradasalida de hoy');
  
  try {
    const hoy = new Date();
    const fechaHoy = hoy.toISOString().split('T')[0];
    const fechaHoyInicio = `${fechaHoy}T00:00:00`;
    const fechaHoyFin = `${fechaHoy}T23:59:59`;
    
    // Contar registros de entradasalida de hoy
    const { count: totalEntradasalida, error: errorTotal } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true })
      .gte('fecha', fechaHoyInicio)
      .lte('fecha', fechaHoyFin)
      .not('rut', 'is', null);
    
    if (errorTotal) {
      logResult('❌ Error al contar entradasalida', errorTotal.message, 'error');
      return null;
    }
    
    logResult('✅ Total registros entradasalida hoy', totalEntradasalida || 0, totalEntradasalida > 0 ? 'success' : 'warning');
    
    // Contar solo entradas
    const { count: entradas, error: errorEntradas } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true })
      .gte('fecha', fechaHoyInicio)
      .lte('fecha', fechaHoyFin)
      .not('rut', 'is', null)
      .in('i_o', ['I', 'ENTRADA']);
    
    if (!errorEntradas) {
      logResult('   Entradas (I/ENTRADA)', entradas || 0, 'info');
    }
    
    // Verificar cuántos tienen visita correspondiente
    const { data: entradasalidaData } = await supabase
      .from('entradasalida')
      .select('rut, fecha, i_o')
      .gte('fecha', fechaHoyInicio)
      .lte('fecha', fechaHoyFin)
      .not('rut', 'is', null)
      .in('i_o', ['I', 'ENTRADA'])
      .limit(100);
    
    if (entradasalidaData && entradasalidaData.length > 0) {
      let sincronizados = 0;
      let noSincronizados = 0;
      
      for (const registro of entradasalidaData) {
        const { count } = await supabase
          .from('visitas')
          .select('*', { count: 'exact', head: true })
          .eq('documento_visitante', registro.rut)
          .eq('fecha_visita', fechaHoy);
        
        if (count && count > 0) {
          sincronizados++;
        } else {
          noSincronizados++;
        }
      }
      
      logResult('   Registros con visita sincronizada', sincronizados, sincronizados === entradasalidaData.length ? 'success' : 'warning');
      logResult('   Registros SIN visita sincronizada', noSincronizados, noSincronizados === 0 ? 'success' : 'error');
    }
    
    return totalEntradasalida;
  } catch (error) {
    logResult('❌ Excepción al verificar entradasalida', error.message, 'error');
    return null;
  }
}

async function verificarTrigger() {
  logSection('4️⃣ VERIFICACIÓN: Estado del Trigger');
  
  try {
    // Verificar si existe la función del trigger
    const { data: funciones, error: errorFunciones } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT 
            proname as nombre_funcion,
            CASE 
              WHEN proname LIKE '%sync%' OR proname LIKE '%sincroniz%' THEN '✅ Función de sincronización'
              ELSE 'ℹ️ Otra función'
            END as tipo
          FROM pg_proc 
          WHERE proname LIKE '%sync%' OR proname LIKE '%sincroniz%'
          ORDER BY proname;
        `
      });
    
    if (errorFunciones) {
      // Intentar método alternativo
      logResult('⚠️ No se pudo verificar funciones directamente', 'Usando método alternativo', 'warning');
    } else {
      logResult('✅ Funciones de sincronización encontradas', funciones?.length || 0, 'info');
    }
    
    // Verificar triggers (método alternativo: consultar visitas recientes)
    logResult('   Verificando si el trigger está activo...', 'Revisando visitas recientes', 'info');
    
    const { data: visitasRecientes } = await supabase
      .from('visitas')
      .select('observaciones, created_at')
      .like('observaciones', '%entradasalida%')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (visitasRecientes && visitasRecientes.length > 0) {
      logResult('✅ Trigger parece estar activo', `${visitasRecientes.length} visitas recientes desde entradasalida`, 'success');
      console.log('\n   📋 Últimas visitas sincronizadas:');
      visitasRecientes.forEach((v, i) => {
        const fecha = new Date(v.created_at).toLocaleString();
        console.log(`      ${i + 1}. ${fecha} - ${(v.observaciones || '').substring(0, 60)}...`);
      });
    } else {
      logResult('⚠️ No se encontraron visitas recientes sincronizadas', 'El trigger podría no estar funcionando', 'warning');
    }
    
  } catch (error) {
    logResult('❌ Excepción al verificar trigger', error.message, 'error');
  }
}

async function verificarOtrasCards() {
  logSection('5️⃣ VERIFICACIÓN: Otras Cards del Dashboard');
  
  try {
    const hoy = new Date();
    const fechaHoy = hoy.toISOString().split('T')[0];
    
    // Visitas activas
    const { count: visitasActivas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'activa');
    
    logResult('✅ Visitas activas', visitasActivas || 0, 'info');
    
    // Entregas de hoy
    const { count: entregasHoy } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .eq('fecha_entrada', fechaHoy);
    
    logResult('✅ Entregas hoy', entregasHoy || 0, 'info');
    
    // Entregas activas
    const { count: entregasActivas } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'activa');
    
    logResult('✅ Entregas activas', entregasActivas || 0, 'info');
    
    // Usuarios activos
    const { count: usuariosActivos } = await supabase
      .from('usuarios')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
    
    logResult('✅ Usuarios activos', usuariosActivos || 0, 'info');
    
    // Total residentes
    const { count: totalResidentes } = await supabase
      .from('residentes')
      .select('*', { count: 'exact', head: true });
    
    logResult('✅ Total residentes', totalResidentes || 0, 'info');
    
  } catch (error) {
    logResult('❌ Excepción al verificar otras cards', error.message, 'error');
  }
}

async function compararResultados(funcionSQL, conteoManual) {
  logSection('6️⃣ COMPARACIÓN: Función SQL vs Conteo Manual');
  
  if (funcionSQL === null || conteoManual === null) {
    logResult('⚠️ No se pueden comparar', 'Faltan datos', 'warning');
    return;
  }
  
  const diferencia = Math.abs(funcionSQL - conteoManual);
  const porcentaje = conteoManual > 0 ? ((diferencia / conteoManual) * 100).toFixed(2) : 0;
  
  logResult('   Función SQL retorna', funcionSQL, 'info');
  logResult('   Conteo manual retorna', conteoManual, 'info');
  logResult('   Diferencia', diferencia, diferencia === 0 ? 'success' : 'error');
  logResult('   Porcentaje de diferencia', `${porcentaje}%`, diferencia === 0 ? 'success' : 'error');
  
  if (diferencia === 0) {
    logResult('\n✅ Los valores coinciden perfectamente', '', 'success');
    
    // Si ambos son 0, verificar si hay visitas recientes
    if (funcionSQL === 0 && conteoManual === 0) {
      logResult('\n   ℹ️ Ambos retornan 0', 'Esto es correcto si no hay visitas hoy', 'info');
      logResult('   💡 Si esperabas ver datos', 'Verifica que haya visitas registradas hoy', 'warning');
    }
  } else {
    logResult('\n❌ HAY UNA DISCREPANCIA', `La función SQL no coincide con el conteo manual`, 'error');
    logResult('   Esto indica un problema en la función o en los datos', '', 'error');
  }
}

async function simularDashboardService() {
  logSection('7️⃣ SIMULACIÓN: Dashboard Service');
  
  try {
    logResult('   Simulando llamada del dashboard service...', '', 'info');
    
    // Simular exactamente lo que hace el dashboard service
    const hoy = new Date();
    const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
    const startDateStr = startDate.toISOString().split('T')[0];
    
    logResult('   Fecha de hoy (local)', hoy.toISOString().split('T')[0], 'info');
    logResult('   Fecha calculada por dashboard', startDateStr, 'info');
    
    // Intentar RPC primero (como hace el dashboard)
    let totalVisitasHoy = 0;
    const { data: visitasHoyData, error: visitasHoyError } = await supabase
      .rpc('get_total_visitas_hoy');
    
    if (!visitasHoyError && visitasHoyData !== null) {
      totalVisitasHoy = Number(visitasHoyData) || 0;
      logResult('   ✅ RPC exitoso', totalVisitasHoy, 'success');
    } else {
      logResult('   ⚠️ RPC falló, usando fallback', visitasHoyError?.message || 'Error desconocido', 'warning');
      
      // Fallback (como hace el dashboard)
      const { data: visitasData, error: visitasError } = await supabase
        .from('visitas')
        .select('documento_visitante, fecha_visita')
        .eq('fecha_visita', startDateStr);
      
      if (!visitasError && visitasData) {
        const visitantesUnicos = new Set(visitasData.map(v => `${v.documento_visitante}-${v.fecha_visita}`));
        totalVisitasHoy = visitantesUnicos.size;
        logResult('   ✅ Fallback exitoso', totalVisitasHoy, 'success');
      } else {
        logResult('   ❌ Fallback también falló', visitasError?.message || 'Error desconocido', 'error');
      }
    }
    
    logResult('\n   📊 Resultado final del dashboard service', totalVisitasHoy, totalVisitasHoy > 0 ? 'success' : 'warning');
    
    return totalVisitasHoy;
  } catch (error) {
    logResult('❌ Excepción al simular dashboard service', error.message, 'error');
    return null;
  }
}

async function main() {
  console.clear();
  log('\n🔍 VERIFICACIÓN COMPLETA: Dashboard Totales\n', 'bright');
  log('Este script verifica el problema de los totales en las cards del dashboard\n', 'cyan');
  
  try {
    // Verificaciones
    const funcionSQL = await verificarFuncionSQL();
    const conteoManual = await verificarConteoManual();
    await verificarEntradasalida();
    await verificarTrigger();
    await verificarOtrasCards();
    
    // Comparación final
    await compararResultados(funcionSQL, conteoManual);
    
    // Simular dashboard service
    const dashboardResult = await simularDashboardService();
    
    // Resumen final
    logSection('📊 RESUMEN FINAL');
    
    const resumen = {
      'Función SQL': funcionSQL !== null ? funcionSQL : 'ERROR',
      'Conteo Manual': conteoManual !== null ? conteoManual : 'ERROR',
      'Dashboard Service': dashboardResult !== null ? dashboardResult : 'ERROR',
      'Coinciden': funcionSQL !== null && conteoManual !== null && funcionSQL === conteoManual ? '✅ SÍ' : '❌ NO',
    };
    
    Object.entries(resumen).forEach(([key, value]) => {
      const status = key === 'Coinciden' 
        ? (value.includes('✅') ? 'success' : 'error')
        : 'info';
      logResult(key, value, status);
    });
    
    log('\n✅ Verificación completada\n', 'green');
    
  } catch (error) {
    log('\n❌ Error fatal en la verificación\n', 'red');
    console.error(error);
    process.exit(1);
  }
}

// Ejecutar
main().catch(console.error);

