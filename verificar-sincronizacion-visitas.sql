-- Script para verificar que la sincronización de visitas esté correcta
-- Ejecutar después de crear la tabla y agregar la foreign key

-- 1. Verificar estructura de la tabla visitas
SELECT 
    'Estructura de tabla visitas' as verificacion,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;

-- 2. Verificar estructura de la tabla residentes
SELECT 
    'Estructura de tabla residentes' as verificacion,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'residentes' 
AND column_name IN ('id', 'nombre', 'apellido_paterno', 'apellido_materno', 'numero_residencia', 'direccion_residencia')
ORDER BY ordinal_position;

-- 3. Verificar foreign key constraint
SELECT 
    'Foreign Key Constraint' as verificacion,
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_name = 'visitas';

-- 4. Verificar índices
SELECT 
    'Índices de visitas' as verificacion,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'visitas';

-- 5. Probar consulta con JOIN (simulando la API)
SELECT 
    'Consulta con JOIN' as verificacion,
    v.id,
    v.nombre_visitante,
    v.fecha_visita,
    v.estado,
    r.nombre as residente_nombre,
    r.apellido_paterno as residente_apellido_paterno,
    r.apellido_materno as residente_apellido_materno,
    r.numero_residencia,
    r.direccion_residencia
FROM visitas v
LEFT JOIN residentes r ON v.residente_id = r.id
LIMIT 3;

-- 6. Verificar que los campos de la API coinciden
SELECT 
    'Campos para API' as verificacion,
    'visitas' as tabla,
    string_agg(column_name, ', ' ORDER BY ordinal_position) as campos
FROM information_schema.columns 
WHERE table_name = 'visitas'
UNION ALL
SELECT 
    'Campos para API' as verificacion,
    'residentes' as tabla,
    string_agg(column_name, ', ' ORDER BY ordinal_position) as campos
FROM information_schema.columns 
WHERE table_name = 'residentes'
AND column_name IN ('id', 'nombre', 'apellido_paterno', 'apellido_materno', 'numero_residencia', 'direccion_residencia');

-- 7. Estadísticas de sincronización
SELECT 
    'Estadísticas' as verificacion,
    (SELECT COUNT(*) FROM visitas) as total_visitas,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM visitas v JOIN residentes r ON v.residente_id = r.id) as visitas_con_residente;

-- 8. Verificar triggers
SELECT 
    'Triggers' as verificacion,
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'visitas';


