-- =====================================================
-- Script para crear tabla ENTREGAS_SERVICIOS en Supabase
-- Sistema de Control de Acceso V2
-- =====================================================

-- Crear tabla entregas_servicios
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

-- Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_estado ON entregas_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_fecha_entrada ON entregas_servicios(fecha_entrada);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_documento ON entregas_servicios(documento);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_empresa ON entregas_servicios(empresa);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_created_at ON entregas_servicios(created_at);

-- Crear función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_entregas_servicios_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger para actualizar updated_at
DROP TRIGGER IF EXISTS trigger_update_entregas_servicios_updated_at ON entregas_servicios;
CREATE TRIGGER trigger_update_entregas_servicios_updated_at
    BEFORE UPDATE ON entregas_servicios
    FOR EACH ROW
    EXECUTE FUNCTION update_entregas_servicios_updated_at();

-- Comentarios en la tabla y columnas
COMMENT ON TABLE entregas_servicios IS 'Tabla para gestionar entregas y servicios externos (encomiendas, paquetes, servicios)';
COMMENT ON COLUMN entregas_servicios.nombre_completo IS 'Nombre completo de la persona que realiza la entrega/servicio';
COMMENT ON COLUMN entregas_servicios.documento IS 'Número de documento de identidad';
COMMENT ON COLUMN entregas_servicios.tipo_documento IS 'Tipo de documento (CC, CE, RUN, etc.)';
COMMENT ON COLUMN entregas_servicios.empresa IS 'Nombre de la empresa o servicio';
COMMENT ON COLUMN entregas_servicios.motivo_visita IS 'Motivo de la entrega o servicio';
COMMENT ON COLUMN entregas_servicios.tipo_visita IS 'Tipo de visita (entrega, servicio, mantenimiento, etc.)';
COMMENT ON COLUMN entregas_servicios.ubicacion_destino IS 'Ubicación específica del destino';
COMMENT ON COLUMN entregas_servicios.estado IS 'Estado del registro: activa, completada, cancelada';
COMMENT ON COLUMN entregas_servicios.vehiculo_placa IS 'Placa del vehículo si aplica';
COMMENT ON COLUMN entregas_servicios.requiere_autorizacion IS 'Si requiere autorización especial';
COMMENT ON COLUMN entregas_servicios.requiere_equipamiento IS 'Si requiere equipamiento especial';

-- Insertar datos de ejemplo (opcional)
INSERT INTO entregas_servicios (
    nombre_completo, 
    documento, 
    tipo_documento, 
    telefono, 
    empresa, 
    motivo_visita, 
    ubicacion_destino, 
    estado
) VALUES 
(
    'Juan Pérez González', 
    '12345678-9', 
    'RUN', 
    '+56912345678', 
    'Correos Chile', 
    'Entrega de paquete', 
    'Torre A - Apartamento 101', 
    'activa'
),
(
    'María López Silva', 
    '87654321-0', 
    'RUN', 
    '+56987654321', 
    'Servicio Técnico ABC', 
    'Mantenimiento de ascensor', 
    'Sala de máquinas', 
    'completada'
);

-- Verificar que la tabla se creó correctamente
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'entregas_servicios' 
ORDER BY ordinal_position;

-- Mostrar estructura de la tabla
\d entregas_servicios;


