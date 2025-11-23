/**
 * Script de diagnóstico: Discrepancia entre hora_entrada en app vs BD
 * 
 * PROBLEMA:
 * - La app muestra horas como 16:32:08, 16:10:47
 * - La BD muestra horas como 15:16:55, 15:17:xx
 * - Hay una diferencia de aproximadamente 1 hora
 * 
 * OBJETIVO:
 * - Verificar cómo se guarda fecha en entradasalida
 * - Verificar cómo se convierte en el trigger
 * - Identificar la causa de la discrepancia
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env.local') });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Faltan variables de entorno');
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!supabaseKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnosticar() {
  console.log('🔍 DIAGNÓSTICO: Discrepancia de hora_entrada\n');
  console.log('='.repeat(80));

  try {
    // 1. Verificar estructura de tabla entradasalida
    console.log('\n1️⃣ VERIFICAR ESTRUCTURA DE TABLA entradasalida');
    console.log('-'.repeat(80));
    
    // Verificar estructura usando query directa
    console.log('⚠️  Nota: Verificar estructura manualmente en Supabase SQL Editor');
    console.log('   Ejecutar: SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_name = \'entradasalida\' AND column_name = \'fecha\';');

    // 2. Obtener registros recientes de entradasalida
    console.log('\n2️⃣ REGISTROS RECIENTES EN entradasalida (últimos 5)');
    console.log('-'.repeat(80));
    
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    if (errorEntradasalida) {
      console.error('❌ Error al obtener entradasalida:', errorEntradasalida);
    } else {
      console.log(`Total registros encontrados: ${entradasalida?.length || 0}\n`);
      entradasalida?.forEach((reg, idx) => {
        console.log(`Registro ${idx + 1}:`);
        console.log(`  ID: ${reg.id}`);
        console.log(`  RUT: ${reg.rut}`);
        console.log(`  fecha (raw): ${reg.fecha}`);
        console.log(`  fecha (tipo): ${typeof reg.fecha}`);
        console.log(`  i_o: ${reg.i_o}`);
        console.log(`  created_at: ${reg.created_at}`);
        console.log('');
      });
    }

    // 3. Obtener registros correspondientes en visitas
    console.log('\n3️⃣ REGISTROS CORRESPONDIENTES EN visitas');
    console.log('-'.repeat(80));
    
    if (entradasalida && entradasalida.length > 0) {
      const ruts = entradasalida.map(e => e.rut).filter(Boolean);
      
      const { data: visitas, error: errorVisitas } = await supabase
        .from('visitas')
        .select('id, documento_visitante, fecha_visita, hora_entrada, hora_salida, estado, created_at, observaciones')
        .in('documento_visitante', ruts)
        .order('created_at', { ascending: false })
        .limit(10);

      if (errorVisitas) {
        console.error('❌ Error al obtener visitas:', errorVisitas);
      } else {
        console.log(`Total visitas encontradas: ${visitas?.length || 0}\n`);
        visitas?.forEach((visita, idx) => {
          console.log(`Visita ${idx + 1}:`);
          console.log(`  ID: ${visita.id}`);
          console.log(`  Documento: ${visita.documento_visitante}`);
          console.log(`  fecha_visita: ${visita.fecha_visita}`);
          console.log(`  hora_entrada: ${visita.hora_entrada}`);
          console.log(`  hora_salida: ${visita.hora_salida}`);
          console.log(`  estado: ${visita.estado}`);
          console.log(`  created_at: ${visita.created_at}`);
          console.log(`  observaciones: ${visita.observaciones?.substring(0, 100)}...`);
          console.log('');
        });
      }

      // 4. Comparar fecha vs hora_entrada
      console.log('\n4️⃣ COMPARACIÓN: fecha (entradasalida) vs hora_entrada (visitas)');
      console.log('-'.repeat(80));
      
      for (const entrada of entradasalida.slice(0, 3)) {
        const visitaCorrespondiente = visitas?.find(
          v => v.documento_visitante === entrada.rut && 
          v.observaciones?.includes(`ID: ${entrada.id}`)
        );

        if (visitaCorrespondiente) {
          console.log(`\nEntrada ID ${entrada.id}:`);
          console.log(`  fecha (entradasalida): ${entrada.fecha}`);
          console.log(`  hora_entrada (visitas): ${visitaCorrespondiente.hora_entrada}`);
          
          // Intentar extraer hora de fecha
          if (entrada.fecha) {
            const fechaObj = new Date(entrada.fecha);
            const horaExtraida = fechaObj.toTimeString().split(' ')[0];
            console.log(`  hora extraída de fecha: ${horaExtraida}`);
            
            // Comparar
            if (visitaCorrespondiente.hora_entrada) {
              const horaBD = visitaCorrespondiente.hora_entrada.substring(0, 8); // HH:MM:SS
              const diferencia = calcularDiferenciaHoras(horaBD, horaExtraida);
              console.log(`  ⚠️  DIFERENCIA: ${diferencia} horas`);
            }
          }
        }
      }
    }

    // 5. Verificar trigger actual
    console.log('\n5️⃣ VERIFICAR TRIGGER ACTUAL');
    console.log('-'.repeat(80));
    
    // Verificar trigger usando query directa
    console.log('⚠️  Nota: Verificar trigger manualmente en Supabase SQL Editor');
    console.log('   Ejecutar: SELECT t.tgname, p.proname FROM pg_trigger t JOIN pg_class c ON t.tgrelid = c.oid JOIN pg_proc p ON t.tgfoid = p.oid WHERE c.relname = \'entradasalida\' AND t.tgname LIKE \'%sync%\';');

    // 6. Resumen y recomendaciones
    console.log('\n6️⃣ RESUMEN Y RECOMENDACIONES');
    console.log('='.repeat(80));
    console.log(`
PROBLEMA IDENTIFICADO:
- Las horas en la app (16:32:08) no coinciden con las horas en la BD (15:16:55)
- Diferencia aproximada: 1 hora

POSIBLES CAUSAS:
1. El campo fecha en entradasalida está en UTC y el trigger no lo convierte correctamente
2. El trigger usa timezone() pero la conversión no es correcta
3. La aplicación está mostrando las horas en una zona horaria diferente

SOLUCIÓN RECOMENDADA:
1. Verificar el tipo de dato de fecha en entradasalida
2. Ajustar el trigger para convertir correctamente a zona horaria de Chile
3. Asegurar que hora_entrada se guarde en la misma zona horaria que se muestra en la app
    `);

  } catch (error) {
    console.error('❌ Error en diagnóstico:', error);
  }
}

function calcularDiferenciaHoras(hora1, hora2) {
  const [h1, m1, s1] = hora1.split(':').map(Number);
  const [h2, m2, s2] = hora2.split(':').map(Number);
  
  const minutos1 = h1 * 60 + m1;
  const minutos2 = h2 * 60 + m2;
  
  const diferencia = minutos1 - minutos2;
  const horas = Math.floor(Math.abs(diferencia) / 60);
  const minutos = Math.abs(diferencia) % 60;
  
  return `${diferencia >= 0 ? '+' : '-'}${horas}:${minutos.toString().padStart(2, '0')}`;
}

diagnosticar()
  .then(() => {
    console.log('\n✅ Diagnóstico completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });

