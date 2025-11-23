/**
 * Script para aplicar la corrección de la función dashboard
 * y verificar que funciona correctamente
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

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

async function aplicarCorreccion() {
  console.clear();
  log('\n🔧 APLICANDO CORRECCIÓN: Función Dashboard\n', 'bright');
  console.log('='.repeat(60));
  
  // Función SQL corregida
  const funcionSQL = `
CREATE OR REPLACE FUNCTION get_total_visitas_hoy()
RETURNS BIGINT AS $$
DECLARE
    fecha_hoy DATE;
    fecha_hoy_inicio TIMESTAMP;
    fecha_hoy_fin TIMESTAMP;
    visitas_count BIGINT;
    entradasalida_no_sync_count BIGINT;
BEGIN
    -- Obtener fecha de hoy
    fecha_hoy := CURRENT_DATE;
    fecha_hoy_inicio := fecha_hoy::TIMESTAMP;
    fecha_hoy_fin := (fecha_hoy + INTERVAL '1 day')::TIMESTAMP;
    
    -- 1. Contar TODAS las visitas de hoy (sin filtros complejos que puedan fallar)
    SELECT COUNT(*) INTO visitas_count
    FROM visitas
    WHERE fecha_visita = fecha_hoy;
    
    -- 2. Contar registros de entradasalida de hoy que NO están sincronizados
    -- Solo contar ENTRADAS (i_o = 'I' o 'ENTRADA'), no salidas
    SELECT COUNT(*) INTO entradasalida_no_sync_count
    FROM entradasalida es
    WHERE es.fecha >= fecha_hoy_inicio
      AND es.fecha < fecha_hoy_fin
      AND es.rut IS NOT NULL
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
      AND NOT EXISTS (
          SELECT 1 
          FROM visitas v
          WHERE v.documento_visitante = es.rut
            AND v.fecha_visita = fecha_hoy
            AND (
                v.observaciones LIKE '%entradasalida%' 
                OR v.observaciones LIKE '%Sincronizado%'
                OR v.observaciones LIKE '%sincronizado%'
                OR v.observaciones LIKE '%Ingreso sincronizado%'
            )
      );
    
    -- Retornar total sin duplicados (siempre un número, nunca NULL)
    RETURN COALESCE(visitas_count, 0) + COALESCE(entradasalida_no_sync_count, 0);
END;
$$ LANGUAGE plpgsql;
  `.trim();
  
  log('\n1️⃣ Aplicando corrección de la función...', 'cyan');
  
  try {
    // Intentar ejecutar usando rpc si está disponible
    const { data: rpcData, error: rpcError } = await supabase.rpc('exec_sql', { sql: funcionSQL });
    
    if (rpcError) {
      // Si no existe exec_sql, mostrar instrucciones manuales
      log('\n⚠️  No se puede ejecutar SQL automáticamente', 'yellow');
      log('   La función exec_sql no está disponible en tu instancia de Supabase', 'yellow');
      log('\n📋 INSTRUCCIONES MANUALES:', 'bright');
      log('   1. Abre Supabase SQL Editor', 'cyan');
      log('   2. Copia y pega el siguiente SQL:', 'cyan');
      log('   3. Ejecuta el script', 'cyan');
      log('\n' + '─'.repeat(60), 'cyan');
      console.log(funcionSQL);
      log('─'.repeat(60) + '\n', 'cyan');
      
      log('   O ejecuta el archivo completo:', 'yellow');
      log('   scripts/database/corregir-funcion-dashboard-completo.sql\n', 'yellow');
      
      return false;
    } else {
      log('   ✅ Función actualizada exitosamente', 'green');
      return true;
    }
  } catch (error) {
    log(`   ❌ Error: ${error.message}`, 'red');
    log('\n   💡 Ejecuta el script SQL manualmente en Supabase', 'yellow');
    return false;
  }
}

async function verificarCorreccion() {
  log('\n2️⃣ Verificando que la corrección funciona...', 'cyan');
  
  // Obtener fecha actual
  const hoy = new Date();
  const fechaHoy = hoy.toISOString().split('T')[0];
  
  // Probar la función
  const { data: funcionResult, error: funcionError } = await supabase.rpc('get_total_visitas_hoy');
  
  if (funcionError) {
    log(`   ❌ Error: ${funcionError.message}`, 'red');
    return false;
  }
  
  log(`   ✅ Función ejecutada: retorna ${funcionResult}`, 'green');
  
  // Contar manualmente
  const { count: countVisitas } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', fechaHoy);
  
  log(`   📊 Visitas en tabla: ${countVisitas || 0}`, 'cyan');
  
  // Verificar
  if (funcionResult >= (countVisitas || 0)) {
    log('   ✅ La función retorna un valor válido', 'green');
    if (funcionResult === countVisitas) {
      log('   ✅ Coincide exactamente con el conteo manual', 'green');
    } else {
      log(`   ℹ️  Diferencia: ${funcionResult - countVisitas} (puede ser entradasalida no sincronizadas)`, 'cyan');
    }
    return true;
  } else {
    log('   ❌ La función retorna menos que las visitas - Hay un problema', 'red');
    return false;
  }
}

async function main() {
  const aplicado = await aplicarCorreccion();
  
  if (aplicado) {
    // Esperar un momento para que se aplique
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const verificado = await verificarCorreccion();
    
    console.log('\n' + '='.repeat(60));
    if (verificado) {
      log('\n✅ CORRECCIÓN APLICADA Y VERIFICADA EXITOSAMENTE\n', 'green');
      log('   La función dashboard ahora cuenta correctamente los accesos', 'green');
    } else {
      log('\n⚠️  CORRECCIÓN APLICADA PERO HAY PROBLEMAS\n', 'yellow');
      log('   Ejecuta el script de verificación para más detalles:', 'yellow');
      log('   node scripts/debug/verificar-correccion-dashboard.js\n', 'yellow');
    }
  } else {
    log('\n📝 SIGUIENTE PASO:', 'bright');
    log('   Ejecuta el script SQL en Supabase SQL Editor', 'cyan');
    log('   Luego ejecuta: node scripts/debug/verificar-correccion-dashboard.js\n', 'cyan');
  }
}

main().catch(console.error);






