-- =====================================================
-- Script para eliminar el estado 'cancelada' de entregas_servicios
-- Sistema de Control de Acceso V2
-- Fecha: 2024
-- =====================================================

-- PASO 1: Verificar si existen registros con estado 'cancelada'
SELECT COUNT(*) as total_canceladas
FROM entregas_servicios
WHERE estado = 'cancelada';

-- PASO 2: Opcional - Actualizar registros canceladas a completada
-- (Solo ejecutar si deseas cambiar el estado de los registros existentes)
UPDATE entregas_servicios
SET estado = 'completada'
WHERE estado = 'cancelada';

-- PASO 3: Eliminar el constraint CHECK actual
ALTER TABLE entregas_servicios 
DROP CONSTRAINT IF EXISTS entregas_servicios_estado_check;

-- PASO 4: Crear nuevo constraint sin 'cancelada'
ALTER TABLE entregas_servicios 
ADD CONSTRAINT entregas_servicios_estado_check 
CHECK (estado IN ('activa', 'completada'));

-- Verificar que el constraint se aplicó correctamente
SELECT conname, consrc
FROM pg_constraint
WHERE conrelid = 'entregas_servicios'::regclass
AND conname = 'entregas_servicios_estado_check';

