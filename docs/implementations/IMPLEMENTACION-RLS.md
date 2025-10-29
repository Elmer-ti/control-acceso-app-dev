# Implementación de Row Level Security (RLS) en Supabase

## 📋 Índice

1. [Introducción](#introducción)
2. [Prerrequisitos](#prerrequisitos)
3. [Arquitectura de Seguridad](#arquitectura-de-seguridad)
4. [Proceso de Implementación](#proceso-de-implementación)
5. [Testing y Verificación](#testing-y-verificación)
6. [Troubleshooting](#troubleshooting)
7. [Rollback de Emergencia](#rollback-de-emergencia)

---

## Introducción

### ¿Qué es Row Level Security (RLS)?

Row Level Security (RLS) es una característica de PostgreSQL que permite controlar el acceso a filas individuales de una tabla basándose en las características del usuario que ejecuta la consulta.

### ¿Por qué implementar RLS?

- **Seguridad en profundidad**: Protección a nivel de base de datos, independiente del código de la aplicación
- **Prevención de fugas de datos**: Incluso si hay un bug en el código, RLS protege los datos
- **Cumplimiento normativo**: GDPR, HIPAA, y otras regulaciones requieren protección de datos
- **Defensa contra inyección SQL**: Capa adicional de seguridad

### Riesgos de NO implementar RLS

❌ **Sin RLS:**
- Cualquier bug en el código puede exponer todos los datos
- Un token comprometido da acceso total a la base de datos
- No hay protección contra acceso no autorizado
- Vulnerable a ataques de enumeración

✅ **Con RLS:**
- Los datos están protegidos incluso con bugs en el código
- Los tokens solo dan acceso a datos autorizados
- Protección automática contra acceso no autorizado
- Imposible enumerar datos de otros usuarios

---

## Prerrequisitos

### 1. Backup de la Base de Datos

```sql
-- En Supabase Dashboard > Database > Backups
-- O usa el CLI:
supabase db dump > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2. Verificar Estructura de Usuarios

```sql
-- Verificar que existe la tabla usuarios con columna uuid
SELECT 
    id, uuid, username, rol_id, estado, is_active
FROM usuarios
WHERE rol_id = 1
LIMIT 5;
```

### 3. Configurar Variable de Entorno

```env
# .env.local
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_aqui
```

⚠️ **IMPORTANTE**: El `service_role_key` BYPASEA RLS. NUNCA lo expongas al cliente.

### 4. Horario de Implementación

- ✅ **Recomendado**: Horario de bajo tráfico (2-5 AM)
- ✅ **Ambiente**: Primero en desarrollo/staging
- ❌ **Evitar**: Horario pico o días críticos

---

## Arquitectura de Seguridad

### Niveles de Acceso

```
┌─────────────────────────────────────────┐
│  SUPABASE AUTH (auth.uid())             │
│  ↓                                       │
│  ROW LEVEL SECURITY (Policies)          │
│  ↓                                       │
│  APPLICATION CODE (Validaciones)        │
│  ↓                                       │
│  DATA                                   │
└─────────────────────────────────────────┘
```

### Roles del Sistema

| Rol ID | Nombre | Nivel | Permisos RLS |
|--------|--------|-------|--------------|
| 1 | Administrador | Admin | Acceso total |
| 2 | Supervisor | Supervisor | Lectura + Operaciones limitadas |
| 3 | Guardia | Usuario | Solo lectura + crear registros |

### Políticas por Tabla

#### Tabla: `usuarios`
- ✅ **SELECT**: Usuario propio O Admin
- ✅ **INSERT**: Solo Admin
- ✅ **UPDATE**: Usuario propio (campos limitados) O Admin
- ✅ **DELETE**: Solo Admin

#### Tabla: `visitas`
- ✅ **SELECT**: Todos los autenticados
- ✅ **INSERT**: Todos los autenticados
- ✅ **UPDATE**: Todos los autenticados
- ✅ **DELETE**: Solo Admin

#### Tabla: `auditoria`
- ✅ **SELECT**: Solo Admin
- ✅ **INSERT**: Sistema (via triggers)
- ❌ **UPDATE**: No permitido (inmutabilidad)
- ❌ **DELETE**: No permitido (permanencia)

Ver políticas completas en `scripts/database/01-habilitar-rls-completo.sql`

---

## Proceso de Implementación

### Paso 1: Preparación (5 minutos)

1. **Crear backup**
```bash
# En Supabase Dashboard
Database > Backups > Create backup
```

2. **Notificar al equipo**
```
"Iniciando implementación de RLS. 
Sistema puede tener intermitencias por 15 minutos.
Rollback disponible si es necesario."
```

3. **Preparar scripts**
```bash
cd scripts/database
ls -la 01-habilitar-rls-completo.sql
ls -la 02-verificar-rls.sql
ls -la 03-deshabilitar-rls-rollback.sql
```

### Paso 2: Implementar RLS (10 minutos)

1. **Abrir Supabase SQL Editor**
   - Ir a [Supabase Dashboard](https://app.supabase.com)
   - Seleccionar proyecto
   - Ir a SQL Editor

2. **Ejecutar script principal**
   - Copiar contenido de `01-habilitar-rls-completo.sql`
   - Pegar en SQL Editor
   - Click en "Run"
   - ⏱️ Esperar ~30 segundos

3. **Verificar ejecución**
```sql
-- Debe retornar: ✅ IMPLEMENTACIÓN COMPLETA
SELECT 
    (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true) as tablas_rls,
    (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public') as total_politicas;
```

### Paso 3: Verificación Inicial (5 minutos)

1. **Ejecutar script de verificación**
   - Copiar contenido de `02-verificar-rls.sql`
   - Ejecutar en SQL Editor
   - Revisar cada sección

2. **Verificar resultados esperados**
   - ✅ 13+ tablas con RLS habilitado
   - ✅ 40+ políticas creadas
   - ✅ 3 funciones helper creadas

### Paso 4: Testing Funcional (10 minutos)

#### Test 1: Login y Dashboard
```bash
# Como usuario normal
1. Login en la aplicación
2. Verificar que dashboard carga
3. Verificar que NO se ven usuarios de otros
4. Verificar que NO se puede acceder a /api/users/all
```

#### Test 2: Operaciones CRUD como Usuario Normal
```bash
# Debe FUNCIONAR:
✅ Ver propio perfil
✅ Actualizar propio perfil
✅ Ver visitas
✅ Crear visita

# Debe FALLAR:
❌ Ver lista completa de usuarios
❌ Crear nuevo usuario
❌ Eliminar usuarios
❌ Ver auditoría
```

#### Test 3: Operaciones como Admin
```bash
# Todo debe FUNCIONAR:
✅ Ver todos los usuarios
✅ Crear usuarios
✅ Actualizar usuarios
✅ Eliminar usuarios
✅ Ver auditoría
✅ Ver estadísticas completas
```

### Paso 5: Ajustar Código de Aplicación (15 minutos)

#### Verificar uso correcto de clientes Supabase

**❌ INCORRECTO (en API routes):**
```typescript
// app/api/users/route.ts
import { supabase } from '@/app/lib/supabase'; // ❌ Respeta RLS

export async function GET() {
  const { data } = await supabase
    .from('usuarios')
    .select('*'); // ❌ Puede fallar con RLS
  
  return Response.json(data);
}
```

**✅ CORRECTO (en API routes):**
```typescript
// app/api/users/route.ts
import { supabaseAdmin } from '@/app/lib/supabase'; // ✅ Bypasea RLS

export async function GET(request: Request) {
  // Verificar autorización manualmente
  const user = await getUserFromToken(request);
  if (user.rol_id !== 1) {
    return Response.json({ error: 'Unauthorized' }, { status: 403 });
  }
  
  const { data } = await supabaseAdmin
    .from('usuarios')
    .select('*'); // ✅ Funciona correctamente
  
  return Response.json(data);
}
```

#### Actualizar endpoints de API

```bash
# Buscar todos los usos de supabase en API routes
grep -r "from '@/app/lib/supabase'" app/api/
```

**Regla general:**
- 🔴 **API Routes del servidor**: Usar `supabaseAdmin` + validación manual
- 🟢 **Componentes del cliente**: Usar `supabase` (RLS se aplica automáticamente)

### Paso 6: Monitoreo Post-Implementación (24 horas)

#### Primera Hora
- ✅ Verificar logs de errores cada 10 minutos
- ✅ Monitorear quejas de usuarios
- ✅ Verificar métricas de performance

#### Primeras 24 Horas
- ✅ Revisar logs 3 veces al día
- ✅ Verificar que no haya errores de permisos
- ✅ Monitorear latencia de queries

#### Primera Semana
- ✅ Revisión diaria de logs
- ✅ Análisis de performance
- ✅ Documentar cualquier issue

---

## Testing y Verificación

### Suite de Tests Manuales

#### Test Suite 1: Autenticación
```bash
✅ Test 1.1: Login exitoso
  - Credenciales válidas
  - Token generado
  - Dashboard accesible

✅ Test 1.2: Login con credenciales inválidas
  - Debe rechazar
  - No debe dar información sobre existencia de usuario

✅ Test 1.3: Acceso sin token
  - Debe redirigir a login
  - No debe exponer datos
```

#### Test Suite 2: Permisos de Usuario Normal
```bash
✅ Test 2.1: Ver propio perfil
  GET /api/users/me
  Expected: 200 con datos propios

❌ Test 2.2: Ver perfil de otro usuario
  GET /api/users/[otro_id]
  Expected: 403 Forbidden

✅ Test 2.3: Actualizar propio perfil
  PATCH /api/users/me
  Expected: 200

❌ Test 2.4: Actualizar perfil de otro
  PATCH /api/users/[otro_id]
  Expected: 403 Forbidden

❌ Test 2.5: Crear usuario
  POST /api/users
  Expected: 403 Forbidden

❌ Test 2.6: Eliminar usuario
  DELETE /api/users/[id]
  Expected: 403 Forbidden
```

#### Test Suite 3: Permisos de Admin
```bash
✅ Test 3.1: Ver todos los usuarios
  GET /api/users
  Expected: 200 con todos los usuarios

✅ Test 3.2: Crear usuario
  POST /api/users
  Expected: 201

✅ Test 3.3: Actualizar cualquier usuario
  PATCH /api/users/[id]
  Expected: 200

✅ Test 3.4: Eliminar usuario
  DELETE /api/users/[id]
  Expected: 200

✅ Test 3.5: Ver auditoría
  GET /api/auditoria
  Expected: 200 con registros
```

### Tests Automatizados (Opcional)

```typescript
// __tests__/rls/usuarios.test.ts
import { createClient } from '@supabase/supabase-js';

describe('RLS - Usuarios', () => {
  let supabaseUser: SupabaseClient;
  let supabaseAdmin: SupabaseClient;

  beforeEach(() => {
    // Cliente con token de usuario normal
    supabaseUser = createClient(url, anonKey);
    
    // Cliente con service_role (admin)
    supabaseAdmin = createClient(url, serviceRoleKey);
  });

  it('Usuario normal NO puede ver otros usuarios', async () => {
    // Login como usuario normal
    await supabaseUser.auth.signInWithPassword({
      email: 'user@test.com',
      password: 'password'
    });

    // Intentar ver todos los usuarios
    const { data, error } = await supabaseUser
      .from('usuarios')
      .select('*');

    // Debe retornar solo su propio usuario
    expect(data).toHaveLength(1);
    expect(data[0].email).toBe('user@test.com');
  });

  it('Admin PUEDE ver todos los usuarios', async () => {
    // Login como admin
    await supabaseUser.auth.signInWithPassword({
      email: 'admin@test.com',
      password: 'password'
    });

    const { data } = await supabaseUser
      .from('usuarios')
      .select('*');

    // Debe retornar múltiples usuarios
    expect(data.length).toBeGreaterThan(1);
  });
});
```

---

## Troubleshooting

### Problema 1: "new row violates row-level security policy"

**Síntoma:**
```
Error: new row violates row-level security policy for table "usuarios"
```

**Causa:** Intentando crear/actualizar registro sin permisos.

**Solución:**
```typescript
// ❌ Incorrecto
const { data } = await supabase.from('usuarios').insert(newUser);

// ✅ Correcto
const { data } = await supabaseAdmin.from('usuarios').insert(newUser);
```

### Problema 2: Queries muy lentas después de RLS

**Síntoma:** Queries que antes tardaban 100ms ahora tardan 2s+

**Causa:** RLS agrega joins y condiciones adicionales.

**Solución:**
```sql
-- Agregar índices en columnas usadas en políticas
CREATE INDEX idx_usuarios_uuid ON usuarios(uuid);
CREATE INDEX idx_usuarios_rol_id ON usuarios(rol_id);
CREATE INDEX idx_usuarios_estado ON usuarios(estado);

-- Optimizar política
-- ANTES (lenta)
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT
  USING (
    auth.uid()::text = uuid::text
    OR EXISTS (SELECT 1 FROM usuarios WHERE uuid::text = auth.uid()::text AND rol_id = 1)
  );

-- DESPUÉS (rápida)
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT
  USING (
    auth.uid()::text = uuid::text
    OR is_admin() -- Función SECURITY DEFINER cacheable
  );
```

### Problema 3: Dashboard vacío después de RLS

**Síntoma:** Dashboard carga pero no muestra datos.

**Causa:** Políticas demasiado restrictivas o auth.uid() no está configurado.

**Diagnóstico:**
```sql
-- Verificar que auth.uid() funciona
SELECT auth.uid();

-- Si retorna NULL, el problema es de autenticación
-- Verificar que el token JWT es válido
```

**Solución:**
```typescript
// Verificar que se está enviando el token correctamente
const supabase = createClient(url, anonKey, {
  global: {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
});
```

### Problema 4: "permission denied for function is_admin"

**Síntoma:**
```
Error: permission denied for function is_admin
```

**Causa:** Las funciones helper no tienen `SECURITY DEFINER`.

**Solución:**
```sql
-- Recrear la función con SECURITY DEFINER
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM usuarios 
    WHERE uuid::text = auth.uid()::text 
    AND rol_id = 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; -- ← IMPORTANTE
```

### Problema 5: Auditoría no se registra

**Síntoma:** Tabla `auditoria` no tiene nuevos registros.

**Causa:** Triggers no tienen permisos para insertar con RLS.

**Solución:**
```sql
-- La función del trigger debe tener SECURITY DEFINER
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
  -- ... código del trigger ...
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; -- ← IMPORTANTE

-- Y la política debe permitir inserciones del sistema
CREATE POLICY "auditoria_insert_system" ON auditoria
  FOR INSERT
  WITH CHECK (true); -- Permite inserciones desde triggers
```

---

## Rollback de Emergencia

### Cuándo Hacer Rollback

❌ **Hacer rollback si:**
- La aplicación está completamente rota
- No se puede hacer login
- Pérdida masiva de funcionalidad
- Errores críticos en producción

⚠️ **NO hacer rollback si:**
- Solo algunos endpoints tienen problemas (arreglar las políticas específicas)
- Performance ligeramente degradada (optimizar índices primero)
- Errores menores o esporádicos

### Proceso de Rollback

#### Opción 1: Rollback Completo (Rápido)

```sql
-- Ejecutar el script de rollback
-- scripts/database/03-deshabilitar-rls-rollback.sql

-- Verificar
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND rowsecurity = true;
-- Debe retornar 0 filas
```

**Tiempo estimado:** 2 minutos  
**Impacto:** Seguridad comprometida hasta reimplementar

#### Opción 2: Rollback Parcial (por tabla)

```sql
-- Deshabilitar RLS solo en tabla problemática
ALTER TABLE usuarios DISABLE ROW LEVEL SECURITY;

-- Eliminar políticas específicas
DROP POLICY "usuarios_select_own" ON usuarios;
```

**Tiempo estimado:** 30 segundos por tabla  
**Impacto:** Menor, otras tablas siguen protegidas

#### Opción 3: Ajustar Política Específica

```sql
-- Modificar política problemática
DROP POLICY "usuarios_select_own" ON usuarios;

-- Crear política más permisiva temporalmente
CREATE POLICY "usuarios_select_temp" ON usuarios
  FOR SELECT
  USING (true); -- ⚠️ TEMPORAL - permite todo
```

**Tiempo estimado:** 1 minuto  
**Impacto:** Mínimo, solo afecta a operación específica

### Post-Rollback

#### Acciones Inmediatas
1. ✅ Notificar al equipo
2. ✅ Documentar el incidente
3. ✅ Identificar causa raíz
4. ✅ Crear plan de remediación

#### Medidas de Seguridad Temporales
```typescript
// Agregar validaciones manuales en código
export async function GET(request: Request) {
  const user = await getUserFromToken(request);
  
  // Validación manual mientras RLS está deshabilitado
  if (!user || user.rol_id !== 1) {
    return Response.json({ error: 'Unauthorized' }, { status: 403 });
  }
  
  // ... resto del código
}
```

#### Plan de Reimplementación
1. Corregir problema identificado
2. Probar en ambiente de desarrollo
3. Probar en staging
4. Implementar gradualmente en producción
5. Monitorear de cerca

---

## Checklist Final

### Pre-Implementación
- [ ] Backup de base de datos creado
- [ ] Scripts descargados y revisados
- [ ] Equipo notificado
- [ ] Horario de bajo tráfico confirmado
- [ ] Plan de rollback revisado

### Durante Implementación
- [ ] Script 01-habilitar-rls-completo.sql ejecutado
- [ ] Script 02-verificar-rls.sql ejecutado
- [ ] 13+ tablas con RLS habilitado
- [ ] 40+ políticas creadas
- [ ] 3 funciones helper creadas

### Testing
- [ ] Login funciona
- [ ] Dashboard carga
- [ ] Usuario normal NO ve datos de otros
- [ ] Admin SÍ ve todos los datos
- [ ] CRUD de visitas funciona
- [ ] Auditoría registra cambios
- [ ] Sin errores en consola

### Post-Implementación
- [ ] Monitoreo configurado
- [ ] Performance aceptable
- [ ] Sin errores críticos
- [ ] Documentación actualizada
- [ ] Equipo informado del éxito

---

## Recursos Adicionales

### Documentación Oficial
- [PostgreSQL RLS](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [Supabase RLS](https://supabase.com/docs/guides/auth/row-level-security)
- [Auth Helpers](https://supabase.com/docs/guides/auth/auth-helpers)

### Scripts del Proyecto
- `scripts/database/01-habilitar-rls-completo.sql` - Implementación completa
- `scripts/database/02-verificar-rls.sql` - Verificación y diagnóstico
- `scripts/database/03-deshabilitar-rls-rollback.sql` - Rollback de emergencia

### Contacto de Soporte
- **Emergencias**: [Email/Slack del equipo]
- **Supabase Support**: support@supabase.com
- **Documentación del proyecto**: `/docs/implementations/`

---

**Última actualización:** 29 de Octubre, 2025  
**Versión:** 1.0  
**Autor:** Control Acceso V2 Team

