-- =====================================================
-- Script para verificar todos los RUTs en entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================

-- PASO 1: Verificar todos los registros en entradasalida
SELECT 
    'PASO 1: Todos los registros en entradasalida' as titulo,
    COUNT(*) as total_registros
FROM entradasalida;

-- PASO 2: Mostrar todos los registros con sus RUTs
SELECT 
    'PASO 2: Registros con RUTs' as titulo,
    id,
    rut,
    fecha,
    i_o,
    created_at
FROM entradasalida 
ORDER BY created_at DESC;

-- PASO 3: Analizar RUTs únicos
SELECT 
    'PASO 3: RUTs únicos' as titulo,
    COUNT(DISTINCT rut) as ruts_unicos,
    COUNT(DISTINCT CASE WHEN rut IS NOT NULL AND rut != '' THEN rut END) as ruts_validos
FROM entradasalida;

-- PASO 4: Verificar RUTs nulos o vacíos
SELECT 
    'PASO 4: RUTs problemáticos' as titulo,
    COUNT(*) as ruts_nulos_vacios
FROM entradasalida 
WHERE rut IS NULL OR rut = '';

-- PASO 5: Mostrar RUTs únicos válidos
SELECT DISTINCT
    'PASO 5: RUTs únicos válidos' as titulo,
    rut,
    COUNT(*) as frecuencia
FROM entradasalida 
WHERE rut IS NOT NULL AND rut != ''
GROUP BY rut
ORDER BY frecuencia DESC;

-- PASO 6: Verificar residentes existentes
SELECT 
    'PASO 6: Residentes ya sincronizados' as titulo,
    COUNT(*) as residentes_existentes
FROM residentes r
WHERE r.documento IN (
    SELECT DISTINCT rut 
    FROM entradasalida 
    WHERE rut IS NOT NULL AND rut != ''
);

-- PASO 7: Identificar RUTs pendientes de sincronización
SELECT 
    'PASO 7: RUTs pendientes de sincronización' as titulo,
    COUNT(*) as ruts_pendientes
FROM (
    SELECT DISTINCT rut 
    FROM entradasalida 
    WHERE rut IS NOT NULL AND rut != ''
    EXCEPT
    SELECT documento 
    FROM residentes
) as ruts_pendientes;

-- PASO 8: Mostrar RUTs pendientes específicos
SELECT 
    'PASO 8: RUTs pendientes específicos' as titulo,
    rut,
    COUNT(*) as frecuencia_entradas
FROM entradasalida 
WHERE rut IS NOT NULL 
  AND rut != ''
  AND rut NOT IN (SELECT documento FROM residentes)
GROUP BY rut
ORDER BY frecuencia_entradas DESC;

-- PASO 9: Verificar restricciones de la tabla residentes
SELECT 
    'PASO 9: Restricciones de la tabla residentes' as titulo,
    constraint_name,
    check_clause
FROM information_schema.check_constraints 
WHERE table_name = 'residentes';

-- PASO 10: Intentar insertar un RUT de prueba
SELECT 
    'PASO 10: Prueba de inserción' as titulo,
    'Intentando insertar un RUT de prueba...' as accion;

-- Insertar un RUT de prueba (comentado para evitar duplicados)
/*
INSERT INTO residentes (
    nombre, apellido_paterno, apellido_materno, documento, tipo_documento,
    estado, tipo_residente, created_at, updated_at
)
SELECT 
    'Residente', 'Sin', 'Apellido', 'TEST123', 'RUN',
    'activo', 'propietario', NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM residentes WHERE documento = 'TEST123'
);
*/

-- PASO 11: Estadísticas finales
SELECT 
    'ESTADÍSTICAS FINALES' as titulo,
    (SELECT COUNT(*) FROM entradasalida) as total_entradasalida,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_unicos_entradasalida,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin') as residentes_sincronizados,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '' AND rut NOT IN (SELECT documento FROM residentes)) as ruts_pendientes;
