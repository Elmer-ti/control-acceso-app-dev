# Deshabilitar Sincronización de Entregas-Servicios

## Resumen
Este documento describe los pasos para eliminar completamente el vínculo entre `entregas_servicios` y `entradasalida`, ya que las entregas de servicios son ingresos manuales.

## Archivos que necesitan modificación

### 1. Script SQL Principal
- **Archivo**: `eliminar-vinculos-entregas-entradasalida.sql`
- **Acción**: Ejecutar este script en la base de datos para eliminar triggers, funciones y vistas

### 2. Endpoint de API de Sincronización
- **Archivo**: `app/api/entregas-servicios/sync/route.ts`
- **Acción**: Eliminar o deshabilitar este endpoint

### 3. Verificaciones Adicionales
- Revisar si hay referencias en el frontend
- Verificar que no haya otros scripts de sincronización

## Pasos a seguir

### Paso 1: Ejecutar Script SQL
```sql
-- Ejecutar el archivo: eliminar-vinculos-entregas-entradasalida.sql
```

### Paso 2: Eliminar Endpoint de Sincronización
El archivo `app/api/entregas-servicios/sync/route.ts` debe ser eliminado o deshabilitado.

### Paso 3: Verificar Frontend
Revisar si hay botones o funcionalidades en el frontend que llamen al endpoint de sincronización.

## Consecuencias
- ✅ Las entregas de servicios serán completamente manuales
- ✅ No habrá sincronización automática desde `entradasalida`
- ✅ Los registros existentes sincronizados se mantendrán (a menos que se eliminen explícitamente)
- ✅ El sistema funcionará normalmente para ingresos manuales

## Verificación Final
Después de ejecutar los cambios, verificar que:
1. No hay triggers activos en `entradasalida` para `entregas_servicios`
2. No hay funciones de sincronización activas
3. El endpoint `/api/entregas-servicios/sync` no responde o está eliminado
4. Las entregas manuales funcionan correctamente
