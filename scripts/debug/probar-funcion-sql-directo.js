/**
 * Script para probar la función SQL directamente y ver qué está pasando
 */

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function probarFuncion() {
  console.log('\n🔍 PROBANDO FUNCIÓN SQL DIRECTAMENTE\n');
  console.log('='.repeat(60));
  
  // 1. Probar la función RPC
  console.log('\n1️⃣ Llamando get_total_visitas_hoy() via RPC:');
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_total_visitas_hoy');
  
  if (rpcError) {
    console.log(`   ❌ Error: ${rpcError.message}`);
    console.log(`   Código: ${rpcError.code}`);
    console.log(`   Detalles: ${JSON.stringify(rpcError, null, 2)}`);
  } else {
    console.log(`   ✅ Retorna: ${rpcData}`);
    console.log(`   Tipo: ${typeof rpcData}`);
  }
  
  // 2. Contar manualmente con CURRENT_DATE
  console.log('\n2️⃣ Contando manualmente visitas de CURRENT_DATE:');
  
  // Obtener visitas recientes para ver qué fecha tienen
  const { data: visitasRecientes } = await supabase
    .from('visitas')
    .select('fecha_visita, documento_visitante')
    .order('created_at', { ascending: false })
    .limit(20);
  
  if (visitasRecientes) {
    console.log(`   Total visitas recientes obtenidas: ${visitasRecientes.length}`);
    
    // Agrupar por fecha
    const porFecha = {};
    visitasRecientes.forEach(v => {
      const fecha = v.fecha_visita;
      porFecha[fecha] = (porFecha[fecha] || 0) + 1;
    });
    
    console.log('\n   Visitas por fecha:');
    Object.entries(porFecha).forEach(([fecha, count]) => {
      console.log(`      ${fecha}: ${count} visitas`);
    });
    
    // Contar las del 18-11-2025
    const visitas18 = visitasRecientes.filter(v => v.fecha_visita === '2025-11-18');
    console.log(`\n   Visitas del 2025-11-18: ${visitas18.length}`);
    
    // Contar visitantes únicos del 18
    const visitantesUnicos18 = new Set(visitas18.map(v => v.documento_visitante));
    console.log(`   Visitantes únicos del 18: ${visitantesUnicos18.size}`);
  }
  
  // 3. Verificar si la función existe
  console.log('\n3️⃣ Verificando estructura de la función:');
  console.log('   (La función debería contar visitas donde fecha_visita = CURRENT_DATE)');
  console.log('   (CURRENT_DATE en el servidor debería ser 2025-11-18 si estamos en esa fecha)');
  
  // 4. Probar consulta SQL directa equivalente
  console.log('\n4️⃣ Probando consulta equivalente manual:');
  const { count: countManual, error: errorManual } = await supabase
    .from('visitas')
    .select('*', { count: 'exact', head: true })
    .eq('fecha_visita', '2025-11-18');
  
  if (errorManual) {
    console.log(`   ❌ Error: ${errorManual.message}`);
  } else {
    console.log(`   ✅ Total visitas con fecha_visita = '2025-11-18': ${countManual || 0}`);
  }
  
  // 5. Verificar si hay problema con la función
  console.log('\n5️⃣ DIAGNÓSTICO:');
  if (rpcData === 0 && countManual > 0) {
    console.log('   ❌ PROBLEMA DETECTADO:');
    console.log(`      - La función SQL retorna: ${rpcData}`);
    console.log(`      - Pero hay ${countManual} visitas del 18-11-2025`);
    console.log('   💡 Posibles causas:');
    console.log('      1. La función usa CURRENT_DATE que puede ser diferente a 2025-11-18');
    console.log('      2. La función tiene un bug en su lógica');
    console.log('      3. La función no existe o está mal definida');
    console.log('\n   🔧 SOLUCIÓN:');
    console.log('      Ejecutar el script: scripts/database/diagnostico-y-fix-trigger-dashboard.sql');
    console.log('      Esto corregirá la función para que cuente correctamente');
  } else if (rpcData === countManual) {
    console.log('   ✅ La función retorna el mismo valor que el conteo manual');
  } else {
    console.log(`   ⚠️ Diferencia: Función=${rpcData}, Manual=${countManual}`);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n✅ Verificación completada\n');
}

probarFuncion().catch(console.error);






