import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

/**
 * API para aplicar el fix del trigger de sincronización
 * Este endpoint actualiza el trigger de la base de datos para prevenir duplicados
 * 
 * POST /api/admin/fix-trigger
 */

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

export async function POST() {
    try {
        // Ejecutar el SQL usando el cliente admin
        const { error } = await supabaseAdmin.rpc('exec_sql', {
            sql_string: SQL_FIX_TRIGGER
        });

        if (error) {
            console.error('Error al ejecutar SQL:', error);
            return NextResponse.json(
                {
                    success: false,
                    error: error.message,
                    hint: 'Intenta ejecutar el script manualmente en Supabase SQL Editor'
                },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Trigger actualizado exitosamente',
            details: {
                entradas: 'Ya no se crearán registros duplicados',
                salidas: 'Actualizarán el registro de entrada existente'
            }
        });

    } catch (error: any) {
        console.error('Error inesperado:', error);
        return NextResponse.json(
            {
                success: false,
                error: error.message
            },
            { status: 500 }
        );
    }
}
