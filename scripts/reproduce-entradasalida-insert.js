
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const supabaseAnon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function tryInsert(client, roleName, value) {
    console.log(`\n📋 [${roleName}] Intentando insertar i_o: '${value}'...`);
    const testData = {
        rut: '99999999-9',
        fecha: new Date().toISOString(),
        i_o: value,
    };

    const { data, error } = await client
        .from('entradasalida')
        .insert(testData)
        .select();

    if (error) {
        console.error(`❌ Error [${roleName}] '${value}':`, error.message);
        if (error.code === '42501') return 'RLS_ERROR';
        if (error.message.includes('check constraint')) return 'CONSTRAINT_ERROR';
        return 'OTHER_ERROR';
    } else {
        console.log(`✅ Éxito [${roleName}] '${value}':`, data);
        // Limpiar
        if (data && data.length > 0) {
            await supabase.from('entradasalida').delete().eq('id', data[0].id);
        }
        return 'SUCCESS';
    }
}

async function test() {
    console.log('\n🧪 PRUEBA EXHAUSTIVA DE INSERCIÓN EN entradasalida\n');

    const valuesToTest = ['I', 'O', 'ENTRADA', 'SALIDA', 'entrada', 'salida'];

    console.log('--- PRUEBAS CON SERVICE ROLE ---');
    for (const val of valuesToTest) {
        await tryInsert(supabase, 'SERVICE_ROLE', val);
    }

    console.log('\n--- PRUEBAS CON ANON KEY ---');
    // Solo probamos uno que sepamos que funciona (o el primero) para ver RLS
    // Pero si todos fallan con constraint, no podremos probar RLS bien.
    // Asumiremos que si alguno funcionó arriba, probamos ese.
    // Si ninguno funcionó, probamos 'ENTRADA' por defecto.

    await tryInsert(supabaseAnon, 'ANON_KEY', 'ENTRADA');
    await tryInsert(supabaseAnon, 'ANON_KEY', 'I');
}

test().catch(console.error);
