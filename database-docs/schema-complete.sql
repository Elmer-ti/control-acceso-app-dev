-- =====================================================
-- SCHEMA COMPLETO - Sistema de Control de Acceso V2
-- Generado desde el repositorio (scripts/database/*)
-- Ejecutable en PostgreSQL/Supabase
-- =====================================================

-- Extensiones requeridas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABLAS CORE DE SEGURIDAD Y ACCESO
-- =====================================================

-- ROLES
CREATE TABLE IF NOT EXISTS public.roles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT,
    nivel_acceso INTEGER NOT NULL DEFAULT 1,
    permisos_especiales JSONB DEFAULT '{}',
    color VARCHAR(7) DEFAULT '#1976d2',
    icono VARCHAR(50) DEFAULT 'person',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PERFILES
CREATE TABLE IF NOT EXISTS public.perfiles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    descripcion TEXT,
    permisos JSONB NOT NULL DEFAULT '{}',
    nivel_seguridad INTEGER NOT NULL DEFAULT 1,
    modulos_acceso TEXT[] DEFAULT '{}',
    restricciones_horarias JSONB DEFAULT '{"dias_semana": [1,2,3,4,5], "hora_inicio": "08:00", "hora_fin": "18:00"}',
    color VARCHAR(7) DEFAULT '#1976d2',
    icono VARCHAR(50) DEFAULT 'security',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- USUARIOS
CREATE TABLE IF NOT EXISTS public.usuarios (
    id SERIAL PRIMARY KEY,
    uuid UUID DEFAULT uuid_generate_v4() UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    password_salt VARCHAR(100),
    rol_id INTEGER NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
    perfil_id INTEGER NOT NULL REFERENCES public.perfiles(id) ON DELETE RESTRICT,
    estado VARCHAR(20) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'bloqueado', 'pendiente')),
    ultimo_acceso TIMESTAMP,
    intentos_fallidos INTEGER DEFAULT 0,
    fecha_expiracion_password DATE,
    telefono VARCHAR(20),
    direccion TEXT,
    foto_perfil VARCHAR(255),
    metadata JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER REFERENCES public.usuarios(id),
    updated_by INTEGER REFERENCES public.usuarios(id)
);

-- AREAS
CREATE TABLE IF NOT EXISTS public.areas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    ubicacion VARCHAR(255),
    nivel_acceso INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DISPOSITIVOS
CREATE TABLE IF NOT EXISTS public.dispositivos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    modelo VARCHAR(100),
    ubicacion VARCHAR(255),
    ip_address INET,
    mac_address MACADDR,
    area_id INTEGER REFERENCES public.areas(id) ON DELETE SET NULL,
    estado VARCHAR(20) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'mantenimiento', 'error')),
    configuracion JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PERMISOS_ACCESO (tabla puente usuarios <-> areas)
CREATE TABLE IF NOT EXISTS public.permisos_acceso (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    area_id INTEGER NOT NULL REFERENCES public.areas(id) ON DELETE CASCADE,
    tipo_permiso VARCHAR(20) DEFAULT 'lectura' CHECK (tipo_permiso IN ('lectura', 'escritura', 'admin')),
    horario_inicio TIME DEFAULT '00:00:00',
    horario_fin TIME DEFAULT '23:59:59',
    dias_semana INTEGER[] DEFAULT '{1,2,3,4,5,6,7}',
    fecha_inicio DATE DEFAULT CURRENT_DATE,
    fecha_fin DATE,
    granted_by INTEGER REFERENCES public.usuarios(id),
    granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    UNIQUE(usuario_id, area_id)
);

-- LOGS_ACCESO
CREATE TABLE IF NOT EXISTS public.logs_acceso (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    area_id INTEGER NOT NULL REFERENCES public.areas(id) ON DELETE CASCADE,
    dispositivo_id INTEGER REFERENCES public.dispositivos(id) ON DELETE SET NULL,
    tipo_acceso VARCHAR(20) NOT NULL CHECK (tipo_acceso IN ('entrada', 'salida', 'denegado', 'error')),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address INET,
    user_agent TEXT,
    resultado VARCHAR(20) DEFAULT 'exitoso' CHECK (resultado IN ('exitoso', 'denegado', 'error')),
    motivo_denegacion TEXT,
    metadata JSONB
);

-- SESIONES
CREATE TABLE IF NOT EXISTS public.sesiones (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
    token VARCHAR(500) UNIQUE NOT NULL,
    refresh_token VARCHAR(500),
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- AUDITORIA
CREATE TABLE IF NOT EXISTS public.auditoria (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES public.usuarios(id) ON DELETE SET NULL,
    accion VARCHAR(100) NOT NULL,
    tabla_afectada VARCHAR(100),
    registro_id INTEGER,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CONFIGURACION_SISTEMA
CREATE TABLE IF NOT EXISTS public.configuracion_sistema (
    id SERIAL PRIMARY KEY,
    clave VARCHAR(100) UNIQUE NOT NULL,
    valor TEXT,
    descripcion TEXT,
    tipo VARCHAR(50) DEFAULT 'string',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- RESIDENTES
CREATE TABLE IF NOT EXISTS public.residentes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido_paterno VARCHAR(100) NOT NULL,
    apellido_materno VARCHAR(100),
    tipo_documento VARCHAR(20) DEFAULT 'RUN' CHECK (tipo_documento IN ('RUN', 'PASAPORTE', 'DNI')),
    documento VARCHAR(20) NOT NULL UNIQUE,
    fecha_nacimiento DATE,
    telefono VARCHAR(20),
    email VARCHAR(255),
    direccion_residencia TEXT,
    numero_residencia VARCHAR(20),
    tipo_residencia VARCHAR(50),
    fecha_ingreso DATE,
    estado VARCHAR(20) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'suspendido')),
    tipo_residente VARCHAR(20) DEFAULT 'propietario' CHECK (tipo_residente IN ('propietario', 'arrendatario', 'invitado')),
    vehiculos JSONB DEFAULT '[]'::jsonb,
    mascotas JSONB DEFAULT '[]'::jsonb,
    ocupantes JSONB DEFAULT '[]'::jsonb,
    observaciones TEXT,
    foto_url VARCHAR(500),
    created_by INTEGER REFERENCES public.usuarios(id),
    updated_by INTEGER REFERENCES public.usuarios(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- VISITAS (versión final consolidada)
CREATE TABLE IF NOT EXISTS public.visitas (
    id SERIAL PRIMARY KEY,
    residente_id INTEGER NOT NULL REFERENCES public.residentes(id) ON DELETE CASCADE,
    nombre_visitante VARCHAR(255) NOT NULL,
    apellido_paterno VARCHAR(255),
    apellido_materno VARCHAR(255),
    documento_visitante VARCHAR(50) NOT NULL,
    rut VARCHAR(20),
    tipo_documento VARCHAR(20) DEFAULT 'RUN',
    telefono_visitante VARCHAR(20),
    fecha_visita DATE NOT NULL,
    hora_entrada TIME,
    hora_salida TIME,
    departamento_visita VARCHAR(255),
    ingreso_vehiculo BOOLEAN DEFAULT FALSE,
    estado VARCHAR(20) NOT NULL DEFAULT 'programada' CHECK (estado IN ('programada', 'activa', 'completada', 'cancelada')),
    observaciones TEXT,
    foto_visitante TEXT,
    vehiculo_placa VARCHAR(20),
    vehiculo_modelo VARCHAR(100),
    vehiculo_color VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ENTREGAS_SERVICIOS (versión final consolidada)
CREATE TABLE IF NOT EXISTS public.entregas_servicios (
    id SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(255) NOT NULL,
    documento VARCHAR(50) NOT NULL,
    tipo_documento VARCHAR(20) NOT NULL DEFAULT 'CC',
    telefono VARCHAR(20),
    email VARCHAR(255),
    empresa VARCHAR(255),
    motivo_visita TEXT,
    tipo_visita VARCHAR(100),
    ubicacion_destino VARCHAR(255),
    destino_torre VARCHAR(50),
    destino_apartamento VARCHAR(50),
    fecha_entrada DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_entrada TIME,
    fecha_salida DATE,
    hora_salida TIME,
    estado VARCHAR(20) NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa','completada')),
    vehiculo_placa VARCHAR(20),
    vehiculo_modelo VARCHAR(100),
    vehiculo_color VARCHAR(50),
    ingreso_vehiculo BOOLEAN DEFAULT FALSE,
    requiere_autorizacion BOOLEAN DEFAULT FALSE,
    tipo_autorizacion VARCHAR(100),
    nombre_autoriza VARCHAR(255),
    autorizado_por VARCHAR(255),
    requiere_equipamiento BOOLEAN DEFAULT FALSE,
    observaciones TEXT,
    foto_visitante TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- INDICES
-- =====================================================

-- Usuarios
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON public.usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_username ON public.usuarios(username);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol_id ON public.usuarios(rol_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_perfil_id ON public.usuarios(perfil_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_estado ON public.usuarios(estado);
CREATE INDEX IF NOT EXISTS idx_usuarios_created_at ON public.usuarios(created_at);

-- Residentes
CREATE INDEX IF NOT EXISTS idx_residentes_documento ON public.residentes(documento);
CREATE INDEX IF NOT EXISTS idx_residentes_estado ON public.residentes(estado);
CREATE INDEX IF NOT EXISTS idx_residentes_tipo_residente ON public.residentes(tipo_residente);
CREATE INDEX IF NOT EXISTS idx_residentes_created_by ON public.residentes(created_by);

-- Permisos
CREATE INDEX IF NOT EXISTS idx_permisos_acceso_usuario_id ON public.permisos_acceso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_permisos_acceso_area_id ON public.permisos_acceso(area_id);

-- Logs de acceso
CREATE INDEX IF NOT EXISTS idx_logs_acceso_usuario_id ON public.logs_acceso(usuario_id);
CREATE INDEX IF NOT EXISTS idx_logs_acceso_area_id ON public.logs_acceso(area_id);
CREATE INDEX IF NOT EXISTS idx_logs_acceso_timestamp ON public.logs_acceso(timestamp);
CREATE INDEX IF NOT EXISTS idx_logs_acceso_tipo_acceso ON public.logs_acceso(tipo_acceso);

-- Sesiones
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario_id ON public.sesiones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_token ON public.sesiones(token);
CREATE INDEX IF NOT EXISTS idx_sesiones_expires_at ON public.sesiones(expires_at);

-- Auditoria
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario_id ON public.auditoria(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_timestamp ON public.auditoria(timestamp);
CREATE INDEX IF NOT EXISTS idx_auditoria_accion ON public.auditoria(accion);

-- Visitas
CREATE INDEX IF NOT EXISTS idx_visitas_residente_id ON public.visitas(residente_id);
CREATE INDEX IF NOT EXISTS idx_visitas_fecha_visita ON public.visitas(fecha_visita);
CREATE INDEX IF NOT EXISTS idx_visitas_estado ON public.visitas(estado);
CREATE INDEX IF NOT EXISTS idx_visitas_documento ON public.visitas(documento_visitante);
CREATE INDEX IF NOT EXISTS idx_visitas_nombre ON public.visitas(nombre_visitante);
CREATE INDEX IF NOT EXISTS idx_visitas_apellido_paterno ON public.visitas(apellido_paterno);
CREATE INDEX IF NOT EXISTS idx_visitas_apellido_materno ON public.visitas(apellido_materno);
CREATE INDEX IF NOT EXISTS idx_visitas_departamento ON public.visitas(departamento_visita);
CREATE INDEX IF NOT EXISTS idx_visitas_rut ON public.visitas(rut);

-- Entregas/Servicios
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_estado ON public.entregas_servicios(estado);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_fecha_entrada ON public.entregas_servicios(fecha_entrada);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_documento ON public.entregas_servicios(documento);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_empresa ON public.entregas_servicios(empresa);
CREATE INDEX IF NOT EXISTS idx_entregas_servicios_created_at ON public.entregas_servicios(created_at);

-- =====================================================
-- FUNCIONES Y TRIGGERS
-- =====================================================

-- Actualización automática de updated_at (genérica)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auditoría genérica
CREATE OR REPLACE FUNCTION public.audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.auditoria (usuario_id, accion, tabla_afectada, registro_id, datos_nuevos)
        VALUES (current_setting('app.current_user_id', true)::integer, 'INSERT', TG_TABLE_NAME, NEW.id, to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO public.auditoria (usuario_id, accion, tabla_afectada, registro_id, datos_anteriores, datos_nuevos)
        VALUES (current_setting('app.current_user_id', true)::integer, 'UPDATE', TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO public.auditoria (usuario_id, accion, tabla_afectada, registro_id, datos_anteriores)
        VALUES (current_setting('app.current_user_id', true)::integer, 'DELETE', TG_TABLE_NAME, OLD.id, to_jsonb(OLD));
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Triggers updated_at para tablas core
DROP TRIGGER IF EXISTS update_usuarios_updated_at ON public.usuarios;
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON public.usuarios
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_roles_updated_at ON public.roles;
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON public.roles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_perfiles_updated_at ON public.perfiles;
CREATE TRIGGER update_perfiles_updated_at BEFORE UPDATE ON public.perfiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_areas_updated_at ON public.areas;
CREATE TRIGGER update_areas_updated_at BEFORE UPDATE ON public.areas
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_dispositivos_updated_at ON public.dispositivos;
CREATE TRIGGER update_dispositivos_updated_at BEFORE UPDATE ON public.dispositivos
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_residentes_updated_at ON public.residentes;
CREATE TRIGGER update_residentes_updated_at BEFORE UPDATE ON public.residentes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Triggers de auditoría
DROP TRIGGER IF EXISTS audit_usuarios_trigger ON public.usuarios;
CREATE TRIGGER audit_usuarios_trigger AFTER INSERT OR UPDATE OR DELETE ON public.usuarios
    FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function();

DROP TRIGGER IF EXISTS audit_permisos_acceso_trigger ON public.permisos_acceso;
CREATE TRIGGER audit_permisos_acceso_trigger AFTER INSERT OR UPDATE OR DELETE ON public.permisos_acceso
    FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function();

DROP TRIGGER IF EXISTS audit_logs_acceso_trigger ON public.logs_acceso;
CREATE TRIGGER audit_logs_acceso_trigger AFTER INSERT OR UPDATE OR DELETE ON public.logs_acceso
    FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function();

-- updated_at para visitas
CREATE OR REPLACE FUNCTION public.update_visitas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_visitas_updated_at ON public.visitas;
CREATE TRIGGER update_visitas_updated_at 
    BEFORE UPDATE ON public.visitas 
    FOR EACH ROW 
    EXECUTE FUNCTION public.update_visitas_updated_at();

-- updated_at para entregas_servicios
CREATE OR REPLACE FUNCTION public.update_entregas_servicios_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_entregas_servicios_updated_at ON public.entregas_servicios;
CREATE TRIGGER trigger_update_entregas_servicios_updated_at
    BEFORE UPDATE ON public.entregas_servicios
    FOR EACH ROW
    EXECUTE FUNCTION public.update_entregas_servicios_updated_at();

-- Sincronización entradasalida -> visitas (se crean solo si existe la tabla externa 'entradasalida')
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'entradasalida'
    ) THEN
        -- Función INSERT
        CREATE OR REPLACE FUNCTION public.sync_entradasalida_to_visitas_insert()
        RETURNS TRIGGER AS $$
        DECLARE
            fecha_parseada DATE;
            hora_parseada TIME;
            estado_visita TEXT;
        BEGIN
            IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
                fecha_parseada := NEW.fecha::DATE;
                hora_parseada := NEW.fecha::TIME;
                estado_visita := CASE 
                    WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                    WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                    ELSE 'activa'
                END;
                INSERT INTO public.visitas (
                    residente_id, nombre_visitante, documento_visitante, tipo_documento,
                    telefono_visitante, fecha_visita, hora_entrada, hora_salida,
                    estado, observaciones, created_at, updated_at
                )
                VALUES (
                    1, 'Visitante', NEW.rut, 'RUN', '', fecha_parseada,
                    CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
                    CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
                    estado_visita,
                    'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                    NOW(), NOW()
                )
                WHERE NOT EXISTS (
                    SELECT 1 FROM public.visitas v 
                    WHERE v.documento_visitante = NEW.rut AND v.estado = 'activa'
                );

                IF estado_visita = 'completada' THEN
                    UPDATE public.visitas 
                    SET estado = 'completada',
                        hora_salida = hora_parseada,
                        observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE documento_visitante = NEW.rut AND estado = 'activa';
                END IF;
            END IF;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        -- Función UPDATE
        CREATE OR REPLACE FUNCTION public.sync_entradasalida_to_visitas_update()
        RETURNS TRIGGER AS $$
        DECLARE
            fecha_parseada DATE;
            hora_parseada TIME;
            estado_visita TEXT;
        BEGIN
            IF (OLD.rut IS DISTINCT FROM NEW.rut) OR (OLD.fecha IS DISTINCT FROM NEW.fecha) OR (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
                IF OLD.rut IS DISTINCT FROM NEW.rut AND OLD.rut IS NOT NULL THEN
                    UPDATE public.visitas 
                    SET documento_visitante = NEW.rut, updated_at = NOW()
                    WHERE documento_visitante = OLD.rut;
                END IF;
                IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
                    fecha_parseada := NEW.fecha::DATE;
                    hora_parseada := NEW.fecha::TIME;
                    estado_visita := CASE 
                        WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                        WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                        ELSE 'activa'
                    END;
                    INSERT INTO public.visitas (
                        residente_id, nombre_visitante, documento_visitante, tipo_documento,
                        telefono_visitante, fecha_visita, hora_entrada, hora_salida,
                        estado, observaciones, created_at, updated_at
                    )
                    VALUES (
                        1, 'Visitante', NEW.rut, 'RUN', '', fecha_parseada,
                        CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
                        CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
                        estado_visita,
                        'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                        NOW(), NOW()
                    )
                    WHERE NOT EXISTS (
                        SELECT 1 FROM public.visitas v 
                        WHERE v.documento_visitante = NEW.rut AND v.estado = 'activa'
                    );
                    IF estado_visita = 'completada' THEN
                        UPDATE public.visitas 
                        SET estado = 'completada',
                            hora_salida = hora_parseada,
                            observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                            updated_at = NOW()
                        WHERE documento_visitante = NEW.rut AND estado = 'activa';
                    END IF;
                END IF;
            END IF;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;

        -- Triggers en entradasalida
        DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON public.entradasalida;
        CREATE TRIGGER tr_sync_entradasalida_insert
            AFTER INSERT ON public.entradasalida
            FOR EACH ROW
            EXECUTE FUNCTION public.sync_entradasalida_to_visitas_insert();

        DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON public.entradasalida;
        CREATE TRIGGER tr_sync_entradasalida_update
            AFTER UPDATE ON public.entradasalida
            FOR EACH ROW
            EXECUTE FUNCTION public.sync_entradasalida_to_visitas_update();
    END IF;
END $$;

-- =====================================================
-- VISTAS
-- =====================================================

DROP VIEW IF EXISTS public.v_usuarios_completos;
CREATE VIEW public.v_usuarios_completos AS
SELECT 
    u.id,
    u.uuid,
    u.nombre,
    u.apellido,
    u.email,
    u.username,
    u.estado,
    u.ultimo_acceso,
    u.created_at,
    u.updated_at,
    r.nombre as rol_nombre,
    r.nivel_acceso as rol_nivel,
    r.color as rol_color,
    r.icono as rol_icono,
    p.nombre as perfil_nombre,
    p.permisos as perfil_permisos,
    p.nivel_seguridad as perfil_nivel_seguridad,
    p.color as perfil_color,
    p.icono as perfil_icono
FROM public.usuarios u
JOIN public.roles r ON u.rol_id = r.id
JOIN public.perfiles p ON u.perfil_id = p.id
WHERE u.is_active = true;

DROP VIEW IF EXISTS public.v_accesos_recientes;
CREATE VIEW public.v_accesos_recientes AS
SELECT 
    la.id,
    la.timestamp,
    la.tipo_acceso,
    la.resultado,
    u.nombre || ' ' || u.apellido as usuario_nombre,
    u.username,
    r.nombre as rol_nombre,
    a.nombre as area_nombre,
    d.nombre as dispositivo_nombre
FROM public.logs_acceso la
JOIN public.usuarios u ON la.usuario_id = u.id
JOIN public.roles r ON u.rol_id = r.id
JOIN public.areas a ON la.area_id = a.id
LEFT JOIN public.dispositivos d ON la.dispositivo_id = d.id
WHERE la.timestamp >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY la.timestamp DESC;

DROP VIEW IF EXISTS public.v_permisos_usuario;
CREATE VIEW public.v_permisos_usuario AS
SELECT 
    u.id as usuario_id,
    u.nombre || ' ' || u.apellido as usuario_nombre,
    u.username,
    r.nombre as rol_nombre,
    p.nombre as perfil_nombre,
    p.permisos as perfil_permisos,
    pa.area_id,
    a.nombre as area_nombre,
    pa.tipo_permiso,
    pa.horario_inicio,
    pa.horario_fin,
    pa.dias_semana
FROM public.usuarios u
JOIN public.roles r ON u.rol_id = r.id
JOIN public.perfiles p ON u.perfil_id = p.id
LEFT JOIN public.permisos_acceso pa ON u.id = pa.usuario_id
LEFT JOIN public.areas a ON pa.area_id = a.id
WHERE u.is_active = true AND pa.is_active = true;

-- Vista de monitoreo de sincronización
DROP VIEW IF EXISTS public.vista_sincronizacion_visitas;
CREATE VIEW public.vista_sincronizacion_visitas AS
SELECT 
    'Estadísticas de Sincronización' as titulo,
    (SELECT COUNT(*) FROM public.entradasalida WHERE rut IS NOT NULL AND rut != '') as registros_entradasalida,
    (SELECT COUNT(*) FROM public.visitas WHERE observaciones LIKE '%entradasalida%') as visitas_sincronizadas,
    (SELECT COUNT(*) FROM public.visitas) as total_visitas,
    ROUND(
        (SELECT COUNT(*) FROM public.visitas WHERE observaciones LIKE '%entradasalida%')::DECIMAL / 
        NULLIF((SELECT COUNT(*) FROM public.entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion;

-- =====================================================
-- RLS: FUNCIONES Y POLITICAS
-- =====================================================

-- Helpers
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE uuid::text = auth.uid()::text 
    AND rol_id = 1
    AND estado = 'activo'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin_or_supervisor()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE uuid::text = auth.uid()::text 
    AND rol_id IN (1, 2)
    AND estado = 'activo'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_authenticated()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.role() = 'authenticated';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Habilitar RLS en todas las tablas y crear políticas
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS usuarios_select_own ON public.usuarios;
CREATE POLICY usuarios_select_own ON public.usuarios FOR SELECT USING (auth.uid()::text = uuid::text OR public.is_admin());
DROP POLICY IF EXISTS usuarios_insert_admin ON public.usuarios;
CREATE POLICY usuarios_insert_admin ON public.usuarios FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS usuarios_update_own_or_admin ON public.usuarios;
CREATE POLICY usuarios_update_own_or_admin ON public.usuarios FOR UPDATE USING (auth.uid()::text = uuid::text OR public.is_admin()) WITH CHECK (auth.uid()::text = uuid::text OR public.is_admin());
DROP POLICY IF EXISTS usuarios_delete_admin ON public.usuarios;
CREATE POLICY usuarios_delete_admin ON public.usuarios FOR DELETE USING (public.is_admin());

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS roles_select_authenticated ON public.roles;
CREATE POLICY roles_select_authenticated ON public.roles FOR SELECT USING (public.is_authenticated() AND is_active = true);
DROP POLICY IF EXISTS roles_insert_admin ON public.roles;
CREATE POLICY roles_insert_admin ON public.roles FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS roles_update_admin ON public.roles;
CREATE POLICY roles_update_admin ON public.roles FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS roles_delete_admin ON public.roles;
CREATE POLICY roles_delete_admin ON public.roles FOR DELETE USING (public.is_admin());

ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS perfiles_select_authenticated ON public.perfiles;
CREATE POLICY perfiles_select_authenticated ON public.perfiles FOR SELECT USING (public.is_authenticated() AND is_active = true);
DROP POLICY IF EXISTS perfiles_insert_admin ON public.perfiles;
CREATE POLICY perfiles_insert_admin ON public.perfiles FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS perfiles_update_admin ON public.perfiles;
CREATE POLICY perfiles_update_admin ON public.perfiles FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS perfiles_delete_admin ON public.perfiles;
CREATE POLICY perfiles_delete_admin ON public.perfiles FOR DELETE USING (public.is_admin());

ALTER TABLE public.residentes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS residentes_select_authenticated ON public.residentes;
CREATE POLICY residentes_select_authenticated ON public.residentes FOR SELECT USING (public.is_authenticated());
DROP POLICY IF EXISTS residentes_insert_admin_supervisor ON public.residentes;
CREATE POLICY residentes_insert_admin_supervisor ON public.residentes FOR INSERT WITH CHECK (public.is_admin_or_supervisor());
DROP POLICY IF EXISTS residentes_update_admin_supervisor ON public.residentes;
CREATE POLICY residentes_update_admin_supervisor ON public.residentes FOR UPDATE USING (public.is_admin_or_supervisor());
DROP POLICY IF EXISTS residentes_delete_admin ON public.residentes;
CREATE POLICY residentes_delete_admin ON public.residentes FOR DELETE USING (public.is_admin());

ALTER TABLE public.visitas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS visitas_select_authenticated ON public.visitas;
CREATE POLICY visitas_select_authenticated ON public.visitas FOR SELECT USING (public.is_authenticated());
DROP POLICY IF EXISTS visitas_insert_authenticated ON public.visitas;
CREATE POLICY visitas_insert_authenticated ON public.visitas FOR INSERT WITH CHECK (public.is_authenticated());
DROP POLICY IF EXISTS visitas_update_authenticated ON public.visitas;
CREATE POLICY visitas_update_authenticated ON public.visitas FOR UPDATE USING (public.is_authenticated());
DROP POLICY IF EXISTS visitas_delete_admin ON public.visitas;
CREATE POLICY visitas_delete_admin ON public.visitas FOR DELETE USING (public.is_admin());

ALTER TABLE public.entregas_servicios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS entregas_select_authenticated ON public.entregas_servicios;
CREATE POLICY entregas_select_authenticated ON public.entregas_servicios FOR SELECT USING (public.is_authenticated());
DROP POLICY IF EXISTS entregas_insert_authenticated ON public.entregas_servicios;
CREATE POLICY entregas_insert_authenticated ON public.entregas_servicios FOR INSERT WITH CHECK (public.is_authenticated());
DROP POLICY IF EXISTS entregas_update_authenticated ON public.entregas_servicios;
CREATE POLICY entregas_update_authenticated ON public.entregas_servicios FOR UPDATE USING (public.is_authenticated());
DROP POLICY IF EXISTS entregas_delete_admin ON public.entregas_servicios;
CREATE POLICY entregas_delete_admin ON public.entregas_servicios FOR DELETE USING (public.is_admin());

ALTER TABLE public.areas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS areas_select_authenticated ON public.areas;
CREATE POLICY areas_select_authenticated ON public.areas FOR SELECT USING (public.is_authenticated() AND is_active = true);
DROP POLICY IF EXISTS areas_insert_admin ON public.areas;
CREATE POLICY areas_insert_admin ON public.areas FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS areas_update_admin ON public.areas;
CREATE POLICY areas_update_admin ON public.areas FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS areas_delete_admin ON public.areas;
CREATE POLICY areas_delete_admin ON public.areas FOR DELETE USING (public.is_admin());

ALTER TABLE public.dispositivos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dispositivos_select_authenticated ON public.dispositivos;
CREATE POLICY dispositivos_select_authenticated ON public.dispositivos FOR SELECT USING (public.is_authenticated() AND is_active = true);
DROP POLICY IF EXISTS dispositivos_insert_admin ON public.dispositivos;
CREATE POLICY dispositivos_insert_admin ON public.dispositivos FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS dispositivos_update_admin ON public.dispositivos;
CREATE POLICY dispositivos_update_admin ON public.dispositivos FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS dispositivos_delete_admin ON public.dispositivos;
CREATE POLICY dispositivos_delete_admin ON public.dispositivos FOR DELETE USING (public.is_admin());

ALTER TABLE public.permisos_acceso ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS permisos_select_own_or_admin ON public.permisos_acceso;
CREATE POLICY permisos_select_own_or_admin ON public.permisos_acceso FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.usuarios WHERE id = permisos_acceso.usuario_id AND uuid::text = auth.uid()::text) OR public.is_admin()
);
DROP POLICY IF EXISTS permisos_insert_admin ON public.permisos_acceso;
CREATE POLICY permisos_insert_admin ON public.permisos_acceso FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS permisos_update_admin ON public.permisos_acceso;
CREATE POLICY permisos_update_admin ON public.permisos_acceso FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS permisos_delete_admin ON public.permisos_acceso;
CREATE POLICY permisos_delete_admin ON public.permisos_acceso FOR DELETE USING (public.is_admin());

ALTER TABLE public.logs_acceso ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS logs_select_own_or_admin ON public.logs_acceso;
CREATE POLICY logs_select_own_or_admin ON public.logs_acceso FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.usuarios WHERE id = logs_acceso.usuario_id AND uuid::text = auth.uid()::text) OR public.is_admin()
);
DROP POLICY IF EXISTS logs_insert_authenticated ON public.logs_acceso;
CREATE POLICY logs_insert_authenticated ON public.logs_acceso FOR INSERT WITH CHECK (public.is_authenticated());
DROP POLICY IF EXISTS logs_update_admin ON public.logs_acceso;
CREATE POLICY logs_update_admin ON public.logs_acceso FOR UPDATE USING (public.is_admin());
DROP POLICY IF EXISTS logs_delete_admin ON public.logs_acceso;
CREATE POLICY logs_delete_admin ON public.logs_acceso FOR DELETE USING (public.is_admin());

ALTER TABLE public.sesiones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sesiones_select_own_or_admin ON public.sesiones;
CREATE POLICY sesiones_select_own_or_admin ON public.sesiones FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.usuarios WHERE id = sesiones.usuario_id AND uuid::text = auth.uid()::text) OR public.is_admin()
);
DROP POLICY IF EXISTS sesiones_insert_authenticated ON public.sesiones;
CREATE POLICY sesiones_insert_authenticated ON public.sesiones FOR INSERT WITH CHECK (public.is_authenticated());
DROP POLICY IF EXISTS sesiones_update_own_or_admin ON public.sesiones;
CREATE POLICY sesiones_update_own_or_admin ON public.sesiones FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.usuarios WHERE id = sesiones.usuario_id AND uuid::text = auth.uid()::text) OR public.is_admin()
);
DROP POLICY IF EXISTS sesiones_delete_own_or_admin ON public.sesiones;
CREATE POLICY sesiones_delete_own_or_admin ON public.sesiones FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.usuarios WHERE id = sesiones.usuario_id AND uuid::text = auth.uid()::text) OR public.is_admin()
);

ALTER TABLE public.auditoria ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auditoria_select_admin ON public.auditoria;
CREATE POLICY auditoria_select_admin ON public.auditoria FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS auditoria_insert_system ON public.auditoria;
CREATE POLICY auditoria_insert_system ON public.auditoria FOR INSERT WITH CHECK (true);

-- =====================================================
-- FIN SCHEMA COMPLETO
-- =====================================================


