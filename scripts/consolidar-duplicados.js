/**
 * Script para consolidar registros duplicados de visitas
 * Combina registros con solo entrada y solo salida en un único registro completo
 * 
 * Ejecutar: node scripts/consolidar-duplicados.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function consolidarDuplicados() {
    console.log('\n🔄 CONSOLIDANDO REGISTROS DUPLICADOS DE VISITAS\n');
    console.log('='.repeat(60));

    // Obtener todos los registros de visitas ordenados por fecha
    const { data: todasVisitas, error } = await supabase
        .from('visitas')
        .select('*')
        .order('fecha_visita', { ascending: false })
        .order('created_at', { ascending: true });

    if (error) {
        console.error('❌ Error al obtener visitas:', error.message);
        return;
    }

    console.log(`\n📊 Total de registros encontrados: ${todasVisitas.length}`);

    // Agrupar por RUT y fecha
    const grupos = {};
    todasVisitas.forEach(visita => {
        const clave = `${visita.documento_visitante}_${visita.fecha_visita}`;
        if (!grupos[clave]) {
            grupos[clave] = [];
        }
        grupos[clave].push(visita);
    });

    // Filtrar solo los grupos con duplicados
    const gruposDuplicados = Object.entries(grupos).filter(([_, visitas]) => visitas.length > 1);

    console.log(`\n🔍 Grupos con duplicados encontrados: ${gruposDuplicados.length}`);

    if (gruposDuplicados.length === 0) {
        console.log('\n✅ No hay duplicados para consolidar!');
        return;
    }

    let consolidados = 0;
    let errores = 0;

    for (const [clave, visitas] of gruposDuplicados) {
        const [rut, fecha] = clave.split('_');

        console.log(`\n${'─'.repeat(60)}`);
        console.log(`📝 Procesando: RUT ${rut} - Fecha ${fecha}`);
        console.log(`   Registros duplicados: ${visitas.length}`);

        // Mostrar detalles de cada registro
        visitas.forEach((v, i) => {
            console.log(`   ${i + 1}. ID ${v.id}: Entrada=${v.hora_entrada || 'NULL'}, Salida=${v.hora_salida || 'NULL'}, Estado=${v.estado}`);
        });

        // Determinar el registro principal (el más antiguo)
        const registroPrincipal = visitas[0];
        const registrosSecundarios = visitas.slice(1);

        // Recopilar todas las horas de entrada y salida
        let horaEntrada = registroPrincipal.hora_entrada;
        let horaSalida = registroPrincipal.hora_salida;

        visitas.forEach(v => {
            if (v.hora_entrada && !horaEntrada) {
                horaEntrada = v.hora_entrada;
            }
            if (v.hora_salida && !horaSalida) {
                horaSalida = v.hora_salida;
            }
        });

        // Determinar estado final
        const estadoFinal = horaSalida ? 'completada' : 'activa';

        console.log(`\n   ✅ Consolidando en ID ${registroPrincipal.id}:`);
        console.log(`      Hora entrada: ${horaEntrada || 'NULL'}`);
        console.log(`      Hora salida: ${horaSalida || 'NULL'}`);
        console.log(`      Estado: ${estadoFinal}`);

        // Actualizar el registro principal
        const { error: errorActualizar } = await supabase
            .from('visitas')
            .update({
                hora_entrada: horaEntrada,
                hora_salida: horaSalida,
                estado: estadoFinal,
                observaciones: (registroPrincipal.observaciones || '') + ` | Consolidado de ${visitas.length} registros`,
                updated_at: new Date().toISOString()
            })
            .eq('id', registroPrincipal.id);

        if (errorActualizar) {
            console.error(`   ❌ Error al actualizar: ${errorActualizar.message}`);
            errores++;
            continue;
        }

        // Eliminar los registros secundarios
        const idsEliminar = registrosSecundarios.map(v => v.id);

        if (idsEliminar.length > 0) {
            const { error: errorEliminar } = await supabase
                .from('visitas')
                .delete()
                .in('id', idsEliminar);

            if (errorEliminar) {
                console.error(`   ❌ Error al eliminar duplicados: ${errorEliminar.message}`);
                errores++;
            } else {
                console.log(`   🗑️  Eliminados ${idsEliminar.length} registros duplicados`);
                consolidados++;
            }
        }
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log('📊 RESUMEN DE CONSOLIDACIÓN');
    console.log(`${'='.repeat(60)}`);
    console.log(`✅ Grupos consolidados exitosamente: ${consolidados}`);
    console.log(`❌ Errores: ${errores}`);
    console.log(`\n✅ Proceso completado!\n`);
}

// Ejecutar
consolidarDuplicados().catch(console.error);
