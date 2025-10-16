# Sincronización Bidireccional con Supabase

## Descripción General

Se ha implementado un sistema completo de sincronización bidireccional entre la tabla de usuarios en Supabase y la interfaz de administración de la aplicación. Esta implementación incluye:

- **Conexión en tiempo real** con Supabase
- **Operaciones CRUD completas** (Crear, Leer, Actualizar, Eliminar)
- **Manejo robusto de errores** y estados de carga
- **Validación de datos** antes de crear/actualizar usuarios
- **Interfaz de usuario optimizada** con componentes reutilizables

## Componentes Implementados

### 1. Servicio de Usuarios (`app/services/supabase-users.service.ts`)

Servicio principal que maneja todas las operaciones con Supabase:

```typescript
// Obtener usuarios con filtros y paginación
const response = await supabaseUsersService.getUsers({
  search: 'juan',
  rol_id: 2,
  estado: 'activo',
  page: 1,
  limit: 10
});

// Crear nuevo usuario
const newUser = await supabaseUsersService.createUser({
  nombre: 'Juan',
  apellido: 'Pérez',
  email: 'juan@ejemplo.com',
  username: 'juanperez',
  password: 'password123',
  rol_id: 2,
  perfil_id: 2
}, currentUserId);

// Actualizar usuario
const updatedUser = await supabaseUsersService.updateUser(userId, {
  nombre: 'Juan Carlos',
  estado: 'activo'
}, currentUserId);

// Eliminar usuario (soft delete)
await supabaseUsersService.deleteUser(userId, currentUserId);

// Cambiar estado
await supabaseUsersService.changeUserStatus(userId, 'bloqueado', currentUserId);
```

### 2. Componente de Tabla (`app/components/usuarios/UsuariosTable.tsx`)

Tabla optimizada con sincronización en tiempo real:

- **Filtros avanzados**: búsqueda, rol, estado
- **Paginación**: navegación por páginas
- **Tiempo real**: actualizaciones automáticas
- **Estadísticas**: contadores en tiempo real
- **Acciones**: editar, eliminar, cambiar estado

### 3. Formulario de Usuario (`app/components/usuarios/UsuarioForm.tsx`)

Formulario completo para crear/editar usuarios:

- **Validación en tiempo real**: errores inmediatos
- **Campos dinámicos**: roles y perfiles desde BD
- **Modo dual**: crear/editar
- **Estados de carga**: feedback visual
- **Manejo de errores**: mensajes claros

### 4. Hooks Personalizados

#### `useRealtimeSync` (`app/lib/hooks/useRealtimeSync.ts`)

Hook para manejar sincronización en tiempo real:

```typescript
const realtimeSync = useRealtimeSync({
  enabled: true,
  onDataChange: (payload) => {
    console.log('Cambio detectado:', payload);
    // Recargar datos
  },
  onConnectionChange: (connected) => {
    console.log('Estado de conexión:', connected);
  },
  onError: (error) => {
    console.error('Error de sincronización:', error);
  }
});
```

#### `useErrorHandler` (`app/lib/hooks/useErrorHandler.ts`)

Hook para manejo centralizado de errores:

```typescript
const { handleApiError, handleNetworkError, handleValidationError } = useErrorHandler();

// Manejar error de API
handleApiError(error, 'cargar usuarios');

// Manejar error de red
handleNetworkError();

// Manejar error de validación
handleValidationError('email', 'El email es obligatorio');
```

### 5. Componente de Estado de Sincronización (`app/components/common/SyncStatus.tsx`)

Indicador visual del estado de sincronización:

- **Estado de conexión**: conectado/desconectado/error
- **Última sincronización**: timestamp
- **Reconexión manual**: botón para reconectar
- **Detalles expandibles**: información adicional

## Características Principales

### 🔄 Sincronización en Tiempo Real

- **Suscripciones automáticas** a cambios en la tabla de usuarios
- **Reconexión automática** en caso de pérdida de conexión
- **Notificaciones** de cambios (nuevo, actualizado, eliminado)
- **Estado visual** de la conexión

### 🛡️ Manejo Robusto de Errores

- **Categorización de errores**: API, red, validación, autenticación
- **Mensajes descriptivos** para el usuario
- **Logging detallado** para debugging
- **Recuperación automática** cuando es posible

### 📊 Interfaz Optimizada

- **Carga lazy**: datos solo cuando se necesitan
- **Debounce en búsqueda**: evitar consultas excesivas
- **Paginación eficiente**: cargar solo lo necesario
- **Estados de carga**: feedback visual constante
- **Responsive design**: funciona en todos los dispositivos

### 🔐 Seguridad

- **Validación de datos** en cliente y servidor
- **Autenticación requerida** para todas las operaciones
- **Auditoría automática** de cambios
- **Soft delete** para preservar historial

## Uso en la Aplicación

### Página Principal de Usuarios

```typescript
// app/(auth)/usuarios/page.tsx
function UsuariosPage() {
  const handleCreateUser = () => {
    setFormMode('create');
    setShowForm(true);
  };

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setFormMode('edit');
    setShowForm(true);
  };

  return (
    <Box>
      <UsuariosTable
        onEditUser={handleEditUser}
        onCreateUser={handleCreateUser}
        onDeleteUser={handleDeleteUser}
        onStatusChange={handleStatusChange}
      />
      
      <UsuarioForm
        open={showForm}
        onClose={handleFormClose}
        onSave={handleFormSave}
        user={selectedUser}
        mode={formMode}
      />
    </Box>
  );
}
```

### Configuración de Tiempo Real

```typescript
// En cualquier componente
const realtimeSync = useRealtimeSync({
  enabled: true,
  onDataChange: (payload) => {
    // Manejar cambios en tiempo real
    if (payload.eventType === 'INSERT') {
      showToast('Nuevo usuario agregado', 'info');
    }
  }
});
```

## Configuración de Supabase

### Variables de Entorno Requeridas

```env
NEXT_PUBLIC_SUPABASE_URL=tu_url_de_supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima
SUPABASE_SERVICE_ROLE_KEY=tu_clave_de_servicio
```

### Permisos RLS (Row Level Security)

Asegúrate de que las políticas RLS estén configuradas correctamente:

```sql
-- Política para lectura de usuarios
CREATE POLICY "Usuarios pueden leer usuarios" ON usuarios
  FOR SELECT USING (auth.role() = 'authenticated');

-- Política para inserción de usuarios
CREATE POLICY "Admins pueden crear usuarios" ON usuarios
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Política para actualización de usuarios
CREATE POLICY "Admins pueden actualizar usuarios" ON usuarios
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Política para eliminación de usuarios
CREATE POLICY "Admins pueden eliminar usuarios" ON usuarios
  FOR DELETE USING (auth.role() = 'authenticated');
```

## Monitoreo y Debugging

### Logs de Sincronización

```typescript
// Habilitar logs detallados
const realtimeSync = useRealtimeSync({
  enabled: true,
  onDataChange: (payload) => {
    console.log('Cambio en tiempo real:', {
      eventType: payload.eventType,
      table: payload.table,
      record: payload.new || payload.old,
      timestamp: new Date()
    });
  }
});
```

### Estado de Conexión

```typescript
// Verificar estado de sincronización
console.log('Estado de sincronización:', {
  connected: realtimeSync.connected,
  error: realtimeSync.error,
  lastSync: realtimeSync.lastSync
});
```

## Mejores Prácticas

### 1. Manejo de Estados

- Usa `useCallback` para funciones que se pasan como props
- Implementa `memo` para componentes que no necesitan re-renderizar
- Usa `useMemo` para cálculos costosos

### 2. Optimización de Rendimiento

- Implementa debounce en búsquedas
- Usa paginación para grandes conjuntos de datos
- Evita re-renders innecesarios con React.memo

### 3. Manejo de Errores

- Siempre proporciona mensajes descriptivos
- Implementa fallbacks para estados de error
- Registra errores para debugging

### 4. Seguridad

- Valida datos en cliente y servidor
- Usa autenticación para todas las operaciones
- Implementa auditoría de cambios

## Troubleshooting

### Problemas Comunes

1. **Conexión de tiempo real no funciona**
   - Verificar variables de entorno
   - Comprobar políticas RLS
   - Revisar logs de Supabase

2. **Errores de validación**
   - Verificar tipos de datos
   - Comprobar campos requeridos
   - Revisar restricciones de BD

3. **Problemas de rendimiento**
   - Implementar paginación
   - Optimizar queries
   - Usar debounce en búsquedas

### Logs Útiles

```typescript
// Habilitar logs detallados en desarrollo
if (process.env.NODE_ENV === 'development') {
  console.log('Estado de sincronización:', realtimeSync);
  console.log('Errores:', errorHandler.errors);
}
```

## Conclusión

La implementación de sincronización bidireccional proporciona:

- ✅ **Sincronización en tiempo real** con Supabase
- ✅ **Operaciones CRUD completas** y seguras
- ✅ **Manejo robusto de errores** y estados
- ✅ **Interfaz optimizada** y responsive
- ✅ **Arquitectura escalable** y mantenible

Esta solución permite una gestión eficiente de usuarios con actualizaciones automáticas y una experiencia de usuario fluida.


