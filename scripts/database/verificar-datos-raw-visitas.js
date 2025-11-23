/**
 * Script para verificar datos RAW en visitas sin conversiones
 * 
 * OBJETIVO:
 * - Ver los datos exactos como están almacenados en la BD
 * - Comparar con lo que muestra Supabase Table Editor
 * - Identificar si hay conversión de zona horaria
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

async function verificarDatosRaw() {
  console.log('🔍 VERIFICACIÓN DE DATOS RAW EN VISITAS\n');
  console.log('='.repeat(80));

  try {
    // 1. Obtener los últimos 10 registros de visitas
    console.log('\n1️⃣ ÚLTIMOS 10 REGISTROS DE VISITAS (DATOS RAW)');
    console.log('-'.repeat(80));
    
    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, hora_salida, estado, created_at, observaciones')
      .order('created_at', { ascending: false })
      .limit(10);

    if (errorVisitas) {
      console.error('❌ Error al obtener visitas:', errorVisitas);
      return;
    }

    console.log(`Total registros: ${visitas?.length || 0}\n`);
    
    visitas?.forEach((visita, idx) => {
      console.log(`\n📋 Registro ${idx + 1} (ID: ${visita.id}):`);
      console.log(`   Documento: ${visita.documento_visitante}`);
      console.log(`   fecha_visita (RAW): ${JSON.stringify(visita.fecha_visita)} (tipo: ${typeof visita.fecha_visita})`);
      console.log(`   hora_entrada (RAW): ${JSON.stringify(visita.hora_entrada)} (tipo: ${typeof visita.hora_entrada})`);
      console.log(`   hora_salida (RAW): ${JSON.stringify(visita.hora_salida)} (tipo: ${typeof visita.hora_salida})`);
      console.log(`   estado: ${visita.estado}`);
      console.log(`   created_at (RAW): ${JSON.stringify(visita.created_at)} (tipo: ${typeof visita.created_at})`);
      
      // Analizar hora_entrada
      if (visita.hora_entrada) {
        const hora = visita.hora_entrada;
        console.log(`   ⏰ Análisis hora_entrada:`);
        console.log(`      - Valor completo: "${hora}"`);
        console.log(`      - Longitud: ${hora.length} caracteres`);
        console.log(`      - Formato: ${hora.match(/^\d{2}:\d{2}:\d{2}/) ? 'HH:MM:SS' : 'Otro formato'}`);
        
        // Extraer componentes
        const match = hora.match(/^(\d{2}):(\d{2}):(\d{2})/);
        if (match) {
          const [, h, m, s] = match;
          console.log(`      - Hora: ${h}, Minuto: ${m}, Segundo: ${s}`);
        }
      }
    });

    // 2. Obtener registros correspondientes en entradasalida
    console.log('\n\n2️⃣ REGISTROS CORRESPONDIENTES EN entradasalida');
    console.log('-'.repeat(80));
    
    if (visitas && visitas.length > 0) {
      const ruts = [...new Set(visitas.map(v => v.documento_visitante).filter(Boolean))];
      
      const { data: entradasalida, error: errorEntradasalida } = await supabase
        .from('entradasalida')
        .select('id, rut, fecha, i_o, created_at')
        .in('rut', ruts)
        .order('created_at', { ascending: false })
        .limit(10);

      if (errorEntradasalida) {
        console.error('❌ Error al obtener entradasalida:', errorEntradasalida);
      } else {
        console.log(`Total registros: ${entradasalida?.length || 0}\n`);
        
        entradasalida?.forEach((entrada, idx) => {
          console.log(`\n📋 Entrada ${idx + 1} (ID: ${entrada.id}):`);
          console.log(`   RUT: ${entrada.rut}`);
          console.log(`   fecha (RAW): ${JSON.stringify(entrada.fecha)} (tipo: ${typeof entrada.fecha})`);
          console.log(`   i_o: ${entrada.i_o}`);
          console.log(`   created_at (RAW): ${JSON.stringify(entrada.created_at)} (tipo: ${typeof entrada.created_at})`);
          
          // Buscar visita correspondiente
          const visitaCorrespondiente = visitas?.find(
            v => v.documento_visitante === entrada.rut && 
            v.observaciones?.includes(`ID: ${entrada.id}`)
          );
          
          if (visitaCorrespondiente) {
            console.log(`   ✅ Visita correspondiente encontrada (ID: ${visitaCorrespondiente.id})`);
            console.log(`      fecha_visita: ${visitaCorrespondiente.fecha_visita}`);
            console.log(`      hora_entrada: ${visitaCorrespondiente.hora_entrada}`);
            
            // Comparar horas
            if (entrada.fecha && visitaCorrespondiente.hora_entrada) {
              const fechaEntrada = new Date(entrada.fecha);
              const horaEntrada = fechaEntrada.toTimeString().split(' ')[0].substring(0, 8); // HH:MM:SS
              const horaVisita = visitaCorrespondiente.hora_entrada.substring(0, 8);
              
              console.log(`      🔍 Comparación:`);
              console.log(`         Hora extraída de fecha (entradasalida): ${horaEntrada}`);
              console.log(`         Hora guardada (visitas): ${horaVisita}`);
              console.log(`         ¿Coinciden? ${horaEntrada === horaVisita ? '✅ SÍ' : '❌ NO'}`);
              
              if (horaEntrada !== horaVisita) {
                const [h1, m1, s1] = horaEntrada.split(':').map(Number);
                const [h2, m2, s2] = horaVisita.split(':').map(Number);
                const diffMinutos = (h1 * 60 + m1) - (h2 * 60 + m2);
                console.log(`         ⚠️  DIFERENCIA: ${diffMinutos} minutos (${Math.abs(diffMinutos / 60).toFixed(1)} horas)`);
              }
            }
          } else {
            console.log(`   ⚠️  No se encontró visita correspondiente`);
          }
        });
      }
    }

    // 3. Verificar registros de HOY específicamente
    console.log('\n\n3️⃣ REGISTROS DE HOY (fecha_visita = CURRENT_DATE)');
    console.log('-'.repeat(80));
    
    const hoy = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    console.log(`Buscando registros con fecha_visita = ${hoy}\n`);
    
    const { data: visitasHoy, error: errorVisitasHoy } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, hora_salida, estado, created_at')
      .eq('fecha_visita', hoy)
      .order('created_at', { ascending: false })
      .limit(20);

    if (errorVisitasHoy) {
      console.error('❌ Error al obtener visitas de hoy:', errorVisitasHoy);
    } else {
      console.log(`Total registros de hoy: ${visitasHoy?.length || 0}\n`);
      
      if (visitasHoy && visitasHoy.length > 0) {
        console.log('Primeros 5 registros de hoy:');
        visitasHoy.slice(0, 5).forEach((visita, idx) => {
          console.log(`\n   ${idx + 1}. ID: ${visita.id}, hora_entrada: ${visita.hora_entrada || 'NULL'}, created_at: ${visita.created_at}`);
        });
      } else {
        console.log('⚠️  No se encontraron registros de hoy');
        console.log('   Esto puede indicar un problema con fecha_visita');
      }
    }

    // 4. Resumen
    console.log('\n\n4️⃣ RESUMEN');
    console.log('='.repeat(80));
    console.log(`
DATOS VERIFICADOS:
- Total visitas revisadas: ${visitas?.length || 0}
- Total entradasalida revisadas: ${entradasalida ? entradasalida.length : 0}
- Registros de hoy: ${visitasHoy?.length || 0}

OBSERVACIONES:
1. Los datos RAW se muestran tal como están almacenados en la BD
2. Si ves diferencias en Supabase Table Editor, puede ser:
   - Conversión automática de zona horaria en el editor
   - Caché del navegador
   - Visualización de registros diferentes
   - Configuración de zona horaria del servidor

RECOMENDACIÓN:
- Comparar estos datos RAW con lo que ves en Supabase Table Editor
- Si hay diferencias, puede ser un problema de visualización, no de almacenamiento
    `);

  } catch (error) {
    console.error('❌ Error en verificación:', error);
  }
}

verificarDatosRaw()
  .then(() => {
    console.log('\n✅ Verificación completada');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });

