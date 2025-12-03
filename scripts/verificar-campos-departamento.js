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

async function verificarCamposDepartamento() {
    logSection('🔍 VERIFICACIÓN DE CAMPOS "departamento" Y RESTRICCIONES');

    try {
        // 1. Verificar estructura de tabla residentes
        logSection('1️⃣ ESTRUCTURA DE TABLA: residentes');
        await verificarEstructuraTabla('residentes');

        // 2. Verificar estructura de tabla visitas
        logSection('2️⃣ ESTRUCTURA DE TABLA: visitas');
        await verificarEstructuraTabla('visitas');

        // 3. Verificar si hay campos departamento
        logSection('3️⃣ CAMPOS "departamento" ENCONTRADOS');
        await buscarCamposDepartamento();

        // 4. Verificar restricciones
        logSection('4️⃣ RESTRICCIONES Y CONSTRAINTS');
        await verificarRestricciones();

        // 5. Verificar datos existentes
        logSection('5️⃣ DATOS EXISTENTES');
        await verificarDatosExistentes();

        // 6. Resumen y recomendaciones
        logSection('6️⃣ RESUMEN Y RECOMENDACIONES');
        await mostrarResumen();

    } catch (error) {
        log(`\n❌ Error en la verificación: ${error.message}`, 'red');
        console.error(error);
    }
}

async function verificarEstructuraTabla(nombreTabla) {
    try {
        // Intentar obtener una muestra para ver la estructura
        const { data, error } = await supabase
            .from(nombreTabla)
            .select('*')
            .limit(1);

        if (error) {
            log(`   ❌ Error accediendo a la tabla ${nombreTabla}: ${error.message}`, 'red');
            return;
        }

        if (data && data.length > 0) {
            const campos = Object.keys(data[0]);
            const camposDepartamento = campos.filter(c => 
                c.toLowerCase().includes('departamento')
            );

            if (camposDepartamento.length > 0) {
                log(`   ✅ Tabla ${nombreTabla} tiene ${camposDepartamento.length} campo(s) relacionado(s) con "departamento":`, 'green');
                camposDepartamento.forEach(campo => {
                    log(`      - ${campo}`, 'cyan');
                });
            } else {
                log(`   ⚠️  Tabla ${nombreTabla} NO tiene campos relacionados con "departamento"`, 'yellow');
            }

            log(`\n   📊 Total de campos en la tabla: ${campos.length}`, 'blue');
        } else {
            log(`   ⚠️  Tabla ${nombreTabla} está vacía o no existe`, 'yellow');
        }
    } catch (error) {
        log(`   ⚠️  Error verificando tabla ${nombreTabla}: ${error.message}`, 'yellow');
    }
}

async function buscarCamposDepartamento() {
    const tablas = ['residentes', 'visitas'];
    
    for (const tabla of tablas) {
        try {
            const { data, error } = await supabase
                .from(tabla)
                .select('*')
                .limit(1);

            if (!error && data && data.length > 0) {
                const campos = Object.keys(data[0]);
                const camposDepartamento = campos.filter(c => 
                    c.toLowerCase().includes('departamento')
                );

                if (camposDepartamento.length > 0) {
                    log(`\n📋 Tabla: ${tabla}`, 'blue');
                    camposDepartamento.forEach(campo => {
                        log(`   Campo: ${campo}`, 'cyan');
                        
                        // Verificar si hay valores null
                        verificarValoresNull(tabla, campo);
                    });
                }
            }
        } catch (error) {
            log(`   ⚠️  Error en tabla ${tabla}: ${error.message}`, 'yellow');
        }
    }
}

async function verificarValoresNull(tabla, campo) {
    try {
        const { count: total } = await supabase
            .from(tabla)
            .select('*', { count: 'exact', head: true });

        const { data: conValor, count: conValorCount } = await supabase
            .from(tabla)
            .select('*', { count: 'exact', head: true })
            .not(campo, 'is', null);

        const nullCount = (total || 0) - (conValorCount || 0);
        const porcentajeNull = total > 0 ? ((nullCount / total) * 100).toFixed(2) : 0;

        log(`      Total registros: ${total || 0}`, 'blue');
        log(`      Con valor: ${conValorCount || 0}`, 'green');
        log(`      NULL: ${nullCount} (${porcentajeNull}%)`, nullCount > 0 ? 'yellow' : 'green');
        
        if (nullCount > 0 && nullCount === total) {
            log(`      ⚠️  ADVERTENCIA: Todos los registros tienen NULL en este campo`, 'yellow');
        }
    } catch (error) {
        log(`      ⚠️  No se pudo verificar valores: ${error.message}`, 'yellow');
    }
}

