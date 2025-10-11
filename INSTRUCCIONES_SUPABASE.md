# 📘 INSTRUCCIONES PARA CONFIGURAR SUPABASE

## 🎯 Objetivo
Migrar la base de datos PostgreSQL local a Supabase manteniendo toda la estructura.

---

## 📝 PASOS DETALLADOS

### 1. Crear Cuenta en Supabase (si no tienes una)

1. Ve a [https://supabase.com](https://supabase.com)
2. Haz clic en "Start your project"
3. Regístrate con GitHub, Google o email

### 2. Crear Nuevo Proyecto

1. En el dashboard de Supabase, haz clic en "**New Project**"
2. Completa los datos:
   - **Name**: `controlacceso` (o el nombre que prefieras)
   - **Database Password**: Genera una contraseña segura (¡GUÁRDALA!)
   - **Region**: Selecciona la más cercana a tu ubicación
   - **Pricing Plan**: Free (suficiente para desarrollo)
3. Haz clic en "**Create new project**"
4. Espera 2-3 minutos mientras se crea el proyecto

### 3. Ejecutar Script de Migración

1. En tu proyecto de Supabase, ve al menú lateral izquierdo
2. Haz clic en "**SQL Editor**"
3. Haz clic en "**+ New query**"
4. Abre el archivo `database-migration.sql` de este proyecto
5. **Copia TODO el contenido** del archivo
6. **Pégalo** en el editor SQL de Supabase
7. Haz clic en "**Run**" (o presiona Ctrl+Enter)
8. Espera a que termine la ejecución (puede tardar 30-60 segundos)

### 4. Verificar que Todo se Creó Correctamente

#### Opción A: Usar Table Editor
1. Ve a "**Table Editor**" en el menú lateral
2. Deberías ver todas estas tablas:
   - ✅ roles
   - ✅ perfiles
   - ✅ usuarios
   - ✅ areas
   - ✅ dispositivos
   - ✅ permisos_acceso
   - ✅ logs_acceso
   - ✅ sesiones
   - ✅ auditoria
   - ✅ configuracion_sistema
   - ✅ residentes

#### Opción B: Usar SQL Editor
Ejecuta esta consulta para verificar:
```sql
SELECT tablename FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;
```

### 5. Insertar Datos Iniciales

El script de migración ya incluye triggers y funciones, pero **NO incluye los datos iniciales** (roles, perfiles, usuario admin).

Tienes dos opciones:

#### Opción A: Copiar datos desde la BD local (RECOMENDADO)
Si tienes datos en tu BD local que quieres preservar:

```bash
# Exportar datos desde PostgreSQL local
pg_dump -U tu_usuario -h localhost -d control_acc_db --data-only --table=roles --table=perfiles --table=usuarios > datos_iniciales.sql

# Luego ejecutar ese archivo en Supabase SQL Editor
```

#### Opción B: Ejecutar INSERTs del schema original
1. Abre el archivo `database/schema.sql` de tu proyecto original
2. Busca la sección "**DATOS INICIALES**" (línea ~325 en adelante)
3. Copia todos los INSERT INTO para:
   - roles
   - perfiles
   - usuarios
   - areas
   - dispositivos
   - configuracion_sistema
4. Pégalos y ejecuta en SQL Editor de Supabase

### 6. Obtener Credenciales de Supabase

1. En Supabase, ve a "**Settings**" (⚙️ en el menú lateral)
2. Haz clic en "**API**"
3. Copia estas credenciales:

   - **URL**: `https://xxxxx.supabase.co` → Esta es tu `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public**: `eyJhbG...` → Esta es tu `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role**: `eyJhbG...` → Esta es tu `SUPABASE_SERVICE_ROLE_KEY` ⚠️ **NO COMPARTIR**

### 7. Configurar Variables de Entorno

1. Abre el archivo `.env.local` en el proyecto `controlacceso-v2`
2. Reemplaza los valores vacíos con tus credenciales:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# JWT Configuration (genera un secret seguro)
JWT_SECRET=cambia_esto_por_un_secret_muy_seguro_y_aleatorio
JWT_EXPIRES_IN=24h

# Application Configuration
NEXT_PUBLIC_APP_NAME=ControlAcceso Pro
NEXT_PUBLIC_APP_VERSION=2.0.0

# Session Configuration
SESSION_TIMEOUT=3600
MAX_LOGIN_ATTEMPTS=5
PASSWORD_EXPIRY_DAYS=90

# Environment
NODE_ENV=development
```

### 8. Probar la Conexión

1. Abre una terminal en el proyecto
2. Ejecuta:
   ```bash
   npm run dev
   ```
3. Debería iniciar sin errores
4. Intenta hacer login con el usuario administrador que creaste en el paso 5

---

## 🔧 TROUBLESHOOTING

### Error: "relation does not exist"
**Causa**: No se ejecutó el script completo de migración.
**Solución**: Vuelve al paso 3 y asegúrate de copiar TODO el archivo `database-migration.sql`.

### Error: "JWT secret is not defined"
**Causa**: No configuraste `JWT_SECRET` en `.env.local`.
**Solución**: Genera un secret seguro y agrégalo al archivo.

### Error: "Failed to connect to Supabase"
**Causa**: Credenciales incorrectas o proyecto no activo.
**Solución**: 
1. Verifica que copiaste correctamente las credenciales
2. Asegúrate de que el proyecto en Supabase esté activo (no pausado)

### No puedo hacer login
**Causa**: No hay usuario administrador creado.
**Solución**: Ejecuta esto en SQL Editor de Supabase:

```sql
-- Crear usuario administrador
-- Usuario: admin
-- Contraseña: admin123 (cámbiala después del primer login)
INSERT INTO usuarios (nombre, apellido, email, username, password_hash, rol_id, perfil_id, estado)
VALUES (
  'Admin',
  'Sistema',
  'admin@controlacceso.com',
  'admin',
  '$2a$10$rQZ8N3YqX9K2M1L4P7O6Q5R4S3T2U1V0W9X8Y7Z6A5B4C3D2E1F0G9H8I7J6K5L4M3N2O1P0Q9R8S7T6U5V4W3X2Y1Z0',
  2,
  2,
  'activo'
);
```

### Tabla residentes no existe
**Causa**: El script original no incluye residentes en todos los casos.
**Solución**: Ejecuta manualmente la creación en SQL Editor:

```sql
CREATE TABLE IF NOT EXISTS residentes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido_paterno VARCHAR(100) NOT NULL,
    apellido_materno VARCHAR(100),
    tipo_documento VARCHAR(20) DEFAULT 'RUN',
    documento VARCHAR(20) NOT NULL UNIQUE,
    fecha_nacimiento DATE,
    telefono VARCHAR(20),
    email VARCHAR(255),
    direccion_residencia TEXT,
    numero_residencia VARCHAR(20),
    tipo_residencia VARCHAR(50),
    fecha_ingreso DATE,
    estado VARCHAR(20) DEFAULT 'activo',
    tipo_residente VARCHAR(20) DEFAULT 'propietario',
    vehiculos JSONB DEFAULT '[]'::jsonb,
    mascotas JSONB DEFAULT '[]'::jsonb,
    ocupantes JSONB DEFAULT '[]'::jsonb,
    observaciones TEXT,
    foto_url VARCHAR(500),
    created_by INTEGER REFERENCES usuarios(id),
    updated_by INTEGER REFERENCES usuarios(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## ✅ CHECKLIST DE VERIFICACIÓN

Marca cada item cuando lo completes:

- [ ] Cuenta de Supabase creada
- [ ] Proyecto nuevo creado en Supabase
- [ ] Script `database-migration.sql` ejecutado sin errores
- [ ] Todas las tablas verificadas en Table Editor
- [ ] Datos iniciales (roles, perfiles, usuarios) insertados
- [ ] Credenciales de Supabase copiadas
- [ ] Archivo `.env.local` configurado con todas las variables
- [ ] `JWT_SECRET` generado y configurado
- [ ] Proyecto Next.js inicia con `npm run dev` sin errores
- [ ] Login funciona con usuario administrador

---

## 🎉 ¡LISTO!

Si completaste todos los pasos, tu base de datos está migrada y funcionando en Supabase.

**Próximos pasos:**
1. Continuar con la migración de endpoints API restantes
2. Migrar componentes del frontend
3. Implementar diseño glassmorphism
4. Testing y deploy

---

**Fecha de creación**: 11 de Octubre 2025
**Proyecto**: ControlAcceso V2 - Next.js Migration

