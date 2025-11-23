/**
 * Script para aplicar el fix del trigger de sincronización
 * Previene la creación de duplicados en el futuro
 * 
 * Ejecutar: node scripts/aplicar-fix-trigger.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const SQL_FIX_TRIGGER = `
-- Crear función corregida
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
RETURNS TRIGGER AS $$
DECLARE
    residente_record RECORD;
    nombre_completo TEXT;
    residente_id_val INTEGER;
    telefono_val VARCHAR(20);
    visita_existente RECORD;
BEGIN
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        
        -- Buscar visita activa existente
        SELECT id, estado, hora_entrada, hora_salida
        INTO visita_existente
        FROM visitas
        WHERE documento_visitante = TRIM(NEW.rut)
          AND fecha_visita = NEW.fecha::DATE
          AND estado IN ('activa', 'programada')
        ORDER BY created_at DESC
        LIMIT 1;
        
        IF NEW.i_o = 'ENTRADA' THEN
            IF visita_existente IS NULL THEN
                -- Buscar residente
                SELECT id, nombre, apellido_paterno, apellido_materno, telefono
                INTO residente_record
                FROM residentes
                WHERE documento = TRIM(NEW.rut) AND estado = 'activo'
                LIMIT 1;
                
                IF residente_record IS NOT NULL THEN
                    nombre_completo := residente_record.nombre || ' ' || residente_record.apellido_paterno;
                    IF residente_record.apellido_materno IS NOT NULL THEN
                        nombre_completo := nombre_completo || ' ' || residente_record.apellido_materno;
                    END IF;
                    residente_id_val := residente_record.id;
                    telefono_val := COALESCE(residente_record.telefono, '');
                ELSE
                    nombre_completo := 'Visitante';
                    residente_id_val := 1;
                    telefono_val := '';
                END IF;
                
                -- CREAR nueva visita
                INSERT INTO visitas (
                    residente_id, nombre_visitante, documento_visitante, tipo_documento,
                    telefono_visitante, fecha_visita, hora_entrada, hora_salida,
                    estado, observaciones, created_at, updated_at
                )
                VALUES (
                    residente_id_val, nombre_completo, NEW.rut, 'RUN',
                    telefono_val, NEW.fecha::DATE, NEW.fecha::TIME, NULL,
                    'activa',
                    'Sincronizado desde entradasalida ID: ' || NEW.id,
                    NOW(), NOW()
                );
            ELSE
                -- Actualizar hora_entrada si es null
                IF visita_existente.hora_entrada IS NULL THEN
                    UPDATE visitas
                    SET hora_entrada = NEW.fecha::TIME,
                        observaciones = observaciones || ' | Hora entrada actualizada',
                        updated_at = NOW()
                    WHERE id = visita_existente.id;
                END IF;
            END IF;
            
        ELSIF NEW.i_o = 'SALIDA' THEN
            IF visita_existente IS NOT NULL THEN
                -- ACTUALIZAR con salida
                UPDATE visitas
                SET hora_salida = NEW.fecha::TIME,
                    estado = 'completada',
                    observaciones = observaciones || ' | Salida desde entradasalida ID: ' || NEW.id,
                    updated_at = NOW()
                WHERE id = visita_existente.id;
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Eliminar triggers existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;

-- Crear el trigger
CREATE TRIGGER tr_sync_entradasalida_simple
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_simple();
`;

async function aplicarFix() {
    console.log('\n🔧 APLICANDO FIX DEL TRIGGER DE SINCRONIZACIÓN\n');
    console.log('='.repeat(60));

    try {
        console.log('\n📝 Ejecutando SQL para actualizar el trigger...');

        const { data, error } = await supabase.rpc('exec_sql', {
            sql_query: SQL_FIX_TRIGGER
        });

        if (error) {
            // Si la función exec_sql no existe, intentar con la API directa
            console.log('\n⚠️  Función exec_sql no disponible, intentando método alternativo...');

            const { error: error2 } = await supabase
                .from('_sql')
                .insert({ query: SQL_FIX_TRIGGER });

            if (error2) {
                console.error('\n❌ Error al aplicar el fix:', error2.message);
                console.log('\n💡 SOLUCIÓN MANUAL:');
                console.log('   1. Abre Supabase SQL Editor');
                console.log('   2. Copia y pega el contenido de: scripts/database/fix-duplicados-visitas-trigger.sql');
                console.log('   3. Ejecuta el script');
                return;
            }
        }

        console.log('\n✅ Trigger actualizado exitosamente!');
        console.log('\n📊 Cambios aplicados:');
        console.log('   ✅ ENTRADAS: Ya no se crearán registros duplicados');
        console.log('   ✅ SALIDAS: Actualizarán el registro de entrada existente');
        console.log('\n✅ Proceso completado!\n');

    } catch (err) {
        console.error('\n❌ Error inesperado:', err.message);
        console.log('\n💡 Por favor, ejecuta manualmente el archivo:');
        console.log('   scripts/database/fix-duplicados-visitas-trigger.sql');
        console.log('   en Supabase SQL Editor');
    }
}

aplicarFix().catch(console.error);
