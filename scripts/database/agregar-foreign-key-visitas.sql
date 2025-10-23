-- Script para agregar la foreign key constraint entre visitas y residentes
-- Ejecutar después de crear ambas tablas

-- Verificar que ambas tablas existen
SELECT 
    'visitas' as tabla,
    EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'visitas') as existe
UNION ALL
SELECT 
    'residentes' as tabla,
    EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'residentes') as existe;

-- Verificar la estructura de la tabla residentes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'residentes' 
AND column_name IN ('id', 'nombre', 'apellido_paterno', 'numero_residencia', 'direccion_residencia')
ORDER BY ordinal_position;

-- Agregar la foreign key constraint
-- IMPORTANTE: Solo ejecutar si ambas tablas existen y tienen datos
ALTER TABLE visitas 
ADD CONSTRAINT fk_visitas_residente 
FOREIGN KEY (residente_id) REFERENCES residentes(id) ON DELETE CASCADE;

-- Verificar que la constraint se agregó correctamente
SELECT 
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

-- Probar la relación con una consulta
SELECT 
    v.id,
    v.nombre_visitante,
    v.fecha_visita,
    r.nombre as residente_nombre,
    r.apellido_paterno as residente_apellido,
    r.numero_residencia,
    r.direccion_residencia
FROM visitas v
LEFT JOIN residentes r ON v.residente_id = r.id
LIMIT 5;


