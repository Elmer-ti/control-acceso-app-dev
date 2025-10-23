-- Script para crear la tabla visitas en Supabase
-- Basado en la estructura definida en visitas.service.ts y la API existente

-- Crear la tabla visitas
CREATE TABLE IF NOT EXISTS visitas (
    id SERIAL PRIMARY KEY,
    residente_id INTEGER NOT NULL,
    nombre_visitante VARCHAR(255) NOT NULL,
    documento_visitante VARCHAR(50) NOT NULL,
    tipo_documento VARCHAR(20) DEFAULT 'cedula',
    telefono_visitante VARCHAR(20),
    fecha_visita DATE NOT NULL,
    hora_entrada TIME,
    hora_salida TIME,
    estado VARCHAR(20) NOT NULL DEFAULT 'programada' CHECK (estado IN ('programada', 'activa', 'completada', 'cancelada')),
    observaciones TEXT,
    foto_visitante TEXT, -- URL de la foto
    vehiculo_placa VARCHAR(20),
    vehiculo_modelo VARCHAR(100),
    vehiculo_color VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_visitas_residente_id ON visitas(residente_id);
CREATE INDEX IF NOT EXISTS idx_visitas_fecha_visita ON visitas(fecha_visita);
CREATE INDEX IF NOT EXISTS idx_visitas_estado ON visitas(estado);
CREATE INDEX IF NOT EXISTS idx_visitas_documento ON visitas(documento_visitante);
CREATE INDEX IF NOT EXISTS idx_visitas_nombre ON visitas(nombre_visitante);

-- Crear función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Crear trigger para actualizar updated_at
CREATE TRIGGER update_visitas_updated_at 
    BEFORE UPDATE ON visitas 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Agregar foreign key constraint a residentes (si existe la tabla)
-- ALTER TABLE visitas ADD CONSTRAINT fk_visitas_residente 
--     FOREIGN KEY (residente_id) REFERENCES residentes(id) ON DELETE CASCADE;

-- Comentarios para documentar la tabla
COMMENT ON TABLE visitas IS 'Tabla para gestionar las visitas programadas a residentes';
COMMENT ON COLUMN visitas.residente_id IS 'ID del residente que recibe la visita';
COMMENT ON COLUMN visitas.nombre_visitante IS 'Nombre completo del visitante';
COMMENT ON COLUMN visitas.documento_visitante IS 'Número de documento del visitante';
COMMENT ON COLUMN visitas.tipo_documento IS 'Tipo de documento (cedula, pasaporte, etc.)';
COMMENT ON COLUMN visitas.telefono_visitante IS 'Teléfono de contacto del visitante';
COMMENT ON COLUMN visitas.fecha_visita IS 'Fecha programada de la visita';
COMMENT ON COLUMN visitas.hora_entrada IS 'Hora de entrada registrada';
COMMENT ON COLUMN visitas.hora_salida IS 'Hora de salida registrada';
COMMENT ON COLUMN visitas.estado IS 'Estado actual de la visita';
COMMENT ON COLUMN visitas.observaciones IS 'Observaciones adicionales sobre la visita';
COMMENT ON COLUMN visitas.foto_visitante IS 'URL de la foto del visitante';
COMMENT ON COLUMN visitas.vehiculo_placa IS 'Placa del vehículo del visitante';
COMMENT ON COLUMN visitas.vehiculo_modelo IS 'Modelo del vehículo';
COMMENT ON COLUMN visitas.vehiculo_color IS 'Color del vehículo';

-- Insertar datos de ejemplo (opcional)
-- INSERT INTO visitas (residente_id, nombre_visitante, documento_visitante, fecha_visita, estado) 
-- VALUES 
--     (1, 'Juan Pérez', '12345678', '2024-01-15', 'programada'),
--     (2, 'María García', '87654321', '2024-01-16', 'activa');

-- Verificar que la tabla se creó correctamente
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;


