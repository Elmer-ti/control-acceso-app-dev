-- =====================================================
-- CREAR USUARIO ADMINISTRADOR
-- Control de Acceso V2
-- =====================================================
-- Usuario: admin
-- Contraseña: Admin123!
-- =====================================================

-- 1. Insertar roles (si no existen)
INSERT INTO roles (nombre, descripcion, nivel_acceso) 
VALUES 
  ('Administrador', 'Gestión completa del sistema', 8)
ON CONFLICT (nombre) DO NOTHING;

-- 2. Insertar perfiles (si no existen)
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso) 
VALUES 
  ('Admin', 'Perfil administrativo completo', 8, 
   ARRAY['usuarios', 'residentes', 'visitas', 'bitacora', 'dashboard', 'enrolamiento'])
ON CONFLICT (nombre) DO NOTHING;

-- 3. Crear usuario administrador
INSERT INTO usuarios (
  nombre, 
  apellido, 
  email, 
  username, 
  password_hash, 
  rol_id, 
  perfil_id, 
  estado,
  is_active
)
VALUES (
  'Administrador',
  'Sistema',
  'admin@controlacceso.com',
  'admin',
  '$2b$10$50HXszQoAStS5JqO6HxiIOqFUoEFPe.s54IWO6kmpws5d4eT1fj0C',
  (SELECT id FROM roles WHERE nombre = 'Administrador' LIMIT 1),
  (SELECT id FROM perfiles WHERE nombre = 'Admin' LIMIT 1),
  'activo',
  true
)
ON CONFLICT (username) 
DO UPDATE SET 
  password_hash = EXCLUDED.password_hash,
  estado = 'activo',
  is_active = true,
  updated_at = CURRENT_TIMESTAMP;

-- 4. Verificar creación
SELECT 
  u.id,
  u.username,
  u.nombre || ' ' || u.apellido as nombre_completo,
  u.email,
  r.nombre as rol,
  p.nombre as perfil,
  u.estado,
  u.is_active,
  u.created_at
FROM usuarios u
LEFT JOIN roles r ON u.rol_id = r.id
LEFT JOIN perfiles p ON u.perfil_id = p.id
WHERE u.username = 'admin';

-- =====================================================
-- ✅ CREDENCIALES DE ACCESO
-- =====================================================
-- Usuario: admin
-- Contraseña: Admin123!
-- =====================================================

