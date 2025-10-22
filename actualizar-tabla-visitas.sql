-- Script para actualizar la tabla visitas con campos faltantes
-- Basado en el análisis del formulario y la interfaz TypeScript

-- Agregar campos faltantes a la tabla visitas
ALTER TABLE visitas 
ADD COLUMN IF NOT EXISTS apellido_paterno VARCHAR(100),
ADD COLUMN IF NOT EXISTS apellido_materno VARCHAR(100),
ADD COLUMN IF NOT EXISTS departamento_visita VARCHAR(100),
ADD COLUMN IF NOT EXISTS ingreso_vehiculo BOOLEAN DEFAULT FALSE;

-- Actualizar el tipo de documento por defecto para que coincida con el formulario
ALTER TABLE visitas 
ALTER COLUMN tipo_documento SET DEFAULT 'RUN';

-- Verificar que la tabla tiene todos los campos necesarios
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;
