-- =====================================================
-- VERIFICACIÓN DIRECTA DE DATOS EN VISITAS
-- Ejecutar en Supabase SQL Editor para ver datos exactos
-- =====================================================

-- 1. Ver los últimos 10 registros de visitas con todos los detalles
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    created_at,
    updated_at,
    observaciones
FROM visitas
ORDER BY created_at DESC
LIMIT 10;

-- 2. Ver registros de HOY específicamente
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    created_at,
    -- Verificar tipos de datos
    pg_typeof(hora_entrada) as tipo_hora_entrada,
    pg_typeof(fecha_visita) as tipo_fecha_visita,
    pg_typeof(created_at) as tipo_created_at
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY created_at DESC
LIMIT 20;

-- 3. Comparar con entradasalida
SELECT 
    e.id as entrada_id,
    e.rut,
    e.fecha as fecha_entradasalida,
    e.i_o,
    e.created_at as created_at_entradasalida,
    v.id as visita_id,
    v.fecha_visita,
    v.hora_entrada,
    v.hora_salida,
    v.estado,
    v.created_at as created_at_visita,
    -- Extraer hora de fecha en entradasalida
    (e.fecha::TIME)::TEXT as hora_extraida_entradasalida,
    -- Comparar (convertir ambos a TEXT para comparar)
    CASE 
        WHEN v.hora_entrada IS NOT NULL AND e.fecha IS NOT NULL THEN
            CASE 
                WHEN v.hora_entrada::TEXT = (e.fecha::TIME)::TEXT THEN 'COINCIDE'
                ELSE 'NO COINCIDE'
            END
        ELSE 'NO COMPARABLE'
    END as comparacion
FROM entradasalida e
LEFT JOIN visitas v ON v.documento_visitante = e.rut 
    AND v.observaciones LIKE '%ID: ' || e.id || '%'
WHERE e.created_at >= CURRENT_DATE
ORDER BY e.created_at DESC
LIMIT 10;

-- 4. Verificar zona horaria del servidor
SELECT 
    'Zona horaria del servidor' as info,
    current_setting('timezone') as timezone_actual,
    NOW() as ahora_servidor,
    NOW() AT TIME ZONE 'America/Santiago' as ahora_chile,
    CURRENT_DATE as fecha_actual,
    CURRENT_TIME as hora_actual;

-- 5. Verificar tipo de dato de hora_entrada
SELECT 
    column_name,
    data_type,
    udt_name,
    character_maximum_length
FROM information_schema.columns
WHERE table_name = 'visitas'
  AND column_name IN ('hora_entrada', 'hora_salida', 'fecha_visita');

-- 6. Ver registros más recientes con análisis detallado
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    -- Análisis de hora_entrada
    LENGTH(hora_entrada::TEXT) as longitud_hora,
    SUBSTRING(hora_entrada::TEXT, 1, 2) as hora_componente,
    SUBSTRING(hora_entrada::TEXT, 4, 2) as minuto_componente,
    SUBSTRING(hora_entrada::TEXT, 7, 2) as segundo_componente,
    created_at,
    -- Diferencia entre created_at y hora_entrada
    EXTRACT(HOUR FROM (created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/Santiago')) as hora_created_at_chile,
    EXTRACT(HOUR FROM hora_entrada) as hora_entrada_hora
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY created_at DESC
LIMIT 10;

