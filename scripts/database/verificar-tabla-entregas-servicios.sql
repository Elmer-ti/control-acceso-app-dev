-- =====================================================
-- Script para verificar si la tabla entregas_servicios existe
-- Sistema de Control de Acceso V2
-- =====================================================

-- Verificar si la tabla entregas_servicios existe
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_name = 'entregas_servicios';

-- Si no existe, crear la tabla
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

-- Crear índices
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_estado ON entregas_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_fecha_entrada ON entregas_servicios(fecha_entrada);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_documento ON entregas_servicios(documento);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_empresa ON entregas_servicios(empresa);

-- Verificar estructura de la tabla
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'entregas_servicios'
ORDER BY ordinal_position;

-- Insertar un registro de prueba
INSERT INTO entregas_servicios (
    nombre_completo, 
    documento, 
    tipo_documento, 
    telefono, 
    empresa, 
    motivo_visita, 
    ubicacion_destino, 
    estado
) VALUES (
    'Test Usuario', 
    '12345678-9', 
    'RUN', 
    '+56912345678', 
    'Empresa Test', 
    'Prueba de sistema', 
    'Torre A - Apartamento 101', 
    'activa'
) ON CONFLICT DO NOTHING;

-- Verificar que el registro se insertó
SELECT COUNT(*) as total_registros FROM entregas_servicios;


