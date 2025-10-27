# Homologación de Flujos de Autenticación

## Descripción General

Este documento describe los flujos de autenticación homologados en el sistema ControlAcceso V2, incluyendo crear cuenta, iniciar sesión y recuperar contraseña.

## Estructura de Endpoints

### 1. Login (Iniciar Sesión)
**Endpoint:** `POST /api/auth/login`

**Descripción:** Permite a los usuarios autenticarse en el sistema.

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Validaciones:**
- Username y password son requeridos
- Password mínimo 6 caracteres

**Response:**
```json
{
  "success": true,
  "message": "Login exitoso",
  "token": "jwt_token",
  "user": {
    "id": 1,
    "username": "usuario",
    "email": "usuario@example.com",
    "rol": { ... },
    "perfil": { ... }
  }
}
```

**Ubicación:** `app/api/auth/login/route.ts`

---

### 2. Register (Crear Cuenta)
**Endpoint:** `POST /api/auth/register`

**Descripción:** Permite registrar nuevos usuarios en el sistema.

**Request Body:**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "email": "juan@example.com",
  "username": "juan123",
  "password": "Password123",
  "telefono": "5551234",
  "direccion": "Calle 123"
}
```

**Validaciones:**
- Campos requeridos: nombre, apellido, email, username, password
- Email válido (formato correcto)
- Username: 3-50 caracteres, solo alfanuméricos y guiones bajos
- Password: mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número
- Email y username únicos en el sistema

**Response:**
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente",
  "data": {
    "id": 1,
    "username": "juan123",
    "email": "juan@example.com",
    "rol": { ... },
    "perfil": { ... }
  }
}
```

**Ubicación:** `app/api/auth/register/route.ts`

**Características:**
- Hashea la contraseña con bcrypt antes de guardarla
- Asigna roles y perfiles por defecto si no se proporcionan
- Registra evento de auditoría
- Estado inicial: 'activo'
- Usuario inicia sesión automáticamente después del registro

---

### 3. Forgot Password (Solicitar Recuperación)
**Endpoint:** `POST /api/auth/forgot-password`

**Descripción:** Genera un token de recuperación de contraseña.

**Request Body:**
```json
{
  "email": "usuario@example.com"
}
```
o
```json
{
  "username": "usuario"
}
```

**Validaciones:**
- Email o username debe ser proporcionado
- El usuario debe existir y estar activo

**Response:**
```json
{
  "success": true,
  "message": "Si existe una cuenta asociada, recibirás un email con instrucciones"
}
```

**Nota de Seguridad:** Por seguridad, siempre retorna éxito incluso si el usuario no existe para prevenir enumeración de usuarios.

**Ubicación:** `app/api/auth/forgot-password/route.ts`

**Características:**
- Genera token único de 32 bytes
- Token expira en 1 hora
- Guarda token en tabla `password_resets`
- Registra evento de auditoría
- **PENDIENTE:** Implementar envío de email (actualmente solo genera token)

---

### 4. Reset Password (Restablecer Contraseña)
**Endpoint:** `POST /api/auth/reset-password`

**Descripción:** Permite al usuario establecer una nueva contraseña usando el token de recuperación.

**Request Body:**
```json
{
  "token": "token_generado",
  "newPassword": "NewPassword123"
}
```

**Validaciones:**
- Token y nueva contraseña son requeridos
- Token debe ser válido y no expirado
- Token no debe haber sido usado
- Usuario debe estar activo
- Nueva contraseña: mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número

**Response:**
```json
{
  "success": true,
  "message": "Contraseña actualizada exitosamente"
}
```

**Ubicación:** `app/api/auth/reset-password/route.ts`

**Características:**
- Valida token y fecha de expiración
- Verifica que el usuario esté activo
- Hashea la nueva contraseña
- Marca el token como usado
- Registra evento de auditoría

---

### 5. Logout (Cerrar Sesión)
**Endpoint:** `POST /api/auth/logout`

**Descripción:** Cierra la sesión del usuario actual.

**Validaciones:**
- Requiere autenticación (cookie de token)

**Response:**
```json
{
  "success": true,
  "message": "Logout exitoso"
}
```

**Ubicación:** `app/api/auth/logout/route.ts`

**Características:**
- Registra evento de auditoría
- Elimina cookie de token
- Limpia estado del cliente

---

### 6. Verify (Verificar Token)
**Endpoint:** `GET /api/auth/verify`

**Descripción:** Verifica si un token JWT es válido y retorna datos actualizados del usuario.

**Validaciones:**
- Requiere autenticación (cookie o header Authorization)

