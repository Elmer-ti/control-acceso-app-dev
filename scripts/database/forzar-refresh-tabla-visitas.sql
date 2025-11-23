-- =====================================================
-- FORZAR REFRESH DE TABLA VISITAS
-- Ejecutar en Supabase SQL Editor para ver datos actuales
-- =====================================================

-- 1. Actualizar estadísticas de la tabla (ayuda a optimizar consultas)
ANALYZE visitas;
ANALYZE entradasalida;

-- 2. Ver los últimos registros (forzar consulta nueva)
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    created_at,
    updated_at
FROM visitas
WHERE id > 0  -- Fuerza una consulta nueva
ORDER BY created_at DESC
LIMIT 20;

-- 3. Verificar registros de HOY (sin caché)
SELECT 
    COUNT(*) as total_registros_hoy,
    MIN(hora_entrada) as primera_entrada,
    MAX(hora_entrada) as ultima_entrada,
    COUNT(*) FILTER (WHERE estado = 'activa') as activas,
    COUNT(*) FILTER (WHERE estado = 'completada') as completadas
FROM visitas
WHERE fecha_visita = CURRENT_DATE;

-- 4. Ver los últimos 5 registros con timestamp exacto
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    created_at,
    EXTRACT(EPOCH FROM (NOW() - created_at)) as segundos_desde_creacion
FROM visitas
ORDER BY created_at DESC
LIMIT 5;




