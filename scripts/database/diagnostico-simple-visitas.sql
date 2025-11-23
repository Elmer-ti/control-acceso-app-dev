-- =====================================================
-- DIAGNÓSTICO SIMPLE Y RÁPIDO: Visitas faltantes
-- Ejecuta este script primero - Sin errores
-- =====================================================

-- PASO 1: Verificar total de registros
SELECT 
    'TOTAL DE REGISTROS' as verificacion,
    COUNT(*) as total_registros,
    MIN(id) as id_minimo,
    MAX(id) as id_maximo
FROM visitas;

-- PASO 2: Verificar RLS (Row Level Security)
SELECT 
    'RLS HABILITADO?' as verificacion,
    CASE 
        WHEN rowsecurity THEN 'SÍ - Esto puede estar bloqueando registros'
        ELSE 'NO'
    END as respuesta
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- PASO 3: Ver políticas RLS
SELECT 
    'POLÍTICAS RLS' as verificacion,
    policyname as nombre,
    roles as roles_aplicados,
    cmd as comando
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- PASO 4: Ver los últimos 20 registros
SELECT 
    'ÚLTIMOS 20 REGISTROS' as verificacion,
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at
FROM visitas
ORDER BY id DESC
LIMIT 20;

-- PASO 5: Verificar secuencia (método correcto)
SELECT 
    'ESTADO SECUENCIA' as verificacion,
    last_value as ultimo_valor_secuencia,
    (SELECT MAX(id) FROM visitas) as max_id_tabla,
    (SELECT MAX(id) FROM visitas) - last_value as diferencia
FROM pg_sequences
WHERE sequencename = 'visitas_id_seq';

-- PASO 6: Ver rol actual
SELECT 
    'ROL ACTUAL' as verificacion,
    current_user as usuario,
    current_role as rol;




