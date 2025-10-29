# Solución: Corrección de Fechas en Visitas desde EntradasaIida

## Problema Identificado

Las fechas de los últimos registros en la tabla `visitas` no coincidían con las fechas originales en la tabla `entradasalida`. Esto se debía a una conversión incorrecta de zona horaria UTC en la función `parseEntradasalidaDate`.

### Ejemplo del Problema

```
Fecha en entradasalida: 2024-10-28T21:00:00-03:00 (28 de octubre)
Después de conversión UTC: 2024-10-29T00:00:00Z (29 de octubre) ❌
```

## Causa Raíz

La función `parseEntradasalidaDate` en `app/utils/date.utils.ts` estaba usando `toISOString()`, lo cual convierte cualquier fecha a UTC. Esto causaba que:

- Fechas en hora local se convirtieran a UTC
- Las fechas podían cambiar de día debido a la diferencia horaria
- Los registros sincronizados mostraban fechas incorrectas en la interfaz

## Solución Implementada

### 1. Corrección de la Función `parseEntradasalidaDate`

**Archivo:** `app/utils/date.utils.ts`

**Cambio Principal:**
- ✅ Extracción directa de fecha y hora del string ISO sin conversión UTC
- ✅ Manejo correcto de strings con información de zona horaria
- ✅ Uso de funciones de fecha local en lugar de `toISOString()`

**Lógica Corregida:**
```typescript
// Si el string está en formato ISO (YYYY-MM-DDTHH:MM:SS)
if (fechaString.includes('T')) {
  const [fechaParte, horaParte] = fechaString.split('T');
  const fecha = fechaParte; // YYYY-MM-DD (directo, sin conversión)
  const horaLimpia = horaParte.split(/[+-]/)[0].split('.')[0]; // HH:MM:SS
  
  return { fecha, hora: horaLimpia };
}
```

### 2. Verificación de Scripts SQL

Los scripts SQL de sincronización ya estaban correctos:
- `scripts/database/sincronizacion-automatica-sql.sql`
- `scripts/aplicar-triggers-sincronizacion.js`
- Todos usan `fecha::DATE` y `fecha::TIME` (conversión directa sin UTC)

### 3. Script de Corrección para Registros Existentes

**Archivo:** `scripts/corregir-fechas-visitas.js`

Este script:
1. Obtiene todas las visitas sincronizadas desde entradasalida
2. Re-parsea las fechas originales usando la lógica corregida
3. Actualiza solo las visitas con fechas incorrectas
4. Muestra un resumen detallado de las correcciones

## Instrucciones de Uso

### Paso 1: Verificar que los cambios estén aplicados

Los cambios ya están aplicados en:
- ✅ `app/utils/date.utils.ts` - Función corregida
- ✅ API de sincronización - Usa la función corregida
- ✅ Triggers de base de datos - Ya estaban correctos

### Paso 2: Corregir Registros Existentes

Ejecuta el script de corrección para actualizar las fechas de los registros ya sincronizados:

```bash
cd scripts
node corregir-fechas-visitas.js
```

El script mostrará:
- Cantidad de visitas sincronizadas encontradas
- Cantidad de visitas corregidas
- Cantidad de visitas que ya estaban correctas
- Detalle de cada corrección realizada

### Paso 3: Verificar los Resultados

1. **En la interfaz de Visitas:**
   - Verifica que las fechas de los últimos 3 registros coincidan con las de entradasalida
   - Compara `fecha_visita` con la fecha en `entradasalida`

2. **En la base de datos:**
   ```sql
   SELECT 
     v.id,
     v.documento_visitante,
     v.fecha_visita,
     v.hora_entrada,
     e.fecha as fecha_original_entradasalida
   FROM visitas v
   INNER JOIN entradasalida e ON v.documento_visitante = e.rut
   WHERE v.observaciones ILIKE '%entradasalida%'
   ORDER BY v.id DESC
   LIMIT 10;
   ```

### Paso 4: Re-sincronización Automática

Para nuevos registros, la sincronización automática ahora usará la lógica corregida:

1. **Sincronización Manual (si necesario):**
   ```bash
   # Desde el navegador o API
   POST /api/visitas/sync
   ```

2. **Sincronización Completa (si necesario):**
   ```bash
   POST /api/visitas/sync-completo
   ```

## Resultados Esperados

### Antes de la Corrección
```
Fecha en BD (entradasalida): 2024-10-28T21:00:00-03:00
Fecha en visitas: 2024-10-29 (INCORRECTO ❌)
```

### Después de la Corrección
```
Fecha en BD (entradasalida): 2024-10-28T21:00:00-03:00
Fecha en visitas: 2024-10-28 (CORRECTO ✅)
```

## Prevención de Problemas Futuros

### 1. Manejo de Fechas en el Frontend
- Siempre usar las utilidades de `app/utils/date.utils.ts`
- No usar directamente `toISOString()` para fechas que se almacenarán
- Preferir `getLocalDateString()` y `getLocalTimeString()`

### 2. Manejo de Fechas en el Backend
- Los triggers SQL usan `::DATE` y `::TIME` (correcto)
- Las APIs usan `parseEntradasalidaDate()` (corregida)

### 3. Validación Continua
Agregar logs de depuración:
```typescript
console.log('🔍 parseEntradasalidaDate:', {
  entrada: fechaString,
  salida: { fecha, hora }
});
```

## Archivos Modificados

1. ✅ `app/utils/date.utils.ts` - Función `parseEntradasalidaDate` corregida
2. ✅ `scripts/corregir-fechas-visitas.js` - Script de corrección creado
3. ✅ `docs/SOLUCION-FECHAS-VISITAS.md` - Documentación creada

## Testing Recomendado

### Test Manual
1. Crear un nuevo registro en `entradasalida` con fecha específica
2. Verificar que se sincronice a `visitas` con la misma fecha
3. Comparar las fechas en ambas tablas

### Test SQL
```sql
-- Verificar que las fechas coincidan
SELECT 
  COUNT(*) as registros_incorrectos
FROM visitas v
INNER JOIN entradasalida e ON v.documento_visitante = e.rut
WHERE v.fecha_visita != e.fecha::DATE
  AND v.observaciones ILIKE '%entradasalida%';
```

Resultado esperado: `0` registros incorrectos

## Conclusión

La solución implementada:
- ✅ Corrige el problema de conversión UTC en fechas
- ✅ Mantiene consistencia entre `entradasalida` y `visitas`
- ✅ Proporciona herramientas para corregir registros existentes
- ✅ Previene el problema en sincronizaciones futuras
- ✅ Está documentada y es mantenible

## Soporte

Si encuentras algún problema:
1. Verifica que el script de corrección se haya ejecutado
2. Revisa los logs de la consola del navegador
3. Compara las fechas directamente en la base de datos
4. Si persiste el problema, verifica la zona horaria del servidor

