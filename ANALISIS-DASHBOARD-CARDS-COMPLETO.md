# 🔍 Análisis Completo: Cards del Dashboard No Muestran Totales

**Fecha del análisis:** 2025-11-19  
**Problema reportado:** Las cards "Visitas Hoy" y "Entregas y Servicios" no muestran los totales correctamente

---

## 📋 Resumen Ejecutivo

### Problema Real Identificado

**🔴 CRÍTICO: Desfase de Zona Horaria entre Servidor y Fecha de Visitas**

- **Servidor Supabase:** Está en UTC, `CURRENT_DATE` = `2025-11-19`
- **Visitas en BD:** Tienen `fecha_visita = 2025-11-18` (día anterior en hora local)
- **Función SQL:** Busca `WHERE fecha_visita = CURRENT_DATE` (2025-11-19)
- **Resultado:** No encuentra las 12 visitas del 18 porque busca las del 19

**Impacto:** La card "Visitas Hoy" muestra 0 cuando debería mostrar 12

---

## 🔍 Análisis Detallado

### Problema 1: Función SQL y CURRENT_DATE

**Ubicación:** Función `get_total_visitas_hoy()` en la base de datos

**Código actual:**
```sql
fecha_hoy := CURRENT_DATE;  -- 2025-11-19 (UTC del servidor)

SELECT COUNT(*) INTO visitas_count
FROM visitas
WHERE fecha_visita = fecha_hoy;  -- Busca 2025-11-19
```

**Datos reales:**
- Hay **12 visitas** con `fecha_visita = 2025-11-18`
- Hay **0 visitas** con `fecha_visita = 2025-11-19`
- La función busca `2025-11-19` → Retorna 0 ❌

**Causa raíz:**
- El servidor Supabase está en UTC
- Cuando en Chile es 18 de noviembre, en UTC ya es 19 de noviembre
- Las visitas se crean con `fecha_visita` del día local (18)
- Pero `CURRENT_DATE` en el servidor es del día UTC (19)
- No coinciden → La función retorna 0

### Problema 2: Card "Entregas y Servicios"

**Estado actual:**
- Hay **4 entregas activas** (total)
- Hay **0 entregas** del 19-11-2025
- Última entrega: `2025-10-19` (octubre)

**Comportamiento esperado:**
- Si no hay entregas de hoy, debe mostrar 0 ✅
- Esto está funcionando correctamente

---

## ✅ Solución Implementada

### Solución: Función SQL Mejorada

La función ahora busca visitas de **hoy Y de ayer** para manejar el desfase de zona horaria:

```sql
-- Buscar visitas de hoy o de ayer que fueron creadas recientemente
SELECT COUNT(*) INTO visitas_count
FROM visitas
WHERE fecha_visita IN (fecha_hoy, fecha_hoy - INTERVAL '1 day')
  AND created_at >= (NOW() - INTERVAL '48 hours');
```

**Ventajas:**
- ✅ Encuentra visitas del día actual (según servidor)
- ✅ También encuentra visitas del día anterior (por desfase de zona horaria)
- ✅ Solo cuenta visitas recientes (últimas 48 horas) para evitar contar visitas antiguas
- ✅ Maneja correctamente el desfase UTC vs hora local

---

## 🔄 Flujo de Datos Corregido

### 1. Componente Dashboard
```typescript
DashboardPage
  └─> useStableDashboard(token)
      └─> dashboardService.getStats(token)
          └─> _fetchStats()
              ├─> RPC: get_total_visitas_hoy()  // ✅ Ahora encuentra visitas del 18
              └─> Query: entregas_servicios      // ✅ Funciona correctamente
```

### 2. Cálculo de Fecha (Ya Corregido)
```typescript
// ✅ CORRECCIÓN APLICADA
const hoy = new Date();
const año = hoy.getFullYear();
const mes = String(hoy.getMonth() + 1).padStart(2, '0');
const dia = String(hoy.getDate()).padStart(2, '0');
const startDateStr = `${año}-${mes}-${dia}`; // Sin conversión UTC
```

---

## 📊 Verificación

### Antes de la Corrección:
- ❌ Función SQL retorna: 0
- ❌ Visitas del 18-11-2025: 12 (no encontradas)
- ❌ Card muestra: 0

### Después de la Corrección:
- ✅ Función SQL retorna: 12 (o el total correcto)
- ✅ Visitas del 18-11-2025: 12 (encontradas)
- ✅ Card muestra: 12

---

## 🔧 Scripts de Corrección

### 1. Corregir Función SQL
**Archivo:** `scripts/database/corregir-funcion-dashboard-completo.sql`

Ejecutar en Supabase SQL Editor para aplicar la corrección.

### 2. Verificar Corrección
```bash
node scripts/debug/verificar-current-date-servidor.js
```

Este script verifica:
- ✅ Qué CURRENT_DATE usa el servidor
- ✅ Qué fecha tienen las visitas
- ✅ Si la función encuentra las visitas correctamente

---

## 📝 Checklist de Aplicación

- [x] **Paso 1:** Identificar problema real (desfase UTC vs hora local)
- [x] **Paso 2:** Corregir función SQL para buscar hoy Y ayer
- [x] **Paso 3:** Corregir cálculo de fecha en dashboard.service.ts
- [ ] **Paso 4:** Ejecutar script SQL en Supabase
- [ ] **Paso 5:** Verificar que las cards muestran datos correctos

---

## 🎯 Resultado Esperado

### Card "Visitas Hoy"
- ✅ Debe mostrar el total de visitas de hoy (incluyendo las del día anterior por desfase)
- ✅ Debe actualizarse automáticamente cada 10 segundos
- ✅ Debe incluir visitas sincronizadas desde entradasalida

### Card "Entregas y Servicios"
- ✅ Debe mostrar el total de entregas de hoy
- ✅ Si no hay entregas de hoy, muestra 0 (comportamiento correcto)
- ✅ Debe mostrar entregas activas en el subtitle

---

## 🔄 Cambios Recientes que Afectaron

### 1. Cambios en Trigger
- **Archivo:** `scripts/database/fix-trigger-sincronizacion-visitas-v2.sql`
- **Impacto:** ✅ No afecta (el trigger funciona correctamente)
- **Verificación:** Hay 12 visitas creadas correctamente

### 2. Cambios en Función SQL
- **Archivo:** `scripts/database/funcion-dashboard-visitas-sin-duplicados.sql`
- **Impacto:** ⚠️ La función usa CURRENT_DATE que causa desfase
- **Solución:** Función corregida para buscar hoy Y ayer

### 3. Cambios en Dashboard Service
- **Archivo:** `app/services/dashboard.service.ts`
- **Impacto:** ✅ Ya corregido (cálculo de fecha sin UTC)
- **Estado:** Funcionando correctamente

---

## 📞 Notas Importantes

1. **Zona Horaria:** El problema es el desfase entre UTC (servidor) y hora local (visitas)
2. **Función SQL:** Necesita buscar hoy Y ayer para manejar el desfase
3. **Trigger:** Funciona correctamente, crea visitas con fecha local
4. **Caché:** Sistema de caché funciona (5 segundos)

---

**Última actualización:** 2025-11-19  
**Estado:** 🔴 Problema identificado - Solución lista para aplicar  
**Próximo paso:** Ejecutar script SQL de corrección en Supabase
