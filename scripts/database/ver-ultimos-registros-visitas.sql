-- =====================================================
-- Ver los ÚLTIMOS registros de visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- OPCIÓN 1: Ver los últimos 50 registros ordenados por ID (más recientes primero)
SELECT 
    id,
    residente_id,
    nombre_visitante,
    documento_visitante,
    tipo_documento,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    departamento_visita,
    observaciones,
    created_at,
    updated_at
FROM visitas
ORDER BY id DESC
LIMIT 50;

-- OPCIÓN 2: Ver los últimos 50 registros ordenados por fecha de actualización (más recientes primero)
SELECT 
    id,
    residente_id,
    nombre_visitante,
    documento_visitante,
    tipo_documento,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    departamento_visita,
    observaciones,
    created_at,
    updated_at
FROM visitas
ORDER BY updated_at DESC, id DESC
LIMIT 50;

-- OPCIÓN 3: Ver los últimos 50 registros ordenados por fecha de creación (más recientes primero)
SELECT 
    id,
    residente_id,
    nombre_visitante,
    documento_visitante,
    tipo_documento,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    departamento_visita,
    observaciones,
    created_at,
    updated_at
FROM visitas
ORDER BY created_at DESC, id DESC
LIMIT 50;

-- OPCIÓN 4: Ver el ID más alto (último registro insertado)
SELECT MAX(id) as ultimo_id FROM visitas;

-- OPCIÓN 5: Ver los últimos 10 registros con todos los campos
SELECT * FROM visitas
ORDER BY id DESC
LIMIT 10;

-- OPCIÓN 6: Ver registros modificados en la última hora
SELECT * FROM visitas
WHERE updated_at > NOW() - INTERVAL '1 hour'
ORDER BY updated_at DESC, id DESC;

-- OPCIÓN 7: Ver registros creados en las últimas 24 horas
SELECT * FROM visitas
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC, id DESC;

-- OPCIÓN 8: Ver el rango de IDs (para saber qué IDs existen)
SELECT 
    MIN(id) as id_minimo,
    MAX(id) as id_maximo,
    COUNT(*) as total_registros
FROM visitas;




