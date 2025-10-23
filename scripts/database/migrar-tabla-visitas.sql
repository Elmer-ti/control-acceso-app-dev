-- Script de migración para actualizar la tabla visitas
-- Ejecutar después de crear la tabla inicial

-- 1. Verificar la estructura actual
SELECT 
    'Estructura actual' as verificacion,
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;

-- 2. Agregar nuevas columnas si no existen
ALTER TABLE visitas 
ADD COLUMN IF NOT EXISTS apellido_paterno VARCHAR(255),
ADD COLUMN IF NOT EXISTS apellido_materno VARCHAR(255),
ADD COLUMN IF NOT EXISTS departamento_visita VARCHAR(255),
ADD COLUMN IF NOT EXISTS ingreso_vehiculo BOOLEAN DEFAULT FALSE;

-- 3. Actualizar el tipo de documento para que coincida con el formulario
ALTER TABLE visitas 
ALTER COLUMN tipo_documento TYPE VARCHAR(20);

-- 4. Agregar comentarios para documentar los nuevos campos
COMMENT ON COLUMN visitas.apellido_paterno IS 'Apellido paterno del visitante';
COMMENT ON COLUMN visitas.apellido_materno IS 'Apellido materno del visitante';
COMMENT ON COLUMN visitas.departamento_visita IS 'Departamento que visita';
COMMENT ON COLUMN visitas.ingreso_vehiculo IS 'Indica si el visitante ingresa con vehículo';

-- 5. Crear índices para los nuevos campos de búsqueda
CREATE INDEX IF NOT EXISTS idx_visitas_apellido_paterno ON visitas(apellido_paterno);
CREATE INDEX IF NOT EXISTS idx_visitas_apellido_materno ON visitas(apellido_materno);
CREATE INDEX IF NOT EXISTS idx_visitas_departamento ON visitas(departamento_visita);

-- 6. Verificar la nueva estructura
SELECT 
    'Nueva estructura' as verificacion,
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;

-- 7. Insertar datos de prueba con la nueva estructura
INSERT INTO visitas (
    residente_id,
    nombre_visitante,
    apellido_paterno,
    apellido_materno,
    documento_visitante,
    tipo_documento,
    departamento_visita,
    ingreso_vehiculo,
    fecha_visita,
    estado,
    observaciones
) VALUES 
(
    1, -- Cambiar por un ID de residente que exista
    'Juan',
    'Pérez',
    'García',
    '12345678',
    'RUN',
    'Recursos Humanos',
    true,
    CURRENT_DATE,
    'programada',
    'Visita de prueba con nueva estructura'
),
(
    1, -- Cambiar por un ID de residente que exista
    'María',
    'López',
    'Rodríguez',
    '87654321',
    'DNI',
    'Contabilidad',
    false,
    CURRENT_DATE + INTERVAL '1 day',
    'programada',
    'Visita sin vehículo'
);

-- 8. Verificar que los datos se insertaron correctamente
SELECT 
    id,
    nombre_visitante,
    apellido_paterno,
    apellido_materno,
    documento_visitante,
    tipo_documento,
    departamento_visita,
    ingreso_vehiculo,
    fecha_visita,
    estado
FROM visitas 
ORDER BY created_at DESC 
LIMIT 5;

-- 9. Probar consultas con los nuevos campos
-- Búsqueda por apellidos
SELECT * FROM visitas 
WHERE apellido_paterno ILIKE '%Pérez%' OR apellido_materno ILIKE '%García%';

-- Búsqueda por departamento
SELECT * FROM visitas 
WHERE departamento_visita ILIKE '%Recursos%';

-- Filtro por vehículo
SELECT * FROM visitas 
WHERE ingreso_vehiculo = true;

-- 10. Estadísticas de la migración
SELECT 
    'Estadísticas de migración' as verificacion,
    COUNT(*) as total_visitas,
    COUNT(CASE WHEN apellido_paterno IS NOT NULL THEN 1 END) as con_apellido_paterno,
    COUNT(CASE WHEN apellido_materno IS NOT NULL THEN 1 END) as con_apellido_materno,
    COUNT(CASE WHEN departamento_visita IS NOT NULL THEN 1 END) as con_departamento,
    COUNT(CASE WHEN ingreso_vehiculo = true THEN 1 END) as con_vehiculo
FROM visitas;


