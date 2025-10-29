# Solución: Problema de Eliminación de Usuarios

## Problema Identificado

Los usuarios se eliminaban solo del frontend pero no de la base de datos. El problema tenía dos causas principales:

## Causa Raíz

1. **Llamadas directas al servicio desde el cliente**: Los componentes de frontend estaban llamando directamente a `supabaseUsersService.deleteUser()` en lugar de usar los endpoints API.
2. **Permisos insuficientes**: El cliente `supabaseAdmin()` requiere credenciales de servidor que no están (ni deben estar) disponibles en el cliente.
3. **Arquitectura inconsistente**: Algunos componentes usaban endpoints API mientras que otros llamaban directamente a los servicios.
4. **Middleware no extraía token del header Authorization**: El middleware solo buscaba el token en cookies, pero el frontend lo enviaba en el header `Authorization: Bearer ${token}`. Sin el token, el middleware no añadía el header `x-user-id` que los endpoints necesitan.

## Solución Implementada

### 1. Corrección crítica en `app/middleware.ts`

El middleware ahora extrae el token tanto de cookies como del header Authorization:

**Antes:**
```typescript
const token = request.cookies.get('token')?.value;
```

**Después:**
```typescript
// Intentar obtener token de cookies o del header Authorization
let token = request.cookies.get('token')?.value;

// Si no hay token en cookies, buscar en header Authorization
if (!token) {
  const authHeader = request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
}
```

Esta es la corrección **más importante** ya que sin ella, el middleware no puede:
- Validar el token enviado desde el frontend
- Extraer el `userId` del token decodificado
- Añadir el header `x-user-id` que los endpoints API necesitan para las operaciones

### 2. Corrección en `app/(auth)/usuarios/page.tsx`

**Antes:**
```typescript
const response = await supabaseUsersService.deleteUser(userToDelete.id, user?.id);
```

**Después:**
```typescript
const response = await fetch(`/api/users/${userToDelete.id}`, {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
});

const data = await response.json();
```

### 3. Corrección del cambio de estado

También se corrigió el cambio de estado del usuario para usar el endpoint API:

**Antes:**
```typescript
const response = await supabaseUsersService.changeUserStatus(
  id, 
  status as 'activo' | 'inactivo',
  user?.id
);
```

**Después:**
```typescript
const response = await fetch(`/api/users/${id}/status`, {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ estado: status }),
});

const data = await response.json();
```

### 4. Corrección en `app/components/usuarios/UsuarioForm.tsx`

Se actualizaron las operaciones de creación y actualización de usuarios:

**Para crear usuarios:**
```typescript
const response = await fetch('/api/users', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(createData),
});
```

**Para actualizar usuarios:**
```typescript
const response = await fetch(`/api/users/${user!.id}`, {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(updateData),
});
```

## Endpoints API Utilizados

Los siguientes endpoints API ya existían y ahora se utilizan correctamente:

1. **DELETE /api/users/[id]** - Eliminar usuario (soft delete)
2. **PATCH /api/users/[id]/status** - Cambiar estado del usuario
3. **POST /api/users** - Crear nuevo usuario
4. **PUT /api/users/[id]** - Actualizar usuario existente

## Beneficios de la Solución

1. ✅ **Operaciones reales en BD**: Las eliminaciones ahora se ejecutan correctamente en la base de datos.
2. ✅ **Seguridad mejorada**: Las credenciales de servidor nunca se exponen al cliente.
3. ✅ **Arquitectura consistente**: Todos los componentes ahora usan los endpoints API de forma uniforme.
4. ✅ **Auditoría completa**: Los endpoints API registran correctamente en la tabla de auditoría.
5. ✅ **Middleware aplicado**: Las operaciones pasan por el middleware de autenticación.

## Tipo de Eliminación

La aplicación usa **soft delete**, lo que significa que:
- Los usuarios no se eliminan físicamente de la base de datos
- Se marca el campo `is_active = false`
- Se establece el estado como `inactivo`
- Se mantiene el registro para auditoría e integridad referencial

## Verificación

Para verificar que la solución funciona:

1. Iniciar sesión en la aplicación
2. Ir a la sección de Usuarios
3. Intentar eliminar un usuario
4. Verificar en la base de datos que:
   - El campo `is_active` del usuario sea `false`
   - El campo `estado` sea `inactivo`
   - Existe un registro en la tabla `auditoria` con la acción de eliminación

## Archivos Modificados

- `app/middleware.ts` - **CRÍTICO**: Ahora extrae token del header Authorization
- `app/(auth)/usuarios/page.tsx` - Página principal de usuarios
- `app/components/usuarios/UsuarioForm.tsx` - Formulario de creación/edición

## Archivos API Existentes (No modificados)

- `app/api/users/route.ts` - GET (listar) y POST (crear)
- `app/api/users/[id]/route.ts` - GET, PUT y DELETE
- `app/api/users/[id]/status/route.ts` - PATCH para cambiar estado

## Fecha de Implementación

Octubre 29, 2025

