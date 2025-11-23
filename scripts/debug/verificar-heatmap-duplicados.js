#!/usr/bin/env node

/**
 * Script para verificar duplicados y datos inflados en el heatmap
 * Sistema de Control de Acceso V2
 * 
 * Este script replica la lógica del heatmap y verifica:
 * - Si hay duplicados entre entradasalida y visitas
 * - Si hay múltiples entradas de la misma persona en el mismo día
 * - Si los conteos son correctos
 * - Si hay datos inflados
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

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
  console.log('\n' + '='.repeat(70));
  log(title, 'bright');
  console.log('='.repeat(70));
}

function obtenerBloqueHorario(hora) {
  if (hora >= 0 && hora <= 3) return '00:00-03:59';
  if (hora >= 4 && hora <= 7) return '04:00-07:59';
  if (hora >= 8 && hora <= 11) return '08:00-11:59';
  if (hora >= 12 && hora <= 15) return '12:00-15:59';
  if (hora >= 16 && hora <= 19) return '16:00-19:59';
  if (hora >= 20 && hora <= 23) return '20:00-23:59';
  return '00:00-03:59';
}

function obtenerDiaSemana(fecha) {
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return dias[fecha.getDay()];
}

function calcularFechasSemana() {
  const hoy = new Date();
  const diaSemana = hoy.getDay();
  const lunesEstaSemana = new Date(hoy);
  lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
  lunesEstaSemana.setHours(0, 0, 0, 0);
  
  const domingoEstaSemana = new Date(lunesEstaSemana);
  domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
  domingoEstaSemana.setHours(23, 59, 59, 999);
  
  return { fechaInicio: lunesEstaSemana, fechaFin: domingoEstaSemana, lunesEstaSemana };
}

async function verificarHeatmapDuplicados() {
  logSection('🔍 VERIFICACIÓN DE DUPLICADOS EN HEATMAP');
  
  try {
    // 1. Calcular fechas
    const { fechaInicio, fechaFin, lunesEstaSemana } = calcularFechasSemana();
    log(`\n📅 Rango de fechas:`, 'cyan');
    log(`   Desde: ${fechaInicio.toLocaleDateString('es-ES')} ${fechaInicio.toLocaleTimeString('es-ES')}`);
    log(`   Hasta: ${fechaFin.toLocaleDateString('es-ES')} ${fechaFin.toLocaleTimeString('es-ES')}`);
    
    // 2. Obtener visitas para verificación de duplicados
    logSection('1️⃣ OBTENIENDO VISITAS PARA VERIFICACIÓN');
    const { data: visitasParaVerificacion, error: errorVisitasVerif } = await supabase
      .from('visitas')
      .select('documento_visitante, fecha_visita')
      .gte('fecha_visita', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_visita', fechaFin.toISOString().split('T')[0])
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');
    
    if (errorVisitasVerif) {
      log(`❌ Error obteniendo visitas para verificación: ${errorVisitasVerif.message}`, 'red');
      return;
    }
    
    log(`✅ Visitas encontradas para verificación: ${visitasParaVerificacion?.length || 0}`, 'green');
    
    // Crear Set de visitas sincronizadas
    const visitasSincronizadas = new Set();
    visitasParaVerificacion?.forEach(visita => {
      if (visita.documento_visitante && visita.fecha_visita) {
        const clave = `${visita.documento_visitante}_${visita.fecha_visita}`;
        visitasSincronizadas.add(clave);
      }
    });
    log(`✅ Claves de visitas sincronizadas: ${visitasSincronizadas.size}`, 'green');
    
    // 3. Obtener accesos de entradasalida
    logSection('2️⃣ OBTENIENDO ACCESOS DE ENTRADASALIDA');
    const { data: accesosEntradaSalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('fecha', fechaInicio.toISOString())
      .lte('fecha', fechaFin.toISOString())
      .or('i_o.eq.I,i_o.eq.ENTRADA')
      .order('fecha', { ascending: false });
    
    if (errorEntradasalida) {
      log(`❌ Error obteniendo accesos de entradasalida: ${errorEntradasalida.message}`, 'red');
      return;
    }
    
    log(`✅ Total de registros de entradasalida (entradas): ${accesosEntradaSalida?.length || 0}`, 'green');
    
    // Analizar accesos de entradasalida
    const accesosEntradasalidaProcesados = [];
    const duplicadosEntradasalidaVisitas = [];
    const accesosFiltrados = [];
    
    accesosEntradaSalida?.forEach(acceso => {
      const esEntrada = acceso.i_o === 'I' || acceso.i_o === 'ENTRADA';
      
      if (esEntrada && acceso.rut && acceso.rut.trim() !== '') {
        const fecha = new Date(acceso.fecha);
        const fechaStr = fecha.toISOString().split('T')[0];
        const clave = `${acceso.rut}_${fechaStr}`;
        
        accesosEntradasalidaProcesados.push({
          id: acceso.id,
          rut: acceso.rut,
          fecha: acceso.fecha,
          fechaStr,
          clave,
          tipo: 'entradasalida'
        });
        
        // Verificar si está duplicado con visitas
        if (visitasSincronizadas.has(clave)) {
          duplicadosEntradasalidaVisitas.push({
            rut: acceso.rut,
            fecha: fechaStr,
            id_entradasalida: acceso.id,
            tipo: 'entradasalida'
          });
        } else {
          accesosFiltrados.push({
            id: acceso.id,
            fecha: acceso.fecha,
            hora: fecha.getHours(),
            tipo: 'entradasalida',
            nombre: 'Acceso automático',
            rut: acceso.rut
          });
        }
      }
    });
    
    log(`✅ Accesos de entradasalida procesados: ${accesosEntradasalidaProcesados.length}`, 'green');
    log(`⚠️  Duplicados detectados (entradasalida + visitas): ${duplicadosEntradasalidaVisitas.length}`, 'yellow');
    log(`✅ Accesos filtrados (sin duplicados): ${accesosFiltrados.length}`, 'green');
    
    // 4. Obtener visitas
    logSection('3️⃣ OBTENIENDO VISITAS');
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, fecha_visita, hora_entrada, created_at, estado, observaciones')
      .gte('fecha_visita', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_visita', fechaFin.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_visita', { ascending: false });
    
    if (errorVisitas) {
      log(`❌ Error obteniendo visitas: ${errorVisitas.message}`, 'red');
      return;
    }
    
    log(`✅ Total de visitas: ${visitas?.length || 0}`, 'green');
    
    // Procesar visitas
    const ahora = new Date();
    const visitasProcesadas = [];
    
    visitas?.forEach(visita => {
      const horaEntrada = visita.hora_entrada || '00:00:00';
      const horaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
        ? `${horaEntrada}:00` 
        : horaEntrada;
      const fechaCompleta = `${visita.fecha_visita}T${horaCompleta}`;
      const fecha = new Date(fechaCompleta);
      
      if (!isNaN(fecha.getTime()) && fecha <= ahora) {
        visitasProcesadas.push({
          id: visita.id,
          fecha: fechaCompleta,
          hora: fecha.getHours(),
          tipo: 'visita',
          nombre: visita.nombre_visitante,
          rut: visita.documento_visitante
        });
        
        accesosFiltrados.push({
          id: visita.id,
          fecha: fechaCompleta,
          hora: fecha.getHours(),
          tipo: 'visita',
          nombre: visita.nombre_visitante,
          rut: visita.documento_visitante
        });
      }
    });
    
    log(`✅ Visitas procesadas: ${visitasProcesadas.length}`, 'green');
    
    // 5. Obtener entregas y servicios
    logSection('4️⃣ OBTENIENDO ENTREGAS Y SERVICIOS');
    const { data: entregasServicios, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, fecha_entrada, hora_entrada, created_at, estado')
      .gte('fecha_entrada', fechaInicio.toISOString().split('T')[0])
      .lte('fecha_entrada', fechaFin.toISOString().split('T')[0])
      .in('estado', ['completada', 'activa'])
      .order('fecha_entrada', { ascending: false });
    
    if (errorEntregas) {
      log(`❌ Error obteniendo entregas: ${errorEntregas.message}`, 'red');
      return;
    }
    
    log(`✅ Total de entregas: ${entregasServicios?.length || 0}`, 'green');
    
    // Procesar entregas
    const entregasProcesadas = [];
    
    entregasServicios?.forEach(entrega => {
      const horaEntrada = entrega.hora_entrada || '00:00:00';
      const horaCompleta = horaEntrada.includes(':') && horaEntrada.split(':').length === 2 
        ? `${horaEntrada}:00` 
        : horaEntrada;
      const fechaCompleta = `${entrega.fecha_entrada}T${horaCompleta}`;
      const fecha = new Date(fechaCompleta);
      
      if (!isNaN(fecha.getTime()) && fecha <= ahora) {
        entregasProcesadas.push({
          id: entrega.id,
          fecha: fechaCompleta,
          hora: fecha.getHours(),
          tipo: 'entrega_servicio',
          nombre: entrega.nombre_completo,
          rut: entrega.documento
        });
        
        accesosFiltrados.push({
          id: entrega.id,
          fecha: fechaCompleta,
          hora: fecha.getHours(),
          tipo: 'entrega_servicio',
          nombre: entrega.nombre_completo,
          rut: entrega.documento
        });
      }
    });
    
    log(`✅ Entregas procesadas: ${entregasProcesadas.length}`, 'green');
    
    // 6. Verificar duplicados dentro de cada fuente
    logSection('5️⃣ VERIFICANDO DUPLICADOS INTERNOS');
    
    // Duplicados en entradasalida (misma persona, mismo día)
    const duplicadosEntradasalida = {};
    accesosEntradasalidaProcesados.forEach(acceso => {
      const clave = `${acceso.rut}_${acceso.fechaStr}`;
      if (!duplicadosEntradasalida[clave]) {
        duplicadosEntradasalida[clave] = [];
      }
      duplicadosEntradasalida[clave].push(acceso);
    });
    
    const duplicadosEntradasalidaFiltrados = Object.entries(duplicadosEntradasalida)
      .filter(([_, accesos]) => accesos.length > 1)
      .map(([clave, accesos]) => ({ clave, accesos }));
    
    log(`⚠️  Personas con múltiples entradas en entradasalida (mismo día): ${duplicadosEntradasalidaFiltrados.length}`, 'yellow');
    
    // Duplicados en visitas (misma persona, mismo día)
    const duplicadosVisitas = {};
    visitasProcesadas.forEach(visita => {
      const fechaStr = new Date(visita.fecha).toISOString().split('T')[0];
      const clave = `${visita.rut}_${fechaStr}`;
      if (!duplicadosVisitas[clave]) {
        duplicadosVisitas[clave] = [];
      }
      duplicadosVisitas[clave].push(visita);
    });
    
    const duplicadosVisitasFiltrados = Object.entries(duplicadosVisitas)
      .filter(([_, visitas]) => visitas.length > 1)
      .map(([clave, visitas]) => ({ clave, visitas }));
    
    log(`⚠️  Personas con múltiples visitas (mismo día): ${duplicadosVisitasFiltrados.length}`, 'yellow');
    
    // Duplicados en entregas (misma persona, mismo día)
    const duplicadosEntregas = {};
    entregasProcesadas.forEach(entrega => {
      const fechaStr = new Date(entrega.fecha).toISOString().split('T')[0];
      const clave = `${entrega.rut}_${fechaStr}`;
      if (!duplicadosEntregas[clave]) {
        duplicadosEntregas[clave] = [];
      }
      duplicadosEntregas[clave].push(entrega);
    });
    
    const duplicadosEntregasFiltrados = Object.entries(duplicadosEntregas)
      .filter(([_, entregas]) => entregas.length > 1)
      .map(([clave, entregas]) => ({ clave, entregas }));
    
    log(`⚠️  Personas con múltiples entregas (mismo día): ${duplicadosEntregasFiltrados.length}`, 'yellow');
    
    // 7. Resumen final
    logSection('6️⃣ RESUMEN FINAL');
    
    log(`\n📊 TOTALES:`, 'bright');
    log(`   - Registros de entradasalida (entradas): ${accesosEntradaSalida?.length || 0}`, 'cyan');
    log(`   - Visitas: ${visitas?.length || 0}`, 'cyan');
    log(`   - Entregas: ${entregasServicios?.length || 0}`, 'cyan');
    log(`   - Total de accesos combinados (después de filtrado): ${accesosFiltrados.length}`, 'green');
    
    log(`\n⚠️  DUPLICADOS DETECTADOS:`, 'bright');
    log(`   - Entre entradasalida y visitas: ${duplicadosEntradasalidaVisitas.length}`, 'yellow');
    log(`   - Múltiples entradas en entradasalida (mismo día): ${duplicadosEntradasalidaFiltrados.length}`, 'yellow');
    log(`   - Múltiples visitas (mismo día): ${duplicadosVisitasFiltrados.length}`, 'yellow');
    log(`   - Múltiples entregas (mismo día): ${duplicadosEntregasFiltrados.length}`, 'yellow');
    
    // 8. Mostrar detalles de duplicados
    if (duplicadosEntradasalidaVisitas.length > 0) {
      logSection('7️⃣ DETALLES: DUPLICADOS ENTRE ENTRADASALIDA Y VISITAS');
      duplicadosEntradasalidaVisitas.slice(0, 10).forEach((dup, index) => {
        log(`   ${index + 1}. RUT: ${dup.rut} - Fecha: ${dup.fecha}`, 'yellow');
      });
      if (duplicadosEntradasalidaVisitas.length > 10) {
        log(`   ... y ${duplicadosEntradasalidaVisitas.length - 10} más`, 'yellow');
      }
    }
    
    if (duplicadosEntradasalidaFiltrados.length > 0) {
      logSection('8️⃣ DETALLES: MÚLTIPLES ENTRADAS EN ENTRADASALIDA (MISMO DÍA)');
      duplicadosEntradasalidaFiltrados.slice(0, 5).forEach((dup, index) => {
        log(`   ${index + 1}. ${dup.clave}: ${dup.accesos.length} entradas`, 'yellow');
        dup.accesos.forEach(acceso => {
          log(`      - ID: ${acceso.id}, Fecha: ${acceso.fecha}`, 'yellow');
        });
      });
      if (duplicadosEntradasalidaFiltrados.length > 5) {
        log(`   ... y ${duplicadosEntradasalidaFiltrados.length - 5} más`, 'yellow');
      }
    }
    
    if (duplicadosVisitasFiltrados.length > 0) {
      logSection('9️⃣ DETALLES: MÚLTIPLES VISITAS (MISMO DÍA)');
      duplicadosVisitasFiltrados.slice(0, 5).forEach((dup, index) => {
        log(`   ${index + 1}. ${dup.clave}: ${dup.visitas.length} visitas`, 'yellow');
        dup.visitas.forEach(visita => {
          log(`      - ID: ${visita.id}, Nombre: ${visita.nombre}, Fecha: ${new Date(visita.fecha).toLocaleString('es-ES')}`, 'yellow');
        });
      });
      if (duplicadosVisitasFiltrados.length > 5) {
        log(`   ... y ${duplicadosVisitasFiltrados.length - 5} más`, 'yellow');
      }
    }
    
    // 9. Calcular personas únicas vs total de registros
    logSection('🔟 ANÁLISIS: PERSONAS ÚNICAS VS REGISTROS TOTALES');
    
    const personasUnicas = new Set();
    accesosFiltrados.forEach(acceso => {
      if (acceso.rut) {
        const fechaStr = new Date(acceso.fecha).toISOString().split('T')[0];
        const clave = `${acceso.rut}_${fechaStr}`;
        personasUnicas.add(clave);
      }
    });
    
    log(`   - Total de registros procesados: ${accesosFiltrados.length}`, 'cyan');
    log(`   - Personas únicas (RUT + fecha): ${personasUnicas.size}`, 'green');
    log(`   - Diferencia (posibles duplicados): ${accesosFiltrados.length - personasUnicas.size}`, 'yellow');
    
    if (accesosFiltrados.length > personasUnicas.size) {
      log(`\n⚠️  ADVERTENCIA: Hay ${accesosFiltrados.length - personasUnicas.size} registros que podrían ser duplicados`, 'red');
      log(`   Esto significa que algunas personas tienen múltiples accesos en el mismo día.`, 'yellow');
      log(`   Esto puede ser correcto si una persona entra y sale varias veces, pero debe verificarse.`, 'yellow');
    } else {
      log(`\n✅ No se detectaron duplicados adicionales.`, 'green');
    }
    
    logSection('✅ VERIFICACIÓN COMPLETADA');
    
  } catch (error) {
    log(`\n❌ Error en la verificación: ${error.message}`, 'red');
    console.error(error);
  }
}

// Ejecutar verificación
verificarHeatmapDuplicados();




