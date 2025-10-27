# Eliminación del Estado "programada" en Visitas

## 🎯 Objetivo

Eliminar el estado "programada" de las visitas ya que no es un estado válido según las reglas de negocio. Las visitas solo pueden tener los estados: `activa`, `completada`, o `cancelada`.

## 📋 Estados Válidos de Visitas

- **activa**: Visita en curso, el visitante está en el edificio
- **completada**: Visita finalizada con hora de salida registrada
- **cancelada**: Visita cancelada antes o durante su ejecución

## 🔍 Problema Detectado

El sistema estaba creando visitas con estado "programada", lo que causaba inconsistencias:
- Total de visitas (67) no coincidía con la suma de estados (57)
- 10 visitas con estado "programada" (estado desconocido)
- Esto generaba confusión en los reportes y estadísticas

## ✅ Solución Implementada

### 1. Corrección en el Servicio de Sincronización
**Archivo**: `app/services/sync-automatico.service.ts`

**Cambio**:
```typescript
// ❌ ANTES
estado: registro.i_o === 'ENTRADA' ? 'programada' : 'completada',

// ✅ DESPUÉS
estado: registro.i_o === 'ENTRADA' ? 'activa' : 'completada',
```

### 2. Corrección en el Formulario de Visitas
**Archivo**: `app/(auth)/visitas/page.tsx`

**Cambio**:
```typescript
// ❌ ANTES
estado: visita.estado || 'programada',

// ✅ DESPUÉS
estado: visita.estada || 'activa',
```

### 3. Verificación de Coherencia
Se agregó validación para detectar inconsistencias en las tarjetas de estadísticas:

```typescript
const stats = useMemo(() => {
  const total = allVisitas.length;
  const activas = allVisitas.filter(v => v.estado === 'activa').length;
  const completadas = allVisitas.filter(v => v.estado === 'completada').length;
  const canceladas = allVisitas.filter(v => v.estado === 'cancelada').length;
  
  // Verificar coherencia
  const sumaEstados = activas + completadas + canceladas;
  const esCoherente = total === sumaEstados;
  
  // Detectar estados desconocidos
  const estadosUnicos = [...new Set(allVisitas.map(v => v.estado))];
  const estadosConocidos = ['activa', 'completada', 'cancelada'];
  const estadosDesconocidos = estadosUnicos.filter(e => !estadosConocidos.includes(e));
  
  return {
    total, activas, completadas, canceladas,
    esCoherente, sumaEstados,
    otrasEstados: total - sumaEstados,
    estadosDesconocidos,
  };
}, [allVisitas]);
```

### 4. Alerta Visual de Inconsistencia
Se agregó una alerta que se muestra automáticamente cuando hay datos incoherentes:
- Muestra el total vs suma de estados
- Indica visitas con otros estados
- Lista estados desconocidos detectados

### 5. Porcentajes en las Tarjetas
Cada tarjeta ahora muestra:
- El valor absoluto
- El porcentaje del total
- La tarjeta "Total" muestra desglose completo

## 🔄 Migración de Datos

**Script de migración**: `scripts/migration/migrar-estado-programada-a-activa.js`

Este script:
1. Cuenta las visitas con estado "programada"
2. Actualiza todas a estado "activa"
3. Verifica que no queden visitas con estado "programada"
4. Muestra estadísticas finales

### Ejecutar Migración

```bash
node scripts/migration/migrar-estado-programada-a-activa.js
```

## 📊 Impacto

### Antes de la corrección:
- ❌ Estado "programada" generaba inconsistencias
- ❌ Total de visitas no coincidía con suma de estados
- ❌ Alertas confusas para el usuario

### Después de la corrección:
- ✅ Solo tres estados válidos: activa, completada, cancelada
- ✅ Datos coherentes (total = suma de estados)
- ✅ Alertas claras si hay inconsistencias
- ✅ Nuevas visitas se crean con estado "activa" si no se especifica otro

## 🎨 Mejoras en la UI

1. **Tarjeta Total**: Muestra desglose completo de todos los estados
2. **Otras Tarjetas**: Muestran porcentaje del total
3. **Alerta de Coherencia**: Se muestra automáticamente si hay problemas

## ⚠️ Acciones Recomendadas

1. Ejecutar la migración para actualizar visitas existentes con estado "programada"
2. Revisar scripts antiguos que puedan usar "programada" (ya corregidos en el código principal)
3. Monitorear la alerta de coherencia para detectar futuros problemas

## 📝 Notas Técnicas

- El estado por defecto al crear una nueva visita es ahora "activa"
- Las visitas sincronizadas desde entradasalida con tipo ENTRADA se crean como "activa"
- Las visitas sincronizadas con tipo SALIDA se crean como "completada"
- El formulario de creación/edición solo permite seleccionar: activa, completada, cancelada


