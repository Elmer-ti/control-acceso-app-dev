-- Script para verificar la tabla visitas y crear datos de prueba
-- Ejecutar después de crear la tabla visitas

-- 1. Verificar que la tabla existe y tiene la estructura correcta
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;

-- 2. Verificar los índices creados
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'visitas';

-- 3. Verificar que existe la tabla residentes (para la foreign key)
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_name = 'residentes'
) as tabla_residentes_existe;

-- 4. Si existe la tabla residentes, verificar algunos residentes
SELECT id, nombre, apellido, apartamento, torre 
FROM residentes 
LIMIT 5;

-- 5. Insertar datos de prueba (solo si hay residentes disponibles)
-- IMPORTANTE: Cambiar el residente_id por uno que exista en tu tabla residentes
INSERT INTO visitas (
    residente_id,
    nombre_visitante,
    documento_visitante,
    tipo_documento,
    telefono_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    observaciones,
    vehiculo_placa,
    vehiculo_modelo,
    vehiculo_color
) VALUES 
(
    1, -- Cambiar por un ID de residente que exista
    'Juan Pérez García',
    '12345678',
    'CC',
    '3001234567',
    CURRENT_DATE,
    '08:00:00',
    'programada',
    'Visita familiar programada',
    'ABC123',
    'Toyota Corolla',
    'Blanco'
),
(
    1, -- Cambiar por un ID de residente que exista
    'María López Rodríguez',
    '87654321',
    'CC',
    '3007654321',
    CURRENT_DATE + INTERVAL '1 day',
    '14:30:00',
    'programada',
    'Visita de trabajo',
    NULL,
    NULL,
    NULL
);

-- 6. Verificar que los datos se insertaron correctamente
SELECT 
    v.*,
    r.nombre as residente_nombre,
    r.apellido as residente_apellido,
    r.apartamento as residente_apartamento
FROM visitas v
LEFT JOIN residentes r ON v.residente_id = r.id
ORDER BY v.created_at DESC;

-- 7. Probar la función de actualización automática
UPDATE visitas 
SET observaciones = 'Observación actualizada' 
WHERE id = 1;

-- Verificar que updated_at se actualizó
SELECT id, observaciones, created_at, updated_at 
FROM visitas 
WHERE id = 1;

-- 8. Probar filtros y búsquedas
-- Búsqueda por nombre
SELECT * FROM visitas 
WHERE nombre_visitante ILIKE '%Juan%';

-- Filtro por estado
SELECT * FROM visitas 
WHERE estado = 'programada';

-- Filtro por fecha
SELECT * FROM visitas 
WHERE fecha_visita = CURRENT_DATE;

-- 9. Estadísticas de la tabla
SELECT 
    COUNT(*) as total_visitas,
    COUNT(CASE WHEN estado = 'programada' THEN 1 END) as visitas_programadas,
    COUNT(CASE WHEN estado = 'activa' THEN 1 END) as visitas_activas,
    COUNT(CASE WHEN estado = 'completada' THEN 1 END) as visitas_completadas,
    COUNT(CASE WHEN vehiculo_placa IS NOT NULL THEN 1 END) as visitas_con_vehiculo
FROM visitas;