**Response:**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "jwt_token"
  }
}
```

**Ubicación:** `app/api/auth/verify/route.ts`

---

## Homogeneización de Patrones

Todos los endpoints de autenticación siguen los siguientes patrones:

### 1. Estructura de Respuesta Consistente
```typescript
{
  success: boolean;
  message: string;
  data?: any;
  error?: any; // Solo en desarrollo
}
```

### 2. Validaciones Comunes
- **Email:** Formato válido usando regex
- **Password:** Mínimo 8 caracteres, mayúscula, minúscula y número
- **Username:** 3-50 caracteres, alfanuméricos y guiones bajos

### 3. Seguridad
- Contraseñas siempre hasheadas con bcrypt (salt rounds: 10)
- Tokens JWT con expiración configurable
- Auditoría de eventos (login, logout, registro, etc.)
- Registro de IP y user agent
- Protección contra enumeración de usuarios

### 4. Manejo de Erros
- Códigos HTTP apropiados (400, 401, 500)
- Mensajes descriptivos en español
- Detalles técnicos solo en desarrollo
- Logging de errores para debugging

### 5. Auditoría
Todos los flujos registran eventos en la tabla `auditoria`:
- ID del usuario
- Acción realizada
- Tabla afectada
- IP address y user agent

---

## Middleware

Las nuevas rutas están configuradas como públicas en el middleware:

```typescript
const publicPaths = [
  '/login', 
  '/api/auth/login', 
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password'
];
```

**Ubicación:** `app/middleware.ts`

---

## Contexto de Autenticación

El `AuthContext` incluye métodos para todos los flujos:

```typescript
interface AuthContextType {
  login: (username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; message?: string }>;
  forgotPassword: (identifier: string) => Promise<{ success: boolean; message?: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
}
```

**Ubicación:** `app/context/AuthContext.tsx`

---

## Uso desde el Frontend

### Ejemplo de Login
```typescript
const { login } = useAuth();

const result = await login(username, password);
if (result.success) {
  // Redirigir a dashboard
} else {
  // Mostrar error: result.message
}
```

### Ejemplo de Registro
```typescript
const { register } = useAuth();

const result = await register({
  nombre: 'Juan',
  apellido: 'Pérez',
  email: 'juan@example.com',
  username: 'juan123',
  password: 'Password123'
});
```

### Ejemplo de Recuperación de Contraseña
```typescript
const { forgotPassword } = useAuth();

// Por email
await forgotPassword('usuario@example.com');

// Por username
await forgotPassword('usuario123');
```

---

## Funciones de Validación Centralizadas

Estas funciones están en `app/lib/auth.ts`:

1. **validateEmail(email: string)**: Valida formato de email
2. **validatePassword(password: string)**: Valida fortaleza de contraseña
3. **validateUsername(username: string)**: Valida formato de username
4. **hashPassword(password: string)**: Hashea contraseña con bcrypt
5. **comparePasswords(plain: string, hashed: string)**: Compara contraseñas

---

## Base de Datos

### Tabla Required: `password_resets`

Para que el flujo de recuperación de contraseña funcione completamente, es necesario crear la tabla `password_resets`:

```sql
CREATE TABLE password_resets (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_password_resets_token ON password_resets(token);
CREATE INDEX idx_password_resets_usuario ON password_resets(usuario_id);
```

---

## Páginas Visuales Implementadas

Todas las páginas de autenticación comparten un diseño visual unificado:

### 1. Login (`/login`)
**Ubicación:** `app/(public)/login/page.tsx`

**Características:**
- Diseño de dos columnas (panel izquierdo con gradiente, formulario a la derecha)
- Validación en tiempo real
- Mensajes de error consistentes
- Enlaces a registro y recuperación de contraseña

### 2. Registro (`/register`)
**Ubicación:** `app/(public)/register/page.tsx`

**Características:**
- Formulario completo con validación de contraseña en tiempo real
- Indicador visual de requisitos de contraseña
- Campos opcionales (teléfono, dirección)
- Redirect automático a login tras éxito

### 3. Recuperar Contraseña (`/forgot-password`)
**Ubicación:** `app/(public)/forgot-password/page.tsx`

**Características:**
- Diseño vertical (panel superior con gradiente)
- Acepta email o username
- Icono dinámico según tipo de entrada
- Mensaje de éxito genérico

### 4. Resetear Contraseña (`/reset-password`)
**Ubicación:** `app/(public)/reset-password/page.tsx`

**Características:**
- Recibe token por query parameter
- Validación de contraseña en tiempo real
- Confirmación de contraseña
- Redirect automático a login tras éxito

### Estilo Unificado

Todas las páginas comparten:
- **Mismo gradiente azul:** `linear-gradient(135deg, #1976d2 0%, #1565c0 50%, #0d47a1 100%)`
- **Mismas formas de fondo:** círculos semitransparentes
- **Mismos iconos:** SecurityIcon, LockIcon, PersonIcon, etc.
- **Mismo estilo de Alert:** `borderRadius: 2` con `mb: 3` para consistencia
- **Mismo espaciado:** campos con `mb: 2`, botones con `mb: 3`
- **Mismo botón:** gradiente, sombras y animaciones idénticas

---

## Pendientes

1. **Envío de Emails**: Implementar servicio de email para envío de tokens de recuperación
2. **Tabla password_resets**: Crear tabla en la base de datos si no existe
3. **Roles y Perfiles por Defecto**: Verificar IDs de roles y perfiles por defecto en el registro
4. **Captcha**: Considerar implementar CAPTCHA en registro y recuperación
5. **Rate Limiting**: Implementar límites de intentos para prevenir ataques

---

## Notas

- Todos los endpoints usan `supabaseAdmin()` para acceso sin RLS
- Los tokens JWT incluyen userId, username, email, rol_id, perfil_id
- Las contraseñas nunca se envían en claro al cliente
- Los errores se manejan de forma segura y no revelan información sensible

## Avatar y Perfil de Usuario

El Navbar muestra:
- **Avatar**: Iniciales del nombre y apellido (ej: "JP" para "Juan Pérez")
- **Nombre completo**: "Nombre Apellido" cuando ambos están disponibles
- **Rol**: Nombre del rol del usuario (ej: "Administrador", "Usuario", etc.)
- **Responsive**: En mobile solo se muestra el avatar, en desktop se muestra todo

---

## Referencias

- `app/api/auth/login/route.ts` - Login
- `app/api/auth/register/route.ts` - Registro
- `app/api/auth/forgot-password/route.ts` - Solicitar recuperación
- `app/api/auth/reset-password/route.ts` - Restablecer contraseña
- `app/api/auth/logout/route.ts` - Logout
- `app/api/auth/verify/route.ts` - Verificar token
- `app/context/AuthContext.tsx` - Contexto de autenticación
- `app/lib/auth.ts` - Funciones de autenticación y validación
- `app/middleware.ts` - Middleware de autenticación

