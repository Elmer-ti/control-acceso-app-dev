-- =====================================================
-- CORRECCIÓN DE HORAS SIN SEGUNDOS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script corrige las horas que no tienen segundos
-- agregando :00 a las horas que están en formato HH:MM
--
-- Fecha: 2025-11-19
-- Objetivo: Asegurar formato HH:MM:SS en todas las horas
-- =====================================================

-- PASO 1: Verificar horas sin segundos
SELECT 
    COUNT(*) as "Total registros con hora",
    SUM(CASE 
        WHEN hora_entrada IS NOT NULL AND hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Entradas sin segundos",
    SUM(CASE 
        WHEN hora_salida IS NOT NULL AND hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Salidas sin segundos"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL;

-- PASO 2: Mostrar ejemplos de horas sin segundos
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada actual",
    hora_salida as "Salida actual",
    CASE 
        WHEN hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN '❌'
        ELSE '✅'
    END as "Entrada OK",
    CASE 
        WHEN hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN '❌'
        ELSE '✅'
    END as "Salida OK"
FROM visitas
WHERE (hora_entrada IS NOT NULL AND hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}')
   OR (hora_salida IS NOT NULL AND hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}')
ORDER BY created_at DESC
LIMIT 10;

-- PASO 3: Función para normalizar hora a formato HH:MM:SS
CREATE OR REPLACE FUNCTION normalizar_hora(hora_input TIME)
RETURNS TIME AS $$
DECLARE
    hora_texto TEXT;
BEGIN
    -- Si la hora es NULL, retornar NULL
    IF hora_input IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- Convertir a texto
    hora_texto := hora_input::TEXT;
    
    -- Si ya tiene formato HH:MM:SS, retornar tal cual
    IF hora_texto ~ '^\d{2}:\d{2}:\d{2}' THEN
        RETURN hora_input;
    END IF;
    
    -- Si tiene formato HH:MM, agregar :00
    IF hora_texto ~ '^\d{2}:\d{2}$' THEN
        RETURN (hora_texto || ':00')::TIME;
    END IF;
    
    -- Si tiene formato HH:MM:SS.microsegundos, extraer solo HH:MM:SS
    IF hora_texto ~ '^\d{2}:\d{2}:\d{2}' THEN
        RETURN SPLIT_PART(hora_texto, '.', 1)::TIME;
    END IF;
    
    -- Si no coincide con ningún formato conocido, retornar tal cual
    RETURN hora_input;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Actualizar horas de entrada sin segundos
UPDATE visitas
SET hora_entrada = normalizar_hora(hora_entrada)
WHERE hora_entrada IS NOT NULL 
  AND hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}';

-- PASO 5: Actualizar horas de salida sin segundos
UPDATE visitas
SET hora_salida = normalizar_hora(hora_salida)
WHERE hora_salida IS NOT NULL 
  AND hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}';

-- PASO 6: Verificar resultado final
SELECT 
    COUNT(*) as "Total registros con hora",
    SUM(CASE 
        WHEN hora_entrada IS NOT NULL AND hora_entrada::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Entradas con segundos",
    SUM(CASE 
        WHEN hora_entrada IS NOT NULL AND hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Entradas sin segundos",
    SUM(CASE 
        WHEN hora_salida IS NOT NULL AND hora_salida::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Salidas con segundos",
    SUM(CASE 
        WHEN hora_salida IS NOT NULL AND hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}' THEN 1 
        ELSE 0 
    END) as "Salidas sin segundos"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL;

-- PASO 7: Mostrar ejemplos de horas corregidas
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada",
    hora_salida as "Salida",
    estado
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;
