-- =====================================================
-- DIAGNÓSTICO COMPLETO: Por qué no se ven todos los registros en visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- =====================================================
-- PASO 1: VERIFICAR TOTAL DE REGISTROS REALES
-- =====================================================
SELECT 
    'TOTAL REAL DE REGISTROS' as verificacion,
    COUNT(*) as total_registros,
    MIN(id) as id_minimo,
    MAX(id) as id_maximo,
    MAX(id) - MIN(id) + 1 as rango_ids
FROM visitas;

-- =====================================================
-- PASO 2: VERIFICAR ROW LEVEL SECURITY (RLS)
-- =====================================================
-- Si RLS está habilitado, puede estar bloqueando registros
SELECT 
    'RLS STATUS' as verificacion,
    schemaname,
    tablename,
    rowsecurity as rls_habilitado
FROM pg_tables 
WHERE tablename = 'visitas';

-- Ver todas las políticas RLS en visitas
SELECT 
    'POLÍTICAS RLS' as verificacion,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'visitas';

-- =====================================================
-- PASO 3: VERIFICAR PERMISOS DE LA TABLA
-- =====================================================
SELECT 
    'PERMISOS DE TABLA' as verificacion,
    grantee,
    privilege_type
FROM information_schema.role_table_grants 
WHERE table_schema = 'public' 
  AND table_name = 'visitas'
ORDER BY grantee, privilege_type;

-- =====================================================
-- PASO 4: CONTAR REGISTROS POR RANGO DE ID
-- =====================================================
-- Ver distribución de IDs
SELECT 
    'DISTRIBUCIÓN DE IDs' as verificacion,
    CASE 
        WHEN id <= 100 THEN '1-100'
        WHEN id <= 500 THEN '101-500'
        WHEN id <= 1000 THEN '501-1000'
        WHEN id <= 1500 THEN '1001-1500'
        WHEN id <= 2000 THEN '1501-2000'
        ELSE '2000+'
    END as rango,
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

-- =====================================================
-- PASO 5: VERIFICAR REGISTROS RECIENTES
-- =====================================================
-- Ver los últimos 20 registros por ID
SELECT 
    'ÚLTIMOS 20 POR ID' as verificacion,
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at,
    updated_at
FROM visitas
ORDER BY id DESC
LIMIT 20;

-- Ver los últimos 20 registros por created_at
SELECT 
    'ÚLTIMOS 20 POR CREATED_AT' as verificacion,
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at,
    updated_at
FROM visitas
ORDER BY created_at DESC
LIMIT 20;

-- =====================================================
-- PASO 6: VERIFICAR SI HAY GAPS EN LOS IDs
-- =====================================================
-- Encontrar gaps en la secuencia de IDs
WITH id_sequence AS (
    SELECT id, 
           LAG(id) OVER (ORDER BY id) as prev_id
    FROM visitas
    ORDER BY id
)
SELECT 
    'GAPS EN IDs' as verificacion,
    prev_id + 1 as id_faltante_inicio,
    id - 1 as id_faltante_fin,
    id - prev_id - 1 as cantidad_faltantes
FROM id_sequence
WHERE prev_id IS NOT NULL AND id - prev_id > 1
ORDER BY id
LIMIT 20;

-- =====================================================
-- PASO 7: VERIFICAR SECUENCIA DE ID
-- =====================================================
-- Ver el valor actual de la secuencia (método correcto)
SELECT 
    'ESTADO DE SECUENCIA' as verificacion,
    schemaname,
    sequencename,
    last_value as ultimo_valor_secuencia,
    start_value as valor_inicial
FROM pg_sequences
WHERE sequencename = 'visitas_id_seq';

-- Verificar si la secuencia está desincronizada
SELECT 
    'VERIFICACIÓN SECUENCIA' as verificacion,
    (SELECT MAX(id) FROM visitas) as max_id_tabla,
    (SELECT last_value FROM pg_sequences WHERE sequencename = 'visitas_id_seq') as ultimo_valor_secuencia,
    (SELECT last_value FROM pg_sequences WHERE sequencename = 'visitas_id_seq') - (SELECT MAX(id) FROM visitas) as diferencia;

-- =====================================================
-- PASO 8: VERIFICAR CON DIFERENTES ROLES
-- =====================================================
-- Ver qué rol estás usando
SELECT 
    'ROL ACTUAL' as verificacion,
    current_user as usuario_actual,
    current_role as rol_actual,
    session_user as usuario_sesion;

-- =====================================================
-- PASO 9: SOLUCIÓN - DESHABILITAR RLS TEMPORALMENTE (SI ES EL PROBLEMA)
-- =====================================================
-- ⚠️ SOLO EJECUTAR SI RLS ES EL PROBLEMA
-- ALTER TABLE visitas DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- PASO 10: SOLUCIÓN - CORREGIR SECUENCIA SI ESTÁ DESINCRONIZADA
-- =====================================================
-- ⚠️ SOLO EJECUTAR SI LA SECUENCIA ESTÁ DESINCRONIZADA
-- SELECT setval('visitas_id_seq', (SELECT MAX(id) FROM visitas));

-- =====================================================
-- PASO 11: VER TODOS LOS REGISTROS SIN LÍMITES
-- =====================================================
-- Esta consulta puede tardar si hay muchos registros
-- SELECT COUNT(*) FROM visitas; -- Primero cuenta
-- SELECT * FROM visitas ORDER BY id; -- Luego muestra todos

