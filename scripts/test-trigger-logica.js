/**
 * Script de prueba para simular el comportamiento del trigger
 * de sincronización de visitas
 * 
 * Ejecutar: node scripts/test-trigger-logica.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Configurar cliente de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Faltan variables de entorno');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', supabaseKey ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Función para simular el trigger
async function simularTrigger(rut, tipoMovimiento) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🔄 Simulando ${tipoMovimiento} para RUT: ${rut}`);
  console.log(`${'='.repeat(60)}`);

  const fecha = new Date();
  const fechaVisita = fecha.toISOString().split('T')[0];
  const horaActual = fecha.toTimeString().split(' ')[0];

  console.log(`📅 Fecha: ${fechaVisita}`);
  console.log(`🕐 Hora: ${horaActual}`);

  // PASO 1: Buscar visita activa existente
  console.log('\n🔍 Buscando visita activa existente...');
  const { data: visitaExistente, error: errorBusqueda } = await supabase
    .from('visitas')
    .select('id, estado, hora_entrada, hora_salida, observaciones')
    .eq('documento_visitante', rut)
    .eq('fecha_visita', fechaVisita)
    .in('estado', ['activa', 'programada'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (errorBusqueda) {
    console.error('❌ Error al buscar:', errorBusqueda.message);
    return;
  }

  if (visitaExistente) {
    console.log('✅ Encontrada visita existente:');
    console.log(`   ID: ${visitaExistente.id}`);
    console.log(`   Estado: ${visitaExistente.estado}`);
    console.log(`   Hora entrada: ${visitaExistente.hora_entrada || 'NULL'}`);
    console.log(`   Hora salida: ${visitaExistente.hora_salida || 'NULL'}`);
  } else {
    console.log('ℹ️  No se encontró visita activa');
  }

  // PASO 2: Decidir acción según tipo de movimiento
  if (tipoMovimiento === 'ENTRADA') {
    if (!visitaExistente) {
      console.log('\n✅ ACCIÓN: Crear nueva visita');
      
      const { data: nuevaVisita, error: errorCrear } = await supabase
        .from('visitas')
        .insert({
          residente_id: 1,
          nombre_visitante: 'Visitante de Prueba',
          documento_visitante: rut,
          tipo_documento: 'RUN',
          telefono_visitante: '',
          fecha_visita: fechaVisita,
          hora_entrada: horaActual,
          hora_salida: null,
          estado: 'activa',
          observaciones: `Prueba Node.js - Entrada registrada a las ${horaActual}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (errorCrear) {
        console.error('❌ Error al crear:', errorCrear.message);
      } else {
        console.log('✅ Visita creada exitosamente:');
        console.log(`   ID: ${nuevaVisita.id}`);
        console.log(`   Hora entrada: ${nuevaVisita.hora_entrada}`);
      }
    } else {
      console.log('\n⚠️  ACCIÓN: Ya existe visita activa, no se crea duplicado');
      if (!visitaExistente.hora_entrada) {
        console.log('   Actualizando hora de entrada...');
        const { error: errorActualizar } = await supabase
          .from('visitas')
          .update({
            hora_entrada: horaActual,
            observaciones: visitaExistente.observaciones + ` | Entrada actualizada a las ${horaActual}`,
            updated_at: new Date().toISOString()
          })
          .eq('id', visitaExistente.id);

        if (errorActualizar) {
          console.error('❌ Error al actualizar:', errorActualizar.message);
        } else {
          console.log('✅ Hora de entrada actualizada');
        }
      }
    }
  } else if (tipoMovimiento === 'SALIDA') {
    if (visitaExistente) {
      console.log('\n✅ ACCIÓN: Actualizar visita existente con hora de salida');
      
      const { data: visitaActualizada, error: errorActualizar } = await supabase
        .from('visitas')
        .update({
          hora_salida: horaActual,
          estado: 'completada',
          observaciones: visitaExistente.observaciones + ` | Salida registrada a las ${horaActual}`,
          updated_at: new Date().toISOString()
        })
        .eq('id', visitaExistente.id)
        .select()
        .single();

      if (errorActualizar) {
        console.error('❌ Error al actualizar:', errorActualizar.message);
      } else {
        console.log('✅ Visita actualizada exitosamente:');
        console.log(`   ID: ${visitaActualizada.id}`);
        console.log(`   Hora entrada: ${visitaActualizada.hora_entrada}`);
        console.log(`   Hora salida: ${visitaActualizada.hora_salida}`);
        console.log(`   Estado: ${visitaActualizada.estado}`);
      }
    } else {
      console.log('\n⚠️  ADVERTENCIA: No existe visita activa para registrar salida');
      console.log('   (Esto es anómalo - salida sin entrada previa)');
    }
  }
}

// Función para mostrar resumen
async function mostrarResumen(rut) {
  console.log(`\n${'='.repeat(60)}`);
  console.log('📊 RESUMEN DE VISITAS');
  console.log(`${'='.repeat(60)}`);

  const fechaHoy = new Date().toISOString().split('T')[0];

  const { data: visitas, error } = await supabase
    .from('visitas')
    .select('id, documento_visitante, fecha_visita, hora_entrada, hora_salida, estado')
    .eq('documento_visitante', rut)
    .eq('fecha_visita', fechaHoy)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }

  console.log(`\nTotal de registros para RUT ${rut} hoy: ${visitas.length}`);
  
  if (visitas.length === 0) {
    console.log('ℹ️  No hay registros');
  } else if (visitas.length === 1) {
    console.log('✅ CORRECTO: 1 solo registro (sin duplicados)');
  } else {
    console.log('❌ ERROR: Hay duplicados!');
  }

  visitas.forEach((v, i) => {
    console.log(`\nRegistro ${i + 1}:`);
    console.log(`  ID: ${v.id}`);
    console.log(`  Hora entrada: ${v.hora_entrada || 'NULL'}`);
    console.log(`  Hora salida: ${v.hora_salida || 'NULL'}`);
    console.log(`  Estado: ${v.estado}`);
  });
}

// Función para limpiar datos de prueba
async function limpiarPrueba(rut) {
  console.log(`\n🧹 Limpiando datos de prueba para RUT ${rut}...`);
  
  const { error } = await supabase
    .from('visitas')
    .delete()
    .eq('documento_visitante', rut)
    .like('observaciones', '%Prueba Node.js%');

  if (error) {
    console.error('❌ Error al limpiar:', error.message);
  } else {
    console.log('✅ Datos de prueba eliminados');
  }
}

// Script principal
async function main() {
  const RUT_PRUEBA = '12345678-9';

  console.log('\n🧪 INICIANDO PRUEBA DEL TRIGGER DE SINCRONIZACIÓN');
  console.log('='.repeat(60));

  // Limpiar datos previos
  await limpiarPrueba(RUT_PRUEBA);

  // TEST 1: Registrar ENTRADA
  console.log('\n📝 TEST 1: Registrar ENTRADA');
  await simularTrigger(RUT_PRUEBA, 'ENTRADA');
  await mostrarResumen(RUT_PRUEBA);

  // Esperar 2 segundos
  console.log('\n⏳ Esperando 2 segundos...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // TEST 2: Registrar SALIDA
  console.log('\n📝 TEST 2: Registrar SALIDA para el mismo RUT');
  await simularTrigger(RUT_PRUEBA, 'SALIDA');
  await mostrarResumen(RUT_PRUEBA);

  // Esperar 2 segundos
  console.log('\n⏳ Esperando 2 segundos...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // TEST 3: Intentar registrar OTRA entrada (no debería crear duplicado)
  console.log('\n📝 TEST 3: Intentar registrar OTRA ENTRADA (debe ignorarse)');
  await simularTrigger(RUT_PRUEBA, 'ENTRADA');
  await mostrarResumen(RUT_PRUEBA);

  // Resumen final
  console.log(`\n${'='.repeat(60)}`);
  console.log('✅ PRUEBA COMPLETADA');
  console.log(`${'='.repeat(60)}`);
  console.log('\nSi ves "✅ CORRECTO: 1 solo registro", la lógica funciona bien!');
  console.log('Si ves "❌ ERROR: Hay duplicados!", hay un problema.');
  
  // Preguntar si quiere limpiar
  console.log('\n¿Deseas limpiar los datos de prueba? (Ctrl+C para cancelar)');
  setTimeout(async () => {
    await limpiarPrueba(RUT_PRUEBA);
    console.log('\n👋 Prueba finalizada');
    process.exit(0);
  }, 3000);
}

// Ejecutar
main().catch(console.error);
