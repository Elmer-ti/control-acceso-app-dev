/**
 * Script para actualizar registros existentes de residentes
 * Cambia "Visitante" por el nombre real del residente
 * 
 * Ejecutar: node scripts/actualizar-nombres-residentes.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function actualizarNombresResidentes() {
    console.log('\n👤 ACTUALIZANDO NOMBRES DE RESIDENTES EN VISITAS\n');
    console.log('='.repeat(60));

    // Obtener todas las visitas marcadas como "Visitante"
    const { data: visitasVisitante, error: errorVisitas } = await supabase
        .from('visitas')
        .select('id, documento_visitante, nombre_visitante, observaciones')
        .eq('nombre_visitante', 'Visitante')
        .order('created_at', { ascending: false });

    if (errorVisitas) {
        console.error('❌ Error al obtener visitas:', errorVisitas.message);
        return;
    }

    console.log(`\n📊 Visitas marcadas como "Visitante": ${visitasVisitante.length}`);

    if (visitasVisitante.length === 0) {
        console.log('\n✅ No hay visitas para actualizar');
        return;
    }

    let actualizados = 0;
    let noEncontrados = 0;

    for (const visita of visitasVisitante) {
        // Buscar si el documento pertenece a un residente
        const { data: residente, error: errorResidente } = await supabase
            .from('residentes')
            .select('id, nombre, apellido_paterno, apellido_materno, departamento, telefono')
            .eq('documento', visita.documento_visitante)
            .eq('estado', 'activo')
            .maybeSingle();

        if (errorResidente) {
            console.error(`❌ Error al buscar residente ${visita.documento_visitante}:`, errorResidente.message);
            continue;
        }

        if (residente) {
            // Construir nombre completo
            let nombreCompleto = `${residente.nombre} ${residente.apellido_paterno}`;
            if (residente.apellido_materno) {
                nombreCompleto += ` ${residente.apellido_materno}`;
            }

            // Actualizar la visita
            const { error: errorActualizar } = await supabase
                .from('visitas')
                .update({
                    nombre_visitante: nombreCompleto,
                    residente_id: residente.id,
                    telefono_visitante: residente.telefono || '',
                    observaciones: `RESIDENTE - Depto: ${residente.departamento || 'N/A'} | ${visita.observaciones || ''}`,
                    updated_at: new Date().toISOString()
                })
                .eq('id', visita.id);

            if (errorActualizar) {
                console.error(`❌ Error al actualizar visita ${visita.id}:`, errorActualizar.message);
            } else {
                console.log(`✅ Actualizado: ${visita.documento_visitante} → ${nombreCompleto} (Depto: ${residente.departamento || 'N/A'})`);
                actualizados++;
            }
        } else {
            // No es residente, es realmente un visitante externo
            noEncontrados++;
        }
    }

    console.log(`\n${'='.repeat(60)}`);
    console.log('📊 RESUMEN');
    console.log(`${'='.repeat(60)}`);
    console.log(`✅ Residentes identificados y actualizados: ${actualizados}`);
    console.log(`🚶 Visitantes externos (sin cambios): ${noEncontrados}`);
    console.log(`\n✅ Proceso completado!\n`);
}

actualizarNombresResidentes().catch(console.error);
