-- =====================================================
-- DIAGNÓSTICO RÁPIDO: ¿Por qué no se ven todos los registros?
-- Ejecuta TODAS estas consultas y comparte los resultados
-- =====================================================

-- 1. TOTAL DE REGISTROS (esto es lo más importante)
SELECT 
    COUNT(*) as total_registros,
    MIN(id) as id_minimo,
    MAX(id) as id_maximo,
    MAX(id) - MIN(id) + 1 as rango_esperado
FROM visitas;

-- 2. VERIFICAR RLS
SELECT 
    tablename,
    rowsecurity as rls_habilitado
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 3. VER POLÍTICAS RLS (si hay alguna)
SELECT 
    policyname,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 4. VER LOS ÚLTIMOS 10 REGISTROS POR ID
SELECT 
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at
FROM visitas
ORDER BY id DESC
LIMIT 10;

-- 5. VER LOS ÚLTIMOS 10 REGISTROS POR CREATED_AT
SELECT 
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at
FROM visitas
ORDER BY created_at DESC
LIMIT 10;

-- 6. CONTAR REGISTROS POR RANGO DE ID
SELECT 
    CASE 
        WHEN id <= 100 THEN '1-100'
        WHEN id <= 500 THEN '101-500'
        WHEN id <= 1000 THEN '501-1000'
        WHEN id <= 1500 THEN '1001-1500'
        WHEN id <= 2000 THEN '1501-2000'
        ELSE '2000+'
    END as rango_id,
    COUNT(*) as cantidad
FROM visitas
GROUP BY 
    CASE 
        WHEN id <= 100 THEN '1-100'
        WHEN id <= 500 THEN '101-500'
        WHEN id <= 1000 THEN '501-1000'
        WHEN id <= 1500 THEN '1001-1500'
        WHEN id <= 2000 THEN '1501-2000'
        ELSE '2000+'
    END
ORDER BY MIN(id);

-- 7. VERIFICAR SECUENCIA
SELECT 
    last_value as ultimo_valor_secuencia,
    (SELECT MAX(id) FROM visitas) as max_id_tabla,
    (SELECT MAX(id) FROM visitas) - last_value as diferencia
FROM pg_sequences
WHERE sequencename = 'visitas_id_seq';




