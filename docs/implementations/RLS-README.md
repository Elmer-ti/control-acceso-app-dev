# 🔒 Row Level Security (RLS) - Guía Rápida

## ¿Qué es esto?

Este directorio contiene todos los scripts y documentación necesarios para implementar **Row Level Security (RLS)** en tu base de datos Supabase. RLS es una capa de seguridad crítica que protege tus datos a nivel de base de datos.

---

## 🚀 Quick Start (15 minutos)

### 1. Preparación (5 min)
```bash
# Hacer backup en Supabase Dashboard
Database > Backups > Create backup

# Verificar que tienes las credenciales
echo $SUPABASE_SERVICE_ROLE_KEY
```

### 2. Implementación (5 min)
```sql
-- En Supabase SQL Editor:
-- 1. Copiar contenido de: scripts/database/01-habilitar-rls-completo.sql
-- 2. Pegar en SQL Editor
-- 3. Ejecutar (Run)
```

### 3. Verificación (5 min)
```sql
-- En Supabase SQL Editor:
-- 1. Copiar contenido de: scripts/database/02-verificar-rls.sql
-- 2. Ejecutar y revisar resultados
-- Esperado: "✅ IMPLEMENTACIÓN COMPLETA"
```

---

## 📁 Archivos Incluidos

### Scripts SQL

| Archivo | Propósito | Tiempo |
|---------|-----------|--------|
| `scripts/database/01-habilitar-rls-completo.sql` | Implementa RLS en todas las tablas | ~30 seg |
| `scripts/database/02-verificar-rls.sql` | Verifica que RLS funciona correctamente | ~10 seg |
| `scripts/database/03-deshabilitar-rls-rollback.sql` | Rollback de emergencia | ~20 seg |

### Documentación

| Archivo | Descripción |
|---------|-------------|
| `docs/implementations/IMPLEMENTACION-RLS.md` | Guía completa (60+ páginas) |
| `docs/implementations/CHECKLIST-RLS-IMPLEMENTACION.md` | Checklist ejecutable paso a paso |
| `docs/implementations/RLS-README.md` | Este archivo (guía rápida) |

---

## 🎯 ¿Qué hace RLS?

### Sin RLS ❌
```typescript
// Cualquier usuario con un token puede hacer esto:
const { data } = await supabase
  .from('usuarios')
  .select('*');

// Resultado: TODOS los usuarios de la base de datos 😱
```

### Con RLS ✅
```typescript
// El mismo código, pero con RLS:
const { data } = await supabase
  .from('usuarios')
  .select('*');

// Resultado: Solo el usuario autenticado O todos si es admin ✅
```

---

## 🔑 Conceptos Clave

### 1. Clientes Supabase

```typescript
// ❌ INCORRECTO en API routes
import { supabase } from '@/app/lib/supabase';
await supabase.from('usuarios').select('*'); // Respeta RLS

// ✅ CORRECTO en API routes
import { supabaseAdmin } from '@/app/lib/supabase';
await supabaseAdmin.from('usuarios').select('*'); // Bypasea RLS
```

**Regla de oro:**
- **Cliente:** Use `supabase` (respeta RLS)
- **Servidor:** Use `supabaseAdmin` + validación manual

### 2. Políticas por Rol

| Rol | SELECT | INSERT | UPDATE | DELETE |
|-----|--------|--------|--------|--------|
| **Usuario Normal** | Solo propios datos | No | Solo propios datos | No |
| **Supervisor** | Todos | Limitado | Limitado | No |
| **Admin** | Todos | Sí | Sí | Sí |

### 3. Tablas Protegidas

✅ **Con RLS habilitado:**
- `usuarios` - Solo ver propio perfil (excepto admins)
- `visitas` - Todos ven, solo admins eliminan
- `residentes` - Todos ven, solo admins/supervisores modifican
- `entregas_servicios` - Todos ven y crean, solo admins eliminan
- `auditoria` - Solo admins ven
- `sesiones` - Solo propias sesiones (excepto admins)
- Y 7 más...

---

## ⚡ Comandos Rápidos

### Verificar estado de RLS
```sql
-- ¿Está habilitado?
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename = 'usuarios';

-- ¿Cuántas políticas hay?
SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public';
```

### Ver políticas de una tabla
```sql
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'usuarios';
```

### Probar si eres admin
```sql
SELECT is_admin(); -- true/false
```

---

## 🔍 Testing Rápido

### Test 1: Login como usuario normal
```bash
1. Login en la app
2. Ir a /dashboard
3. Abrir Developer Tools > Network
4. Buscar llamada a /api/users
5. Verificar que SOLO ves tu usuario
```

**✅ Esperado:** Solo ves tu propio usuario  
**❌ Problema:** Ves todos los usuarios → RLS no funcionando

### Test 2: Login como admin
```bash
1. Login como admin
2. Ir a /usuarios
3. Verificar que ves TODOS los usuarios
```

**✅ Esperado:** Ves todos los usuarios  
**❌ Problema:** No ves usuarios → Política de admin rota

### Test 3: Crear usuario como no-admin
```bash
1. Login como guardia
2. Intentar crear usuario
3. Debe RECHAZAR la operación
```

**✅ Esperado:** Error 403 Forbidden  
**❌ Problema:** Usuario creado → RLS no funcionando

---

## 🚨 Troubleshooting Rápido

### Error: "new row violates row-level security policy"

**Problema:** Intentando crear/actualizar sin permisos.

**Solución:**
```typescript
// Cambiar de:
const { data } = await supabase.from('usuarios').insert(newUser);

// A:
const { data } = await supabaseAdmin.from('usuarios').insert(newUser);
```

### Error: Dashboard vacío

**Problema:** Políticas muy restrictivas o token inválido.

**Diagnóstico:**
```sql
SELECT auth.uid(); -- Si retorna NULL, problema de auth
```

**Solución:** Verificar que el token JWT se está enviando correctamente.

### Error: Queries muy lentas

**Problema:** RLS agrega overhead.

**Solución:**
```sql
-- Agregar índices
CREATE INDEX idx_usuarios_uuid ON usuarios(uuid);
CREATE INDEX idx_usuarios_rol_id ON usuarios(rol_id);
```

---

## 🔄 Rollback Rápido

**Si algo sale mal:**

```sql
-- Ejecutar: scripts/database/03-deshabilitar-rls-rollback.sql
-- Tiempo: ~20 segundos
-- Impacto: Deshabilita RLS (seguridad comprometida)
```

⚠️ **Solo usar en emergencia:**
- Aplicación completamente rota
- No se puede hacer login
- Pérdida masiva de funcionalidad

---

## 📊 Checklist Mínimo

Antes de dar por terminado:

- [ ] RLS habilitado en 13+ tablas
- [ ] 40+ políticas creadas
- [ ] Login funciona (usuario y admin)
- [ ] Dashboard carga sin errores
- [ ] Usuario normal NO ve datos de otros
- [ ] Admin SÍ ve todos los datos
- [ ] No hay errores en consola
- [ ] Performance aceptable (< 500ms overhead)

---

## 📞 Necesitas Ayuda?

### Recursos
1. **Documentación completa:** `docs/implementations/IMPLEMENTACION-RLS.md`
2. **Checklist detallado:** `docs/implementations/CHECKLIST-RLS-IMPLEMENTACION.md`
3. **Supabase Docs:** https://supabase.com/docs/guides/auth/row-level-security

### FAQ

**P: ¿Puedo implementar RLS tabla por tabla?**  
R: Sí, pero no recomendado. Mejor implementar todo de una vez en horario de bajo tráfico.

**P: ¿RLS afecta la performance?**  
R: Sí, ~10-20% de overhead. Pero la seguridad lo vale. Optimiza con índices.

**P: ¿Qué pasa si no implemento RLS?**  
R: Tu aplicación es vulnerable. Cualquier bug o token comprometido puede exponer todos los datos.

**P: ¿Cuánto tiempo toma?**  
R: ~15 minutos para implementar + ~20 minutos para testing completo.

**P: ¿Puedo hacer rollback?**  
R: Sí, ejecutando el script `03-deshabilitar-rls-rollback.sql` (< 1 minuto).

---

## 🎓 Próximos Pasos

Después de implementar RLS:

1. ✅ **Rate Limiting** - Prevenir ataques de fuerza bruta
2. ✅ **Logging mejorado** - Eliminar console.logs
3. ✅ **Testing automatizado** - Jest + Testing Library
4. ✅ **TypeScript strict** - Tipos generados de Supabase

Ver: `CHECKLIST-MEJORAS-CRITICAS.md`

---

**¿Listo para empezar?**

👉 Ir a: `docs/implementations/CHECKLIST-RLS-IMPLEMENTACION.md`

---

**Versión:** 1.0  
**Última actualización:** 29 de Octubre, 2025  
**Tiempo estimado total:** 35 minutos

