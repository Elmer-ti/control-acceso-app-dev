#!/usr/bin/env node

/**
 * Script para probar las cards del dashboard y verificar que las fechas coincidan
 * Ejecutar: node scripts/debug/probar-cards-dashboard.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Función helper para obtener fecha local en formato YYYY-MM-DD
 * (Igual que getLocalDateString en app/utils/date.utils.ts)
 */
function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Función helper para obtener hora local en formato HH:MM:SS
 */
function getLocalTimeString(date) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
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
  console.log(`  ${label.padEnd(40)}: ${colors[statusColor]}${value}${colors.reset}`);
}

async function probarCardsDashboard() {
  try {
    logSection('🔍 PRUEBA DE CARDS DEL DASHBOARD');
    
    // Obtener fecha de hoy (igual que el dashboard)
    const hoy = new Date();
    const fechaHoy = getLocalDateString(hoy);
    const horaActual = getLocalTimeString(hoy);
    
    logSection('📅 Información de Fechas');
    logResult('Fecha actual (local)', fechaHoy, 'info');
    logResult('Hora actual (local)', horaActual, 'info');
    logResult('Fecha UTC (toISOString)', hoy.toISOString().split('T')[0], 'warning');
    logResult('Diferencia', hoy.toISOString().split('T')[0] !== fechaHoy ? '⚠️ DIFERENTE' : '✅ Igual', 
      hoy.toISOString().split('T')[0] !== fechaHoy ? 'warning' : 'success');
    
    // ============================================
    // CARD 1: VISITAS HOY
    // ============================================
    logSection('📊 CARD: Visitas Hoy');
    
    const { data: visitasHoyData, error: visitasHoyError } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, estado, created_at')
      .eq('fecha_visita', fechaHoy);
    
    if (visitasHoyError) {
      logResult('❌ Error al obtener visitas', visitasHoyError.message, 'error');
    } else {
      logResult('Total registros encontrados', visitasHoyData?.length || 0, 'info');
      
      // Contar visitantes únicos (igual que el dashboard)
      const visitantesUnicos = new Set(
        (visitasHoyData || []).map(v => `${v.documento_visitante}-${v.fecha_visita}`)
      );
      
      logResult('Visitantes únicos (sin duplicados)', visitantesUnicos.size, 'success');
      
      // Mostrar detalles de las visitas
      if (visitasHoyData && visitasHoyData.length > 0) {
        console.log('\n  Detalles de visitas:');
        visitasHoyData.slice(0, 10).forEach((visita, index) => {
          console.log(`    ${index + 1}. RUT: ${visita.documento_visitante} | Fecha: ${visita.fecha_visita} | Estado: ${visita.estado} | Hora: ${visita.hora_entrada || 'N/A'}`);
        });
        if (visitasHoyData.length > 10) {
          console.log(`    ... y ${visitasHoyData.length - 10} más`);
        }
      } else {
        logResult('⚠️ No se encontraron visitas para hoy', '', 'warning');
        
        // Buscar visitas de ayer por si hay desfase
        const ayer = new Date(hoy);
        ayer.setDate(ayer.getDate() - 1);
        const fechaAyer = getLocalDateString(ayer);
        
        const { data: visitasAyer, error: errorAyer } = await supabase
          .from('visitas')
          .select('id, documento_visitante, fecha_visita')
          .eq('fecha_visita', fechaAyer)
          .limit(5);
        
        if (visitasAyer && visitasAyer.length > 0) {
          logResult(`⚠️ Se encontraron ${visitasAyer.length} visitas de ayer (${fechaAyer})`, '', 'warning');
          console.log('    Esto podría indicar un problema de zona horaria');
        }
      }
    }
    
    // ============================================
    // CARD 2: ENTREGAS Y SERVICIOS HOY
    // ============================================
    logSection('📦 CARD: Entregas y Servicios Hoy');
    
    const { data: entregasHoyData, count: totalEntregasHoy, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, documento, nombre_completo, fecha_entrada, hora_entrada, estado, created_at', { count: 'exact' })
      .eq('fecha_entrada', fechaHoy);
    
    if (errorEntregas) {
      logResult('❌ Error al obtener entregas', errorEntregas.message, 'error');
    } else {
      logResult('Total entregas de hoy', totalEntregasHoy || 0, 'success');
      
      if (entregasHoyData && entregasHoyData.length > 0) {
        console.log('\n  Detalles de entregas:');
        entregasHoyData.slice(0, 10).forEach((entrega, index) => {
          console.log(`    ${index + 1}. ${entrega.nombre_completo} (${entrega.documento}) | Fecha: ${entrega.fecha_entrada} | Estado: ${entrega.estado}`);
        });
        if (entregasHoyData.length > 10) {
          console.log(`    ... y ${entregasHoyData.length - 10} más`);
        }
      } else {
        logResult('⚠️ No se encontraron entregas para hoy', '', 'warning');
      }
    }
    
    // ============================================
    // CARD 3: VISITAS ACTIVAS
    // ============================================
    logSection('✅ CARD: Visitas Activas');
    
    const { count: visitasActivasCount, error: errorActivas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'activa');
    
    if (errorActivas) {
      logResult('❌ Error al obtener visitas activas', errorActivas.message, 'error');
    } else {
      logResult('Total visitas activas', visitasActivasCount || 0, 'success');
    }
    
    // ============================================
    // CARD 4: ENTREGAS ACTIVAS
    // ============================================
    logSection('✅ CARD: Entregas Activas');
    
    const { count: entregasActivasCount, error: errorEntregasActivas } = await supabase
      .from('entregas_servicios')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'activa');
    
    if (errorEntregasActivas) {
      logResult('❌ Error al obtener entregas activas', errorEntregasActivas.message, 'error');
    } else {
      logResult('Total entregas activas', entregasActivasCount || 0, 'success');
    }
    
    // ============================================
    // VERIFICACIÓN DE FECHAS EN LA BD
    // ============================================
    logSection('🔍 Verificación de Fechas en la Base de Datos');
    
    // Obtener algunas visitas recientes para ver qué fechas tienen
    const { data: visitasRecientes, error: errorRecientes } = await supabase
      .from('visitas')
      .select('id, fecha_visita, created_at, documento_visitante')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (!errorRecientes && visitasRecientes) {
      console.log('\n  Últimas 10 visitas creadas:');
      visitasRecientes.forEach((visita, index) => {
        const fechaCreated = new Date(visita.created_at);
        const fechaCreatedLocal = getLocalDateString(fechaCreated);
        const esHoy = visita.fecha_visita === fechaHoy;
        const esCreatedHoy = fechaCreatedLocal === fechaHoy;
        
        console.log(`    ${index + 1}. Fecha visita: ${visita.fecha_visita} | Created: ${fechaCreatedLocal} | Es hoy: ${esHoy ? '✅' : '❌'} | Created hoy: ${esCreatedHoy ? '✅' : '❌'}`);
      });
    }
    
    // Obtener algunas entregas recientes
    const { data: entregasRecientes, error: errorEntregasRecientes } = await supabase
      .from('entregas_servicios')
      .select('id, fecha_entrada, created_at, documento')
      .order('created_at', { ascending: false })
      .limit(10);
    
    if (!errorEntregasRecientes && entregasRecientes) {
      console.log('\n  Últimas 10 entregas creadas:');
      entregasRecientes.forEach((entrega, index) => {
        const fechaCreated = new Date(entrega.created_at);
        const fechaCreatedLocal = getLocalDateString(fechaCreated);
        const esHoy = entrega.fecha_entrada === fechaHoy;
        const esCreatedHoy = fechaCreatedLocal === fechaHoy;
        
        console.log(`    ${index + 1}. Fecha entrada: ${entrega.fecha_entrada} | Created: ${fechaCreatedLocal} | Es hoy: ${esHoy ? '✅' : '❌'} | Created hoy: ${esCreatedHoy ? '✅' : '❌'}`);
      });
    }
    
    // ============================================
    // RESUMEN FINAL
    // ============================================
    logSection('📋 RESUMEN - Valores que deberían mostrar las Cards');
    
    const visitantesUnicosCount = visitasHoyData ? new Set(
      visitasHoyData.map(v => `${v.documento_visitante}-${v.fecha_visita}`)
    ).size : 0;
    
    logResult('🎯 Visitas Hoy', visitantesUnicosCount, 'success');
    logResult('🎯 Entregas y Servicios Hoy', totalEntregasHoy || 0, 'success');
    logResult('🎯 Visitas Activas', visitasActivasCount || 0, 'success');
    logResult('🎯 Entregas Activas', entregasActivasCount || 0, 'success');
    
    console.log('\n');
    log('✅ Prueba completada', 'green');
    console.log('\n');
    
  } catch (error) {
    console.error('\n❌ Error en la prueba:', error);
    process.exit(1);
  }
}

// Ejecutar la prueba
probarCardsDashboard()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });




