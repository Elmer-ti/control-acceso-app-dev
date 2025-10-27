# Recomendación: Estados de Usuarios

## Pregunta
¿Realmente se necesita conservar el estado 'bloqueado' o se puede eliminar?

## Análisis Rápido

### Estados Actuales
- ✅ **activo**: En uso en la UI
- ✅ **inactivo**: En uso en la UI  
- ⚠️ **bloqueado**: Existe en DB pero NO se usa en la UI
- ⚠️ **pendiente**: Existe en DB pero NO se usa en la UI

### Estado 'bloqueado'

**¿Para qué sirve?**
Típicamente para:
- Bloqueo automático por seguridad después de intentos fallidos de login
- Bloqueo manual por actividad sospechosa
- Bloqueo temporal por violación de políticas

**¿Se está usando?**
❌ NO - No hay implementación de bloqueo automático por intentos fallidos
❌ NO - No hay botón en UI para bloquear/desbloquear usuarios
❌ NO - No hay lógica que cambie usuarios a 'bloqueado'
✅ SÍ - El campo `intentos_fallidos` existe en la tabla

**Conclusión**: El estado 'bloqueado' NO está siendo utilizado.

### Estado 'pendiente'

**¿Para qué sirve?**
Típicamente para:
- Usuarios en proceso de registro esperando aprobación
- Usuarios recién registrados pero no aprobados

**¿Se está usando?**
❌ NO - No hay sistema de aprobación de usuarios
❌ NO - Todos los usuarios se crean con 'activo' por defecto

**Conclusión**: El estado 'pendiente' NO está siendo utilizado.

## Recomendación FINAL

### Opción A: Eliminar estados no usados (SIMPLE y RECOMENDADO)
```sql
-- Modificar la tabla para tener solo 2 estados
ALTER TABLE usuarios 
  ALTER COLUMN estado TYPE VARCHAR(20) 
  DEFAULT 'activo' 
  CHECK (estado IN ('activo', 'inactivo'));
```

**Ventajas**:
- ✅ Código más simple
- ✅ Menos confusión
- ✅ Datos más limpios
- ✅ Mantenimiento más fácil

### Opción B: Implementar uso de 'bloqueado' (SI SE NECESITA SEGURIDAD)
Si en el futuro se necesita bloqueo automático por intentos fallidos:

1. **Implementar bloqueo automático** tras 3-5 intentos fallidos
2. **Agregar botón "Desbloquear"** en la UI de usuarios  
3. **Agregar campo de auditoría** (quién bloqueó, cuándo, por qué)
4. **Conservar el estado 'bloqueado'**

**Implementación sugerida**:
```typescript
// En el login
if (intentosFallidos >= 5) {
  await changeUserStatus(userId, 'bloqueado');
  // Registrar en auditoría
}
```

## Decisión

**Para una aplicación de control de acceso típica:**

👉 **RECOMENDAMOS: Eliminar 'bloqueado' y 'pendiente'**

**Razones**:
1. No están siendo usados actualmente
2. Añaden complejidad innecesaria
3. Los roles y perfiles ya controlan el acceso
4. Si se necesita bloqueo, puede ser parte de inactivo con comentario

**Alternativa si se quiere conservar por seguridad futura**:
- ✅ Conservar el estado 'bloqueado' en DB
- ❌ NO mostrarlo en UI por ahora
- ✅ Preparar la infraestructura para futuro uso
- ⚠️ Pero eliminar 'pendiente' definitivamente

## Plan de Acción Sugerido

### Pasos para Simplificar:
1. ✅ Conservar solo 'activo' e 'inactivo'
2. ❌ Eliminar referencias a 'bloqueado' y 'pendiente'
3. ✅ Actualizar el tipo TypeScript
4. ✅ Simplificar el Switch (solo 2 estados)
5. ✅ Limpiar estadísticas (no contar bloqueados/pendientes)

### Si se decide conservar 'bloqueado':
1. ⚠️ Conservar el CHECK constraint en DB
2. ✅ Agregar botón "Bloquear" en UI
3. ✅ Implementar lógica de bloqueo automático
4. ✅ Agregar funcionalidad de desbloqueo
5. ✅ Registrar auditoría de bloqueos

