-- =====================================================
-- ROLES RECOMENDADOS PARA SISTEMA DE CONTROL DE ACCESO
-- =====================================================

-- 1. NIVEL ADMINISTRATIVO (Nivel 8-10)
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Super Administrador', 'Control total del sistema sin restricciones', 10, '#d32f2f', 'admin_panel_settings'),
('Administrador', 'Gestión completa del sistema', 8, '#1976d2', 'admin_panel_settings')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 2. NIVEL OPERATIVO (Nivel 5-7)
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Supervisor de Seguridad', 'Supervisión de seguridad y control de acceso', 7, '#f57c00', 'security'),
('Guardia de Seguridad', 'Control de acceso en puertas y áreas', 6, '#388e3c', 'local_police'),
('Recepcionista', 'Atención al público y registro de visitas', 5, '#7b1fa2', 'person_add')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 3. NIVEL RESIDENCIAL (Nivel 2-4)
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Administrador de Condominio', 'Gestión del condominio y residentes', 4, '#5d4037', 'home_work'),
('Comité de Administración', 'Miembros del comité de administración', 3, '#455a64', 'group'),
('Residente', 'Propietario o arrendatario del condominio', 2, '#1976d2', 'person')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 4. NIVEL AUDITORÍA (Nivel 6-8)
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Auditor', 'Auditoría y reportes del sistema', 7, '#ff9800', 'assessment'),
('Analista de Datos', 'Análisis de patrones y estadísticas', 6, '#9c27b0', 'analytics')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 5. NIVEL TÉCNICO (Nivel 4-6)
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Soporte Técnico', 'Soporte del sistema y usuarios', 5, '#795548', 'support_agent'),
('Técnico de Mantenimiento', 'Mantenimiento de dispositivos y sistemas', 4, '#607d8b', 'build')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- =====================================================
-- PERFILES RECOMENDADOS
-- =====================================================

-- Super Administrador
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Super Admin', 'Perfil de super administrador con acceso total', 10, 
 ARRAY['usuarios', 'residentes', 'visitas', 'bitacora', 'dashboard', 'enrolamiento', 'configuracion', 'reporteria'], 
 '#d32f2f', 'admin_panel_settings')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Supervisor de Seguridad
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Supervisor Seguridad', 'Perfil para supervisión de seguridad', 7, 
 ARRAY['dashboard', 'bitacora', 'visitas', 'visitas-externas', 'residentes'], 
 '#f57c00', 'security')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Guardia de Seguridad
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Guardia', 'Perfil para guardias de seguridad', 6, 
 ARRAY['visitas', 'visitas-externas', 'enrolamiento', 'dashboard'], 
 '#388e3c', 'local_police')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Recepcionista
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Recepcionista', 'Perfil para recepcionistas', 5, 
 ARRAY['visitas', 'visitas-externas', 'residentes'], 
 '#7b1fa2', 'person_add')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Administrador de Condominio
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Admin Condominio', 'Perfil para administradores de condominio', 4, 
 ARRAY['residentes', 'dashboard', 'reporteria'], 
 '#5d4037', 'home_work')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Comité de Administración
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Comité', 'Perfil para miembros del comité', 3, 
 ARRAY['dashboard', 'reporteria', 'residentes'], 
 '#455a64', 'group')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Residente
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Residente', 'Perfil para residentes del condominio', 2, 
 ARRAY['dashboard', 'visitas'], 
 '#1976d2', 'person')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Auditor
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Auditor', 'Perfil para auditoría del sistema', 7, 
 ARRAY['bitacora', 'reporteria', 'dashboard'], 
 '#ff9800', 'assessment')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Analista de Datos
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Analista', 'Perfil para análisis de datos', 6, 
 ARRAY['reporteria', 'dashboard'], 
 '#9c27b0', 'analytics')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Soporte Técnico
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Soporte', 'Perfil para soporte técnico', 5, 
 ARRAY['usuarios', 'configuracion', 'dashboard'], 
 '#795548', 'support_agent')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- Técnico de Mantenimiento
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Técnico', 'Perfil para técnicos de mantenimiento', 4, 
 ARRAY['dashboard', 'configuracion'], 
 '#607d8b', 'build')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- =====================================================
-- VERIFICACIÓN
-- =====================================================

-- Mostrar todos los roles creados
SELECT 
    r.id,
    r.nombre,
    r.descripcion,
    r.nivel_acceso,
    r.color,
    r.icono,
    r.is_active
FROM roles r
WHERE r.is_active = true
ORDER BY r.nivel_acceso DESC;

-- Mostrar todos los perfiles creados
SELECT 
    p.id,
    p.nombre,
    p.descripcion,
    p.nivel_seguridad,
    p.modulos_acceso,
    p.color,
    p.icono,
    p.is_active
FROM perfiles p
WHERE p.is_active = true
ORDER BY p.nivel_seguridad DESC;

