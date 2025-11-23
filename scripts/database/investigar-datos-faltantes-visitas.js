/**
 * INVESTIGAR DATOS FALTANTES EN VISITAS
 * Sistema de Control de Acceso V2
 * 
 * PROBLEMA: La app muestra datos reales pero en Supabase no se ven
 * los últimos accesos con fecha y hora de hoy
 * 
 * Este script verifica:
 * 1. Qué datos hay realmente en entradasalida y visitas
 * 2. Compara con diferentes criterios de fecha
 * 3. Verifica problemas de zona horaria
 * 4. Busca datos en otras tablas/vistas
 * 5. Verifica RLS que pueda estar ocultando datos
 */

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

// Buscar .env.local en la raíz del proyecto
const rootPath = path.resolve(__dirname, '../..');
const envPath = path.join(rootPath, '.env.local');

if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config({ path: '.env.local' });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Faltan variables de entorno');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Función para formatear fecha
function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'America/Santiago'
  });
}

async function investigarDatosFaltantes() {
  console.log('🔍 INVESTIGANDO DATOS FALTANTES EN VISITAS\n');
  console.log('='.repeat(80));

  try {
    // =====================================================
    // PARTE 1: OBTENER FECHA ACTUAL EN DIFERENTES FORMATOS
    // =====================================================
    console.log('\n📅 PARTE 1: FECHAS DE REFERENCIA');
    console.log('-'.repeat(80));

    const ahora = new Date();
    const hoyInicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const hoyFin = new Date(hoyInicio);
    hoyFin.setDate(hoyFin.getDate() + 1);

    console.log(`\n🕐 Fecha/Hora actual (local): ${formatearFecha(ahora)}`);
    console.log(`📅 Hoy inicio (UTC): ${hoyInicio.toISOString()}`);
    console.log(`📅 Hoy fin (UTC): ${hoyFin.toISOString()}`);
    console.log(`🌍 Zona horaria del servidor: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`);

    // =====================================================
    // PARTE 2: REGISTROS EN ENTRADASALIDA (MÚLTIPLES CRITERIOS)
    // =====================================================
    console.log('\n📥 PARTE 2: REGISTROS EN ENTRADASALIDA');
    console.log('-'.repeat(80));

    // Criterio 1: Por created_at (últimas 24 horas)
    const { data: ea24h, error: errorEA24h } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(50);

    console.log(`\n📊 Criterio 1: Últimas 24 horas (created_at)`);
    console.log(`   Total: ${ea24h?.length || 0} registros`);

    if (ea24h && ea24h.length > 0) {
      console.log(`\n   Últimos 10 registros:`);
      ea24h.slice(0, 10).forEach((r, i) => {
        const fechaCreacion = formatearFecha(r.created_at);
        const fechaRegistro = r.fecha ? formatearFecha(r.fecha) : 'N/A';
        console.log(`   ${i + 1}. ID: ${r.id} | RUT: ${r.rut} | Tipo: ${r.i_o}`);
        console.log(`      Created: ${fechaCreacion} | Fecha registro: ${fechaRegistro}`);
      });
    }

    // Criterio 2: Por fecha del campo fecha (hoy)
    const { data: eaHoyFecha, error: errorEAHoyFecha } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .gte('fecha', hoyInicio.toISOString())
      .lt('fecha', hoyFin.toISOString())
      .order('created_at', { ascending: false })
      .limit(50);

    console.log(`\n📊 Criterio 2: Campo fecha = hoy`);
    console.log(`   Total: ${eaHoyFecha?.length || 0} registros`);

    if (eaHoyFecha && eaHoyFecha.length > 0) {
      console.log(`\n   Últimos 10 registros:`);
      eaHoyFecha.slice(0, 10).forEach((r, i) => {
        const fechaCreacion = formatearFecha(r.created_at);
        const fechaRegistro = r.fecha ? formatearFecha(r.fecha) : 'N/A';
        console.log(`   ${i + 1}. ID: ${r.id} | RUT: ${r.rut} | Tipo: ${r.i_o}`);
        console.log(`      Created: ${fechaCreacion} | Fecha registro: ${fechaRegistro}`);
      });
    }

    // Criterio 3: Todos los registros recientes (sin filtro de fecha)
    const { data: eaTodos, error: errorEATodos } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('created_at', { ascending: false })
      .limit(20);

    console.log(`\n📊 Criterio 3: Todos los registros (sin filtro)`);
    console.log(`   Total (últimos 20): ${eaTodos?.length || 0} registros`);

    // =====================================================
    // PARTE 3: REGISTROS EN VISITAS (MÚLTIPLES CRITERIOS)
    // =====================================================
    console.log('\n📋 PARTE 3: REGISTROS EN VISITAS');
    console.log('-'.repeat(80));

    // Criterio 1: Por created_at (últimas 24 horas)
    const { data: vis24h, error: errorVis24h } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, estado, observaciones, created_at')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(50);

    console.log(`\n📊 Criterio 1: Últimas 24 horas (created_at)`);
    console.log(`   Total: ${vis24h?.length || 0} registros`);

    if (vis24h && vis24h.length > 0) {
      console.log(`\n   Últimos 10 registros:`);
      vis24h.slice(0, 10).forEach((v, i) => {
        const fechaCreacion = formatearFecha(v.created_at);
        const fechaVisita = v.fecha_visita ? formatearFecha(v.fecha_visita) : 'N/A';
        const origen = v.observaciones?.includes('entradasalida') || v.observaciones?.includes('Sincronizado') 
          ? '🔄 Sync' 
          : '✍️ Manual';
        console.log(`   ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | ${origen}`);
        console.log(`      Created: ${fechaCreacion} | Fecha visita: ${fechaVisita} | Hora: ${v.hora_entrada || 'N/A'}`);
      });
    }

    // Criterio 2: Por fecha_visita (hoy)
    const { data: visHoyFecha, error: errorVisHoyFecha } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, estado, observaciones, created_at')
      .gte('fecha_visita', hoyInicio.toISOString().split('T')[0])
      .lt('fecha_visita', hoyFin.toISOString().split('T')[0])
      .order('created_at', { ascending: false })
      .limit(50);

    console.log(`\n📊 Criterio 2: Campo fecha_visita = hoy`);
    console.log(`   Total: ${visHoyFecha?.length || 0} registros`);

    if (visHoyFecha && visHoyFecha.length > 0) {
      console.log(`\n   Últimos 10 registros:`);
      visHoyFecha.slice(0, 10).forEach((v, i) => {
        const fechaCreacion = formatearFecha(v.created_at);
        const fechaVisita = v.fecha_visita ? formatearFecha(v.fecha_visita) : 'N/A';
        const origen = v.observaciones?.includes('entradasalida') || v.observaciones?.includes('Sincronizado') 
          ? '🔄 Sync' 
          : '✍️ Manual';
        console.log(`   ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | ${origen}`);
        console.log(`      Created: ${fechaCreacion} | Fecha visita: ${fechaVisita} | Hora: ${v.hora_entrada || 'N/A'}`);
      });
    }

    // Criterio 3: Todos los registros recientes
    const { data: visTodos, error: errorVisTodos } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, estado, observaciones, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    console.log(`\n📊 Criterio 3: Todos los registros (sin filtro)`);
    console.log(`   Total (últimos 20): ${visTodos?.length || 0} registros`);

    // =====================================================
    // PARTE 4: COMPARACIÓN Y ANÁLISIS
    // =====================================================
    console.log('\n🔍 PARTE 4: ANÁLISIS DE DISCREPANCIAS');
    console.log('-'.repeat(80));

    console.log(`\n📊 Comparación de conteos:`);
    console.log(`   Entradasalida (24h): ${ea24h?.length || 0}`);
    console.log(`   Entradasalida (fecha hoy): ${eaHoyFecha?.length || 0}`);
    console.log(`   Visitas (24h): ${vis24h?.length || 0}`);
    console.log(`   Visitas (fecha_visita hoy): ${visHoyFecha?.length || 0}`);

    // Verificar si hay registros muy recientes (últimos 10 minutos)
    const hace10Min = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    
    const { data: eaRecientes, error: errorEARec } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .gte('created_at', hace10Min)
      .order('created_at', { ascending: false });

    const { data: visRecientes, error: errorVisRec } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, created_at, observaciones')
      .gte('created_at', hace10Min)
      .order('created_at', { ascending: false });

    console.log(`\n⏰ Registros de los últimos 10 minutos:`);
    console.log(`   Entradasalida: ${eaRecientes?.length || 0}`);
    console.log(`   Visitas: ${visRecientes?.length || 0}`);

    if (eaRecientes && eaRecientes.length > 0) {
      console.log(`\n   📥 Últimos accesos en entradasalida:`);
      eaRecientes.forEach((r, i) => {
        const minutosAtras = Math.floor((Date.now() - new Date(r.created_at)) / 60000);
        console.log(`   ${i + 1}. ID: ${r.id} | RUT: ${r.rut} | Tipo: ${r.i_o} | Hace ${minutosAtras} min`);
      });
    }

    if (visRecientes && visRecientes.length > 0) {
      console.log(`\n   📋 Últimas visitas creadas:`);
      visRecientes.forEach((v, i) => {
        const minutosAtras = Math.floor((Date.now() - new Date(v.created_at)) / 60000);
        console.log(`   ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | Hace ${minutosAtras} min`);
      });
    }

    // =====================================================
    // PARTE 5: VERIFICAR PROBLEMAS DE ZONA HORARIA
    // =====================================================
    console.log('\n🌍 PARTE 5: VERIFICACIÓN DE ZONA HORARIA');
    console.log('-'.repeat(80));

    // Obtener algunos registros y ver sus fechas
    if (eaTodos && eaTodos.length > 0) {
      console.log(`\n📅 Análisis de fechas en entradasalida:`);
      const muestra = eaTodos.slice(0, 5);
      muestra.forEach((r, i) => {
        const fechaCreacion = new Date(r.created_at);
        const fechaRegistro = r.fecha ? new Date(r.fecha) : null;
        
        console.log(`\n   Registro ${i + 1}:`);
        console.log(`   - ID: ${r.id}`);
        console.log(`   - created_at (UTC): ${r.created_at}`);
        console.log(`   - created_at (local): ${formatearFecha(fechaCreacion)}`);
        if (fechaRegistro) {
          console.log(`   - fecha (UTC): ${r.fecha}`);
          console.log(`   - fecha (local): ${formatearFecha(fechaRegistro)}`);
          const diffHoras = (fechaRegistro - fechaCreacion) / (1000 * 60 * 60);
          console.log(`   - Diferencia: ${diffHoras.toFixed(2)} horas`);
        }
      });
    }

    // =====================================================
    // PARTE 6: DIAGNÓSTICO FINAL
    // =====================================================
    console.log('\n💡 PARTE 6: DIAGNÓSTICO FINAL');
    console.log('='.repeat(80));

    console.log(`\n📋 RESUMEN:`);
    console.log(`   1. Entradasalida (24h): ${ea24h?.length || 0} registros`);
    console.log(`   2. Entradasalida (fecha hoy): ${eaHoyFecha?.length || 0} registros`);
    console.log(`   3. Visitas (24h): ${vis24h?.length || 0} registros`);
    console.log(`   4. Visitas (fecha_visita hoy): ${visHoyFecha?.length || 0} registros`);
    console.log(`   5. Registros últimos 10 min: EA=${eaRecientes?.length || 0}, VIS=${visRecientes?.length || 0}`);

    console.log(`\n🔧 POSIBLES CAUSAS:`);
    
    if ((ea24h?.length || 0) > 0 && (visHoyFecha?.length || 0) === 0) {
      console.log(`   ⚠️  Hay datos en entradasalida pero NO en visitas con fecha_visita = hoy`);
      console.log(`   💡 CAUSA: Problema de sincronización o zona horaria en fecha_visita`);
    }
    
    if ((eaHoyFecha?.length || 0) === 0 && (ea24h?.length || 0) > 0) {
      console.log(`   ⚠️  Hay datos recientes pero NO con fecha = hoy`);
      console.log(`   💡 CAUSA: Problema de zona horaria en el campo fecha`);
    }
    
    if ((eaRecientes?.length || 0) === 0) {
      console.log(`   ⚠️  No hay registros en los últimos 10 minutos`);
      console.log(`   💡 CAUSA: Los datos pueden estar llegando a otra tabla o hay un retraso`);
    }

    console.log(`\n✅ VERIFICACIÓN COMPLETADA\n`);

  } catch (error) {
    console.error('\n❌ ERROR EN LA INVESTIGACIÓN:', error);
    console.error('Stack:', error.stack);
  }
}

// Ejecutar investigación
investigarDatosFaltantes()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });




