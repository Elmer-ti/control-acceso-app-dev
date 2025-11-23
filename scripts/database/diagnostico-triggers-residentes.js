/**
 * Diagnóstico: Triggers y Registros de Residentes
 * 
 * PROBLEMA:
 * - Los datos no aparecen en Supabase Table Editor
 * - Un residente está haciendo los ingresos
 * - Posible problema con triggers mezclando datos
 * 
 * OBJETIVO:
 * - Verificar todos los triggers en entradasalida
 * - Verificar cómo se insertan los datos de residentes
 * - Identificar si hay conflictos o problemas
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env.local') });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Faltan variables de entorno');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnosticarTriggersResidentes() {
  console.log('🔍 DIAGNÓSTICO: TRIGGERS Y REGISTROS DE RESIDENTES\n');
  console.log('='.repeat(80));

  try {
    // 1. Verificar registros recientes en entradasalida
    console.log('\n1️⃣ REGISTROS RECIENTES EN entradasalida (últimos 10)');
    console.log('-'.repeat(80));
    
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('created_at', { ascending: false })
      .limit(10);

    if (errorEntradasalida) {
      console.error('❌ Error al obtener entradasalida:', errorEntradasalida);
    } else {
      console.log(`Total registros encontrados: ${entradasalida?.length || 0}\n`);
      entradasalida?.forEach((reg, idx) => {
        console.log(`Registro ${idx + 1}:`);
        console.log(`  ID: ${reg.id}`);
        console.log(`  RUT: ${reg.rut}`);
        console.log(`  fecha: ${reg.fecha}`);
        console.log(`  i_o: ${reg.i_o}`);
        console.log(`  created_at: ${reg.created_at}`);
        console.log('');
      });
    }

    // 2. Verificar si estos RUTs son residentes
    console.log('\n2️⃣ VERIFICAR SI LOS RUTs SON RESIDENTES');
    console.log('-'.repeat(80));
    
    if (entradasalida && entradasalida.length > 0) {
      const ruts = [...new Set(entradasalida.map(e => e.rut).filter(Boolean))];
      
      const { data: residentes, error: errorResidentes } = await supabase
        .from('residentes')
        .select('id, documento, nombre, apellido_paterno, apellido_materno, estado')
        .in('documento', ruts);

      if (errorResidentes) {
        console.error('❌ Error al obtener residentes:', errorResidentes);
      } else {
        console.log(`Total residentes encontrados: ${residentes?.length || 0}\n`);
        residentes?.forEach((res, idx) => {
          console.log(`Residente ${idx + 1}:`);
          console.log(`  ID: ${res.id}`);
          console.log(`  Documento: ${res.documento}`);
          console.log(`  Nombre: ${res.nombre} ${res.apellido_paterno || ''} ${res.apellido_materno || ''}`);
          console.log(`  Estado: ${res.estado}`);
          console.log('');
        });

        // Verificar qué RUTs NO son residentes
        const rutsResidentes = residentes?.map(r => r.documento) || [];
        const rutsNoResidentes = ruts.filter(rut => !rutsResidentes.includes(rut));
        
        if (rutsNoResidentes.length > 0) {
          console.log('⚠️  RUTs que NO son residentes:');
          rutsNoResidentes.forEach(rut => console.log(`  - ${rut}`));
        }
      }
    }

    // 3. Verificar registros correspondientes en visitas
    console.log('\n3️⃣ REGISTROS CORRESPONDIENTES EN visitas');
    console.log('-'.repeat(80));
    
    if (entradasalida && entradasalida.length > 0) {
      const ruts = [...new Set(entradasalida.map(e => e.rut).filter(Boolean))];
      
      const { data: visitas, error: errorVisitas } = await supabase
        .from('visitas')
        .select('id, documento_visitante, fecha_visita, hora_entrada, hora_salida, estado, created_at, observaciones')
        .in('documento_visitante', ruts)
        .order('created_at', { ascending: false })
        .limit(20);

      if (errorVisitas) {
        console.error('❌ Error al obtener visitas:', errorVisitas);
      } else {
        console.log(`Total visitas encontradas: ${visitas?.length || 0}\n`);
        
        // Agrupar por RUT
        const visitasPorRut = {};
        visitas?.forEach(visita => {
          const rut = visita.documento_visitante;
          if (!visitasPorRut[rut]) {
            visitasPorRut[rut] = [];
          }
          visitasPorRut[rut].push(visita);
        });

        Object.keys(visitasPorRut).forEach(rut => {
          console.log(`\nRUT: ${rut} - Total visitas: ${visitasPorRut[rut].length}`);
          visitasPorRut[rut].slice(0, 3).forEach((visita, idx) => {
            console.log(`  Visita ${idx + 1} (ID: ${visita.id}):`);
            console.log(`    fecha_visita: ${visita.fecha_visita}`);
            console.log(`    hora_entrada: ${visita.hora_entrada}`);
            console.log(`    estado: ${visita.estado}`);
            console.log(`    created_at: ${visita.created_at}`);
            console.log(`    observaciones: ${visita.observaciones?.substring(0, 80)}...`);
          });
        });
      }
    }

    // 4. Comparar entradasalida vs visitas
    console.log('\n4️⃣ COMPARACIÓN: entradasalida vs visitas');
    console.log('-'.repeat(80));
    
    if (entradasalida && entradasalida.length > 0) {
      console.log('\nVerificando sincronización:\n');
      
      for (const entrada of entradasalida.slice(0, 5)) {
        const { data: visitasCorrespondientes } = await supabase
          .from('visitas')
          .select('id, documento_visitante, fecha_visita, hora_entrada, observaciones')
          .eq('documento_visitante', entrada.rut)
          .like('observaciones', `%ID: ${entrada.id}%`)
          .limit(1);

        if (visitasCorrespondientes && visitasCorrespondientes.length > 0) {
          const visita = visitasCorrespondientes[0];
          console.log(`✅ Entrada ID ${entrada.id} → Visita ID ${visita.id}`);
          console.log(`   fecha: ${entrada.fecha} → fecha_visita: ${visita.fecha_visita}`);
          if (entrada.fecha && visita.hora_entrada) {
            const horaEntrada = new Date(entrada.fecha).toTimeString().split(' ')[0].substring(0, 8);
            console.log(`   hora: ${horaEntrada} → hora_entrada: ${visita.hora_entrada}`);
            console.log(`   ${horaEntrada === visita.hora_entrada ? '✅ COINCIDE' : '❌ NO COINCIDE'}`);
          }
        } else {
          console.log(`❌ Entrada ID ${entrada.id} → NO tiene visita correspondiente`);
          console.log(`   RUT: ${entrada.rut}, fecha: ${entrada.fecha}, i_o: ${entrada.i_o}`);
        }
      }
    }

    // 5. Verificar registros de HOY
    console.log('\n5️⃣ REGISTROS DE HOY');
    console.log('-'.repeat(80));
    
    const hoy = new Date().toISOString().split('T')[0];
    
    const { data: entradasalidaHoy, error: errorHoy } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('created_at', `${hoy}T00:00:00`)
      .order('created_at', { ascending: false });

    const { data: visitasHoy, error: errorVisitasHoy } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, created_at')
      .eq('fecha_visita', hoy)
      .order('created_at', { ascending: false });

    console.log(`\nEntradasalida de hoy: ${entradasalidaHoy?.length || 0} registros`);
    console.log(`Visitas de hoy: ${visitasHoy?.length || 0} registros`);

    if (entradasalidaHoy && entradasalidaHoy.length > 0) {
      console.log('\nÚltimas 5 entradas de hoy:');
      entradasalidaHoy.slice(0, 5).forEach((entrada, idx) => {
        console.log(`  ${idx + 1}. ID: ${entrada.id}, RUT: ${entrada.rut}, fecha: ${entrada.fecha}, created_at: ${entrada.created_at}`);
      });
    }

    if (visitasHoy && visitasHoy.length > 0) {
      console.log('\nÚltimas 5 visitas de hoy:');
      visitasHoy.slice(0, 5).forEach((visita, idx) => {
        console.log(`  ${idx + 1}. ID: ${visita.id}, Documento: ${visita.documento_visitante}, fecha_visita: ${visita.fecha_visita}, hora_entrada: ${visita.hora_entrada}`);
      });
    }

    // 6. Resumen y recomendaciones
    console.log('\n6️⃣ RESUMEN Y RECOMENDACIONES');
    console.log('='.repeat(80));
    console.log(`
DIAGNÓSTICO COMPLETADO:

PROBLEMA IDENTIFICADO:
- Los datos pueden no aparecer en Supabase Table Editor por:
  1. Caché del editor
  2. Problema con triggers que no están sincronizando correctamente
  3. Los registros se están creando pero no se están mostrando en el editor

VERIFICACIONES REALIZADAS:
- Registros en entradasalida: ${entradasalida?.length || 0}
- Registros en visitas: ${visitas?.length || 0}
- Registros de hoy en entradasalida: ${entradasalidaHoy?.length || 0}
- Registros de hoy en visitas: ${visitasHoy?.length || 0}

PRÓXIMOS PASOS:
1. Verificar triggers en Supabase SQL Editor
2. Ejecutar script de verificación de triggers
3. Si los triggers están bien, el problema es de visualización en Table Editor
    `);

  } catch (error) {
    console.error('❌ Error en diagnóstico:', error);
  }
}

diagnosticarTriggersResidentes()
  .then(() => {
    console.log('\n✅ Diagnóstico completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });

