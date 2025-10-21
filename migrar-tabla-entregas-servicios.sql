-- =====================================================
-- Script de migración: visitas_externas -> entregas_servicios
-- Sistema de Control de Acceso V2
-- =====================================================

-- PASO 1: Crear la nueva tabla entregas_servicios
CREATE TABLE IF NOT EXISTS entregas_servicios (
    id SERIAL PRIMARY KEY,
    
    -- Información personal
    nombre_completo VARCHAR(255) NOT NULL,
    documento VARCHAR(50) NOT NULL,
    tipo_documento VARCHAR(20) NOT NULL DEFAULT 'CC',
    telefono VARCHAR(20),
    email VARCHAR(255),
    
    -- Información de la empresa/servicio
    empresa VARCHAR(255),
    motivo_visita TEXT,
    tipo_visita VARCHAR(100),
    
    -- Información de ubicación
    ubicacion_destino VARCHAR(255),
    destino_torre VARCHAR(50),
    destino_apartamento VARCHAR(50),
    
    -- Fechas y horarios
    fecha_entrada DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_entrada TIME,
    fecha_salida DATE,
    hora_salida TIME,
    
    -- Estado del registro
    estado VARCHAR(20) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'completada', 'cancelada')),
    
    -- Información del vehículo
    vehiculo_placa VARCHAR(20),
    vehiculo_modelo VARCHAR(100),
    vehiculo_color VARCHAR(50),
    ingreso_vehiculo BOOLEAN DEFAULT FALSE,
    
    -- Autorización
    requiere_autorizacion BOOLEAN DEFAULT FALSE,
    tipo_autorizacion VARCHAR(100),
    nombre_autoriza VARCHAR(255),
    autorizado_por VARCHAR(255),
    
    -- Equipamiento
    requiere_equipamiento BOOLEAN DEFAULT FALSE,
    
    -- Observaciones y foto
    observaciones TEXT,
    foto_visitante TEXT, -- URL de la foto
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- PASO 2: Migrar datos de visitas_externas a entregas_servicios
INSERT INTO entregas_servicios (
    id,
    nombre_completo,
    documento,
    tipo_documento,
    telefono,
    email,
    empresa,
    motivo_visita,
    tipo_visita,
    ubicacion_destino,
    destino_torre,
    destino_apartamento,
    fecha_entrada,
    hora_entrada,
    fecha_salida,
    hora_salida,
    estado,
    vehiculo_placa,
    vehiculo_modelo,
    vehiculo_color,
    ingreso_vehiculo,
    requiere_autorizacion,
    tipo_autorizacion,
    nombre_autoriza,
    autorizado_por,
    requiere_equipamiento,
    observaciones,
    foto_visitante,
    created_at,
    updated_at
)
SELECT 
    id,
    COALESCE(nombre, '') || ' ' || COALESCE(apellido, '') as nombre_completo,
    COALESCE(documento, ''),
    COALESCE(tipo_documento, 'CC'),
    telefono,
    email,
    empresa,
    motivo_visita,
    tipo_visita,
    ubicacion_destino,
    destino_torre,
    destino_apartamento,
    COALESCE(fecha_ingreso, CURRENT_DATE),
    hora_entrada,
    fecha_salida,
    hora_salida,
    COALESCE(estado, 'activa'),
    vehiculo_placa,
    vehiculo_modelo,
    vehiculo_color,
    COALESCE(ingreso_vehiculo, FALSE),
    COALESCE(requiere_autorizacion, FALSE),
    tipo_autorizacion,
    nombre_autoriza,
    autorizado_por,
    COALESCE(requiere_equipamiento, FALSE),
    observaciones,
    foto_visitante,
    COALESCE(created_at, NOW()),
    COALESCE(updated_at, NOW())
FROM visitas_externas
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'visitas_externas');

-- PASO 3: Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_estado ON entregas_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_fecha_entrada ON entregas_servicios(fecha_entrada);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_documento ON entregas_servicios(documento);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_empresa ON entregas_servicios(empresa);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_created_at ON entregas_servicios(created_at);

-- PASO 4: Crear función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_entregas_servicios_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 5: Crear trigger para actualizar updated_at
DROP TRIGGER IF EXISTS trigger_update_entregas_servicios_updated_at ON entregas_servicios;
CREATE TRIGGER trigger_update_entregas_servicios_updated_at
    BEFORE UPDATE ON entregas_servicios
    FOR EACH ROW
    EXECUTE FUNCTION update_entregas_servicios_updated_at();

-- PASO 6: Verificar migración
SELECT 
    'Datos migrados' as status,
    COUNT(*) as total_registros
FROM entregas_servicios;

-- PASO 7: Mostrar estructura de la nueva tabla
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'entregas_servicios' 
ORDER BY ordinal_position;

-- NOTA: Una vez verificado que todo funciona correctamente,
-- puedes eliminar la tabla visitas_externas con:
-- DROP TABLE IF EXISTS visitas_externas;