async function verificarRestricciones() {
    log('Verificando restricciones en campos departamento...', 'cyan');
    
    log('\n💡 Para ver constraints específicos, ejecuta este SQL en Supabase:', 'yellow');
    log(`
SELECT 
    con.conname AS constraint_name,
    rel.relname AS tabla,
    pg_get_constraintdef(con.oid) AS definicion
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND (rel.relname = 'residentes' OR rel.relname = 'visitas')
  AND pg_get_constraintdef(con.oid) ILIKE '%departamento%';
    `, 'magenta');
}

async function verificarDatosExistentes() {
    // Verificar en visitas
    try {
        const { data: visitas, error: errorVisitas } = await supabase
            .from('visitas')
            .select('departamento_visita')
            .limit(100);

        if (!errorVisitas && visitas) {
            const conDepartamento = visitas.filter(v => v.departamento_visita).length;
            const sinDepartamento = visitas.length - conDepartamento;
            
            log(`\n📊 Tabla: visitas`, 'blue');
            log(`   Total muestreado: ${visitas.length}`, 'cyan');
            log(`   Con departamento_visita: ${conDepartamento}`, 'green');
            log(`   Sin departamento_visita: ${sinDepartamento}`, sinDepartamento > 0 ? 'yellow' : 'green');
            
            if (conDepartamento > 0) {
                const valoresUnicos = [...new Set(visitas
                    .filter(v => v.departamento_visita)
                    .map(v => v.departamento_visita)
                )];
                log(`   Valores distintos encontrados: ${valoresUnicos.length}`, 'cyan');
                if (valoresUnicos.length <= 10) {
                    log(`   Valores: ${valoresUnicos.join(', ')}`, 'magenta');
                }
            }
        }
    } catch (error) {
        log(`   ⚠️  Error verificando visitas: ${error.message}`, 'yellow');
    }

    // Verificar en residentes (si existe el campo)
    try {
        const { data: residentes, error: errorResidentes } = await supabase
            .from('residentes')
            .select('*')
            .limit(1);

        if (!errorResidentes && residentes && residentes.length > 0) {
            const tieneDepartamento = 'departamento' in residentes[0];
            
            if (tieneDepartamento) {
                const { data: todosResidentes, error: errorTodos } = await supabase
                    .from('residentes')
                    .select('departamento')
                    .limit(100);

                if (!errorTodos && todosResidentes) {
                    const conDepartamento = todosResidentes.filter(r => r.departamento).length;
                    const sinDepartamento = todosResidentes.length - conDepartamento;
                    
                    log(`\n📊 Tabla: residentes`, 'blue');
                    log(`   Total muestreado: ${todosResidentes.length}`, 'cyan');
                    log(`   Con departamento: ${conDepartamento}`, 'green');
                    log(`   Sin departamento: ${sinDepartamento}`, sinDepartamento > 0 ? 'yellow' : 'green');
                }
            } else {
                log(`\n📊 Tabla: residentes`, 'blue');
                log(`   ⚠️  NO tiene campo "departamento" en la estructura`, 'yellow');
                log(`   💡 Pero algunos scripts lo referencian - puede ser un campo faltante`, 'yellow');
            }
        }
    } catch (error) {
        log(`   ⚠️  Error verificando residentes: ${error.message}`, 'yellow');
    }
}

async function mostrarResumen() {
    log('\n📝 RESUMEN:', 'cyan');
    
    const recomendaciones = [
        '1. Si el campo "departamento" existe en residentes pero no está en el schema:',
        '   - Puede haber sido agregado manualmente',
        '   - O puede estar faltando en la migración',
        '',
        '2. Si departamento_visita en visitas es NULL en muchos registros:',
        '   - Considera si debe ser obligatorio o no',
        '   - Revisa si hay validación en el frontend',
        '',
        '3. Para verificar constraints específicos:',
        '   - Ejecuta el SQL en: scripts/database/verificar-campos-departamento.sql',
        '',
        '4. Si necesitas hacer un campo obligatorio:',
        '   - ALTER TABLE tabla ALTER COLUMN campo SET NOT NULL;',
        '   - ⚠️  CUIDADO: Esto fallará si hay registros con NULL',
        '',
        '5. Si necesitas agregar un constraint CHECK:',
        '   - ALTER TABLE tabla ADD CONSTRAINT nombre_constraint CHECK (campo IN (...));'
    ];

    recomendaciones.forEach(rec => {
        log(`   ${rec}`, 'yellow');
    });
}

// Ejecutar verificación
verificarCamposDepartamento()
    .then(() => {
        log('\n✅ Verificación completada', 'green');
        process.exit(0);
    })
    .catch((error) => {
        log(`\n❌ Error fatal: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });


