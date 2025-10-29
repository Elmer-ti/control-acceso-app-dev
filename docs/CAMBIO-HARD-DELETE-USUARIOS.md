# Cambio a HARD DELETE - Eliminación Permanente de Usuarios

## ⚠️ CAMBIO IMPLEMENTADO

Se ha cambiado de **SOFT DELETE** (marcar como inactivo) a **HARD DELETE** (eliminación física permanente).

## 🔧 Cambios Realizados

### Antes (SOFT DELETE):
```typescript
// UPDATE marcando como inactivo
.update({
  is_active: false,
  estado: 'inactivo',
  updated_by
})
```

### Ahora (HARD DELETE):
```typescript
// DELETE eliminando el registro completamente
.delete()
.eq('id', parseInt(id))
```

## 🚨 ADVERTENCIAS CRÍTICAS

### 1. Pérdida de Datos
- ❌ El usuario se elimina **PERMANENTEMENTE**
- ❌ **NO se puede recuperar** después
- ❌ Se pierde todo el historial del usuario

### 2. Integridad Referencial
Si el usuario tiene registros relacionados en otras tablas, **la eliminación FALLARÁ** con este error:

```
Error: No se puede eliminar el usuario porque tiene registros relacionados 
(bitácora, visitas, etc.)
```

## 🔧 SOLUCIÓN: Configurar ON DELETE CASCADE

Para que funcione correctamente, debes configurar las relaciones en Supabase:

### En Supabase SQL Editor, ejecuta:

```sql
-- ============================================
-- CONFIGURAR ON DELETE CASCADE EN TABLAS RELACIONADAS
-- ============================================

-- 1. Tabla bitacora
ALTER TABLE bitacora
DROP CONSTRAINT IF EXISTS bitacora_usuario_id_fkey,
ADD CONSTRAINT bitacora_usuario_id_fkey
  FOREIGN KEY (usuario_id)
  REFERENCES usuarios(id)
  ON DELETE CASCADE;  -- Elimina bitácoras del usuario

-- 2. Tabla visitas (created_by)
ALTER TABLE visitas
DROP CONSTRAINT IF EXISTS visitas_created_by_fkey,
ADD CONSTRAINT visitas_created_by_fkey
  FOREIGN KEY (created_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;  -- Pone NULL en created_by

-- 3. Tabla visitas (updated_by)
ALTER TABLE visitas
DROP CONSTRAINT IF EXISTS visitas_updated_by_fkey,
ADD CONSTRAINT visitas_updated_by_fkey
  FOREIGN KEY (updated_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;  -- Pone NULL en updated_by

-- 4. Tabla entregas_servicios (created_by)
ALTER TABLE entregas_servicios
DROP CONSTRAINT IF EXISTS entregas_servicios_created_by_fkey,
ADD CONSTRAINT entregas_servicios_created_by_fkey
  FOREIGN KEY (created_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;

-- 5. Tabla entregas_servicios (updated_by)
ALTER TABLE entregas_servicios
DROP CONSTRAINT IF EXISTS entregas_servicios_updated_by_fkey,
ADD CONSTRAINT entregas_servicios_updated_by_fkey
  FOREIGN KEY (updated_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;

-- 6. Tabla residentes (created_by)
ALTER TABLE residentes
DROP CONSTRAINT IF EXISTS residentes_created_by_fkey,
ADD CONSTRAINT residentes_created_by_fkey
  FOREIGN KEY (created_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;

-- 7. Tabla residentes (updated_by)
ALTER TABLE residentes
DROP CONSTRAINT IF EXISTS residentes_updated_by_fkey,
ADD CONSTRAINT residentes_updated_by_fkey
  FOREIGN KEY (updated_by)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;

-- 8. Tabla auditoria - MANTENER registros (SET NULL)
ALTER TABLE auditoria
DROP CONSTRAINT IF EXISTS auditoria_usuario_id_fkey,
ADD CONSTRAINT auditoria_usuario_id_fkey
  FOREIGN KEY (usuario_id)
  REFERENCES usuarios(id)
  ON DELETE SET NULL;  -- Mantiene auditoría pero pone NULL en usuario_id

-- ============================================
-- VERIFICAR CONSTRAINTS CONFIGURADOS
-- ============================================

SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND ccu.table_name = 'usuarios'
ORDER BY tc.table_name;
```

## 📋 Opciones de DELETE

### CASCADE
```sql
ON DELETE CASCADE
```
- ✅ Elimina automáticamente los registros relacionados
- ⚠️ Útil para: bitácora, sesiones
- ❌ Peligroso para: datos importantes

### SET NULL
```sql
ON DELETE SET NULL
```
- ✅ Mantiene los registros pero pone NULL en la referencia
- ✅ Útil para: visitas, entregas, auditoría
- ✅ Recomendado para mantener historial

### RESTRICT (por defecto)
```sql
ON DELETE RESTRICT
```
- ❌ No permite eliminar si hay registros relacionados
- ✅ Es lo que estaba configurado (por eso fallaba)

## 🧪 PRUEBA DESPUÉS DE CONFIGURAR

1. Ejecuta las queries SQL arriba en Supabase
2. Refresca el navegador (Ctrl+Shift+R)
3. Crea un usuario de prueba
4. Elimínalo

Deberías ver:
```
🔴 Ejecutando DELETE (eliminación permanente)...
🔴 Usuario ELIMINADO PERMANENTEMENTE de la BD
```

Y en Supabase:
- ✅ El usuario ya NO existe en la tabla
- ✅ Los registros relacionados se manejaron según la configuración:
  - CASCADE: se eliminaron también
  - SET NULL: quedaron con NULL en usuario_id

## 🔄 SI QUIERES VOLVER A SOFT DELETE

Si después decides que prefieres soft delete, avísame y revierto los cambios.

## 🎯 Ventajas y Desventajas

### HARD DELETE
✅ Limpieza real de la BD
✅ Cumple GDPR (derecho al olvido)
✅ Reduce tamaño de la BD
❌ Pérdida de historial
❌ No reversible
❌ Requiere configurar constraints

### SOFT DELETE
✅ Mantiene historial completo
✅ Reversible (puedes "restaurar")
✅ Mejor para auditoría
✅ No rompe relaciones
❌ La tabla crece indefinidamente
❌ Requiere filtrar por is_active

---

**Fecha**: 29 Octubre 2025  
**Cambio**: SOFT DELETE → HARD DELETE  
**Próximo paso**: Configurar ON DELETE CASCADE/SET NULL en Supabase

