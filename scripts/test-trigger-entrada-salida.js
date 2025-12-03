const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Colores para la consola
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
    console.log('\n' + '='.repeat(60));
    log(title, 'cyan');
    console.log('='.repeat(60));
}

async function verificarTriggerEntradaSalida() {
    logSection('🔍 VERIFICACIÓN: Trigger y valores ENTRADA/SALIDA');

    try {
        // 1. Verificar constraint del campo i_o
        logSection('1️⃣ VERIFICAR CONSTRAINT DEL CAMPO i_o');
        await verificarConstraint();

        // 2. Verificar lógica del trigger
        logSection('2️⃣ VERIFICAR LÓGICA DEL TRIGGER');
        await verificarLogicaTrigger();

        // 3. Probar inserción con ENTRADA
        logSection('3️⃣ PRUEBA: Insertar con i_o = "ENTRADA"');
        await probarInsercion('ENTRADA');

        // 4. Probar inserción con SALIDA
        logSection('4️⃣ PRUEBA: Insertar con i_o = "SALIDA"');
        await probarInsercion('SALIDA');

        // 5. Verificar si se crearon visitas
        logSection('5️⃣ VERIFICAR VISITAS CREADAS');
        await verificarVisitasCreadas();

        // 6. Resumen
        logSection('6️⃣ RESUMEN');
        await mostrarResumen();

    } catch (error) {
        log(`\n❌ Error en la verificación: ${error.message}`, 'red');
        console.error(error);
    }
}

async function verificarConstraint() {
    log('Verificando constraint del campo i_o...', 'cyan');
    
    log('\n💡 Para ver el constraint exacto, ejecuta este SQL en Supabase:', 'yellow');
    log(`
SELECT 
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND rel.relname = 'entradasalida'
  AND con.conname LIKE '%i_o%';
    `, 'magenta');

    // Verificar valores existentes en la tabla
    try {
        const { data: valores, error } = await supabase
            .from('entradasalida')
            .select('i_o')
            .limit(100);

        if (!error && valores) {
            const valoresUnicos = [...new Set(valores.map(v => v.i_o))];
            log(`\n📊 Valores de i_o encontrados en la tabla:`, 'blue');
            valoresUnicos.forEach(valor => {
                log(`   - "${valor}"`, 'cyan');
            });
        }
    } catch (error) {
        log(`   ⚠️  Error verificando valores: ${error.message}`, 'yellow');
    }
}

async function verificarLogicaTrigger() {
    log('Verificando lógica del trigger...', 'cyan');
    
    log('\n💡 Para ver la definición completa del trigger, ejecuta este SQL:', 'yellow');
    log(`
SELECT 
    p.proname as funcion_nombre,
    pg_get_functiondef(p.oid) as definicion_completa
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
ORDER BY p.proname;
    `, 'magenta');

    log('\n📝 El trigger DEBE manejar:', 'blue');
    log('   ✅ NEW.i_o = "ENTRADA" o NEW.i_o = "I"', 'green');
    log('   ✅ NEW.i_o = "SALIDA" o NEW.i_o = "O"', 'green');
}

async function probarInsercion(valorIO) {
    const testData = {
        rut: '99999999-9',
        fecha: new Date().toISOString(),
        i_o: valorIO
    };

    try {
        log(`Intentando insertar con i_o = "${valorIO}"...`, 'cyan');
        
        const { data, error } = await supabase
            .from('entradasalida')
            .insert(testData)
            .select();

        if (error) {
            log(`❌ Error al insertar: ${error.message}`, 'red');
            log(`   Código: ${error.code}`, 'red');
            
            if (error.code === '23514') {
                log(`\n⚠️  PROBLEMA: Violación de constraint CHECK`, 'yellow');
                log(`   El valor "${valorIO}" NO está permitido en el constraint`, 'yellow');
                log(`   El constraint solo acepta ciertos valores específicos`, 'yellow');
            } else if (error.message.includes('trigger')) {
                log(`\n⚠️  PROBLEMA: Error en el trigger`, 'yellow');
                log(`   El trigger puede estar fallando al procesar "${valorIO}"`, 'yellow');
            }
            
            return null;
        } else {
            log(`✅ Inserción exitosa`, 'green');
            log(`   ID del registro: ${data[0]?.id}`, 'green');
            log(`   RUT: ${data[0]?.rut}`, 'cyan');
            log(`   i_o: ${data[0]?.i_o}`, 'cyan');
            log(`   Fecha: ${data[0]?.fecha}`, 'cyan');
            
            // Esperar un momento para que el trigger se ejecute
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            return data[0];
        }
    } catch (error) {
        log(`❌ Error inesperado: ${error.message}`, 'red');
        return null;
    }
}

