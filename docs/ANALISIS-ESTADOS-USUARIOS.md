# Análisis de Estados de Usuarios

## Estados Definidos

Actualmente el sistema define **4 estados** para usuarios:

| Estado | Definido en DB | Usado en UI | Propósito |
|--------|---------------|-------------|-----------|
| **activo** | ✅ | ✅ | Usuario activo y funcional |
| **inactivo** | ✅ | ✅ | Usuario desactivado temporalmente |
| **bloqueado** | ✅ | ❌ | Usuario bloqueado (puede indicar bloqueo por seguridad) |
| **pendiente** | ✅ | ❌ | Usuario en proceso de aprobación/registro |

## Estado Actual de la Implementación

### En la Base de Datos
```sql
-- database/schema.sql
estado VARCHAR(20) DEFAULT 'activo' 
CHECK (estado IN ('activo', 'inactivo', 'bloqueado', 'pendiente'))
```

### En el Código TypeScript
```typescript
// app/types/database.ts
export type EstadoUsuario = 'activo' | 'inactivo' | 'bloqueado' | 'pendiente';

// app/services/supabase-users.service.ts
estado: 'activo' | 'inactivo' | 'bloqueado' | 'pendiente';
```

### En la Interfaz de Usuario
- **Switch visual**: Solo alterna entre 'activo' ↔ 'inactivo'
- **Estadísticas**: Se muestran 4 cards: Total, Activos, Inactivos, Bloqueados
- **Pendientes**: No se muestra en ninguna parte de la UI

## Diferencia entre 'inactivo' y 'bloqueado'

Basado en el análisis del código y arquitectura típica de aplicaciones:

### **INACTIVO**
- **Propósito**: Desactivación administrativa manual
- **Uso**: El administrador desactiva temporalmente un usuario
- **Razón**: Usuario de vacaciones, baja temporal, sin usar el sistema
- **Características**:
  - No puede acceder al sistema
  - Puede ser reactivado fácilmente por admin
  - Se mantiene en el sistema con todos sus datos

### **BLOQUEADO**
- **Propósito**: Seguridad y prevención de accesos no autorizados
- **Uso**: Automático por el sistema en caso de:
  - Intentos fallidos de login (campo `intentos_fallidos` existe)
  - Actividad sospechosa detectada
  - Violación de políticas de seguridad
- **Razón**: Seguridad, protege el sistema
- **Características**:
  - Requiere intervención manual para desbloquear
  - Generalmente tiene una fecha de expiración
  - Puede requerir verificación adicional

## Recomendaciones

### Opción 1: **Solo 'activo' e 'inactivo'** (Simplificar)
Si no se necesita funcionalidad avanzada de seguridad:
- ❌ Eliminar 'bloqueado' y 'pendiente' del CHECK
- ✅ Usar solo 2 estados: 'activo' | 'inactivo'
- ✅ Simplificar el código y la UI

### Opción 2: **Conservar 'bloqueado' con uso adecuado** (Recomendado)
Para un sistema de control de acceso:
- ✅ Implementar bloqueo automático tras 3-5 intentos fallidos
- ✅ Agregar funcionalidad de "Desbloquear" en la UI
- ✅ Conservar auditoría de intentos fallidos
- ✅ Agregar campo temporal de desbloqueo automático

### Opción 3: **Sistema completo de estados**
Para funcionalidad empresarial completa:
- ✅ **Pendiente**: Usuarios nuevos esperando aprobación
- ✅ **Activo**: Usuario aprobado y funcional
- ✅ **Inactivo**: Desactivado por admin
- ✅ **Bloqueado**: Bloqueado por seguridad
- ⚠️ Requiere implementación de aprobación/autenticación

## Implementación Actual vs Ideal

### Estado Actual
```typescript
// Switch solo alterna dos estados
checked={usuario.estado === 'activo'}
onChange={() => {
  const nuevoEstado = usuario.estado === 'activo' ? 'inactivo' : 'activo';
  // ...
}}
```

### Ideal (Si se conserva 'bloqueado')
```typescript
// Menú desplegable o botones para manejar 3 estados
const estados = ['activo', 'inactivo', 'bloqueado'];
// O implementar lógica de bloqueo automático
```

## Conclusión

Para un sistema de control de acceso, se recomienda:

1. **Conservar 'bloqueado'** si se implementará:
   - Bloqueo automático por intentos fallidos
   - Funcionalidad de desbloquear usuario
   - Auditoría de seguridad

2. **Eliminar 'bloqueado'** si:
   - No se necesita funcionalidad de bloqueo por seguridad
   - Se quiere simplificar a solo activo/inactivo

3. **Eliminar 'pendiente'** si:
   - No hay flujo de aprobación de usuarios
   - No se necesita estado intermedio

