/**
 * Script simple para probar la lógica del trigger
 * Ejecutar: node scripts/test-simple.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const RUT_PRUEBA = '99999999-9';

async function test() {
    console.log('\n🧪 PRUEBA DE LÓGICA DEL TRIGGER\n');

    // Limpiar
    console.log('🧹 Limpiando datos anteriores...');
    await supabase.from('visitas').delete().eq('documento_visitante', RUT_PRUEBA);

    const fecha = new Date().toISOString().split('T')[0];
    const hora1 = '10:00:00';
    const hora2 = '11:00:00';

    // TEST 1: Crear entrada
    console.log('\n📝 TEST 1: Crear ENTRADA');
    const { data: entrada } = await supabase
        .from('visitas')
        .insert({
            residente_id: 1,
            nombre_visitante: 'Test',
            documento_visitante: RUT_PRUEBA,
            tipo_documento: 'RUN',
            fecha_visita: fecha,
            hora_entrada: hora1,
            estado: 'activa',
            observaciones: 'Test entrada'
        })
        .select()
        .single();

    console.log(`✅ Creado ID: ${entrada.id}`);

    // Verificar cuántos hay
    const { data: despuesEntrada } = await supabase
        .from('visitas')
        .select('*')
        .eq('documento_visitante', RUT_PRUEBA);

    console.log(`📊 Total registros: ${despuesEntrada.length} (esperado: 1)`);

    // TEST 2: Actualizar con salida
    console.log('\n📝 TEST 2: Actualizar con SALIDA');
    await supabase
        .from('visitas')
        .update({
            hora_salida: hora2,
            estado: 'completada',
            observaciones: 'Test entrada | Salida registrada'
        })
        .eq('id', entrada.id);

    // Verificar cuántos hay
    const { data: despuesSalida } = await supabase
        .from('visitas')
        .select('*')
        .eq('documento_visitante', RUT_PRUEBA);

    console.log(`📊 Total registros: ${despuesSalida.length} (esperado: 1)`);

    if (despuesSalida.length === 1) {
        const v = despuesSalida[0];
        console.log('\n✅ RESULTADO: CORRECTO - 1 solo registro');
        console.log(`   Hora entrada: ${v.hora_entrada}`);
        console.log(`   Hora salida: ${v.hora_salida}`);
        console.log(`   Estado: ${v.estado}`);
    } else {
        console.log('\n❌ RESULTADO: ERROR - Hay duplicados!');
    }

    // Limpiar
    console.log('\n🧹 Limpiando...');
    await supabase.from('visitas').delete().eq('documento_visitante', RUT_PRUEBA);

    console.log('\n✅ Prueba completada\n');
}

test().catch(console.error);