async function verificarVisitasCreadas() {
    const rutTest = '99999999-9';
    
    try {
        log(`Buscando visitas para RUT: ${rutTest}...`, 'cyan');
        
        const { data: visitas, error } = await supabase
            .from('visitas')
            .select('*')
            .eq('documento_visitante', rutTest)
            .order('created_at', { ascending: false })
            .limit(5);

        if (error) {
            log(`   ❌ Error buscando visitas: ${error.message}`, 'red');
            return;
        }

        if (!visitas || visitas.length === 0) {
            log(`   ⚠️  NO se encontraron visitas para el RUT de prueba`, 'yellow');
            log(`   Esto indica que el trigger NO está creando visitas`, 'yellow');
        } else {
            log(`   ✅ Se encontraron ${visitas.length} visita(s)`, 'green');
            visitas.forEach((visita, index) => {
                log(`\n   ${index + 1}. Visita ID: ${visita.id}`, 'blue');
                log(`      Estado: ${visita.estado}`, 'cyan');
                log(`      Fecha: ${visita.fecha_visita}`, 'cyan');
                log(`      Hora entrada: ${visita.hora_entrada || 'NULL'}`, 'cyan');
                log(`      Hora salida: ${visita.hora_salida || 'NULL'}`, 'cyan');
                log(`      Observaciones: ${visita.observaciones?.substring(0, 100) || 'N/A'}...`, 'cyan');
                
                if (visita.observaciones && visita.observaciones.includes('entradasalida')) {
                    log(`      ✅ Esta visita fue creada por el trigger`, 'green');
                } else {
                    log(`      ⚠️  Esta visita NO parece ser del trigger`, 'yellow');
                }
            });
        }
    } catch (error) {
        log(`   ⚠️  Error verificando visitas: ${error.message}`, 'yellow');
    }
}

async function mostrarResumen() {
    log('\n📝 RESUMEN DE VERIFICACIÓN:', 'cyan');
    
    const recomendaciones = [
        '1. Si el constraint solo acepta "ENTRADA" y "SALIDA":',
        '   ✅ El trigger DEBE manejar estos valores correctamente',
        '',
        '2. Si el constraint acepta "I" y "O":',
        '   ⚠️  El trigger debe manejar AMBOS formatos',
        '   - "I" o "ENTRADA" para entradas',
        '   - "O" o "SALIDA" para salidas',
        '',
        '3. Si las inserciones fallan:',
        '   - Verifica el constraint exacto con el SQL proporcionado',
        '   - Ajusta el constraint si es necesario',
        '',
        '4. Si las inserciones funcionan pero no se crean visitas:',
        '   - El trigger puede estar deshabilitado',
        '   - El trigger puede tener errores en su lógica',
        '   - Verifica los logs de Supabase',
        '',
        '5. Para corregir el constraint (si es necesario):',
        '   ALTER TABLE entradasalida DROP CONSTRAINT nombre_constraint;',
        '   ALTER TABLE entradasalida ADD CONSTRAINT nombre_constraint CHECK (i_o IN (\'ENTRADA\', \'SALIDA\', \'I\', \'O\'));'
    ];

    recomendaciones.forEach(rec => {
        log(`   ${rec}`, 'yellow');
    });

    // Limpiar registros de prueba
    log('\n🧹 Limpiando registros de prueba...', 'cyan');
    try {
        const { error: errorDelete } = await supabase
            .from('entradasalida')
            .delete()
            .eq('rut', '99999999-9');

        if (!errorDelete) {
            log('   ✅ Registros de prueba eliminados', 'green');
        }

        const { error: errorDeleteVisitas } = await supabase
            .from('visitas')
            .delete()
            .eq('documento_visitante', '99999999-9');

        if (!errorDeleteVisitas) {
            log('   ✅ Visitas de prueba eliminadas', 'green');
        }
    } catch (error) {
        log(`   ⚠️  Error limpiando: ${error.message}`, 'yellow');
    }
}

// Ejecutar verificación
verificarTriggerEntradaSalida()
    .then(() => {
        log('\n✅ Verificación completada', 'green');
        process.exit(0);
    })
    .catch((error) => {
        log(`\n❌ Error fatal: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });


