# 🔒 Scripts de Row Level Security (RLS)

## 📁 Archivos en este Directorio

### Scripts Principales

| # | Archivo | Descripción | Cuándo Ejecutar |
|---|---------|-------------|-----------------|
| 1️⃣ | `01-habilitar-rls-completo.sql` | Implementa RLS en 13 tablas | Primera implementación |
| 2️⃣ | `02-verificar-rls.sql` | Verifica que RLS funciona | Después del script 1 |
| 3️⃣ | `03-deshabilitar-rls-rollback.sql` | Rollback de emergencia | Solo si falla algo |

---

## 🚀 Cómo Usar Estos Scripts

### Paso 1: Implementar RLS

```sql
-- Ir a Supabase SQL Editor
-- Copiar y pegar: 01-habilitar-rls-completo.sql
-- Ejecutar
-- Tiempo: ~30 segundos
```

### Paso 2: Verificar

```sql
-- Copiar y pegar: 02-verificar-rls.sql
-- Ejecutar
-- Revisar resultados
-- Debe mostrar: "✅ IMPLEMENTACIÓN COMPLETA"
```

### Paso 3: Testing

```bash
# Probar login
# Verificar dashboard
# Seguir checklist en: docs/implementations/CHECKLIST-RLS-IMPLEMENTACION.md
```

### (Solo si falla) Rollback

```sql
-- Copiar y pegar: 03-deshabilitar-rls-rollback.sql
-- Ejecutar
-- RLS será deshabilitado
```

---

## 📖 Documentación Completa

Para guías detalladas, ver:

- **Quick Start:** `docs/implementations/RLS-README.md`
- **Guía Completa:** `docs/implementations/IMPLEMENTACION-RLS.md`
- **Checklist:** `docs/implementations/CHECKLIST-RLS-IMPLEMENTACION.md`
- **Resumen Ejecutivo:** `docs/implementations/RLS-RESUMEN-EJECUTIVO.md`

---

## ⚡ Quick Reference

### Verificar estado de RLS

```sql
-- ¿Está habilitado?
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- ¿Cuántas políticas?
SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public';
```

### Ver políticas de una tabla

```sql
SELECT * FROM pg_policies WHERE tablename = 'usuarios';
```

---

## 🎯 Antes de Ejecutar

- [ ] Backup creado en Supabase
- [ ] Horario de bajo tráfico confirmado
- [ ] Equipo notificado
- [ ] Scripts revisados
- [ ] Plan de rollback entendido

---

**¿Listo?** Ejecuta el script 1, luego el 2, y sigue el checklist.

**Tiempo total estimado:** 35 minutos

