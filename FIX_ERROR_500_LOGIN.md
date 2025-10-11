# 🔧 FIX: ERROR 500 EN LOGIN

**Error**: `Failed to load resource: the server responded with a status of 500 api/auth/login:1`  
**Mensaje**: "Error interno del servidor"

---

## 🔍 **CAUSA MÁS PROBABLE**

Después de un deployment nuevo, el error 500 suele ser por:

1. ❌ **Variables de entorno NO configuradas en Vercel**
2. ❌ **Usuario admin NO existe en la base de datos Supabase**
3. ❌ **Conexión con Supabase fallando**

---

## ✅ **SOLUCIÓN PASO A PASO**

### **PASO 1: Verificar Variables de Entorno en Vercel** 🔐

1. Ve a: https://vercel.com/dashboard
2. Click en tu proyecto: **control-de-acceso**
3. Ve a: **Settings** → **Environment Variables**

**Verificar que existan estas 5 variables**:

```
✅ NEXT_PUBLIC_SUPABASE_URL
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY
✅ SUPABASE_SERVICE_ROLE_KEY
✅ JWT_SECRET
✅ JWT_EXPIRES_IN
```

**Si NO están o están incompletas**:

#### **Agregar/Corregir Variables**:

**Variable 1**:
```
Key: NEXT_PUBLIC_SUPABASE_URL
Value: https://dokosvvtuzfggidilycs.supabase.co
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**Variable 2**:
```
Key: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**Variable 3**:
```
Key: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**Variable 4**:
```
Key: JWT_SECRET
Value: cXxb1F+4Ws7fa7ZoOBCv4iw8Fo5L71MLXzWHylJUBQNBTtcS/kOw46WfHg55GFkKXOWrWjHCIQMXYvw/Jgy5YQ==
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**Variable 5**:
```
Key: JWT_EXPIRES_IN
Value: 24h
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**IMPORTANTE**:
- Agregar UNA POR UNA
- Marcar los 3 ambientes (Production, Preview, Development)
- Click "Add" después de cada una

**Después de agregar/corregir**: 
- Click en **"Redeploy"** (botón arriba a la derecha)
- Esperar 2-4 minutos

---

### **PASO 2: Verificar Usuario Admin en Supabase** 👤

1. Ve a: https://supabase.com/dashboard
2. Selecciona tu proyecto: **dokosvvtuzfggidilycs**
3. Ve a: **Table Editor** (lado izquierdo)
4. Click en tabla: **usuarios**

**Verificar**:
- ¿Existe un usuario con `username = 'admin'`?
- ¿El campo `is_active = true`?
- ¿El campo `estado = 'activo'`?

**Si NO existe el usuario admin**:

#### **Crear Usuario Admin**:

1. En Supabase Dashboard → **SQL Editor**
2. Click **"New query"**
3. Pegar este script:

```sql
-- Crear usuario administrador
INSERT INTO usuarios (
  nombre, 
  apellido, 
  email, 
  username, 
  password_hash, 
  rol_id, 
  perfil_id, 
  estado,
  is_active
)
VALUES (
  'Administrador',
  'Sistema',
  'admin@controlacceso.com',
  'admin',
  '$2b$10$50HXszQoAStS5JqO6HxiIOqFUoEFPe.s54IWO6kmpws5d4eT1fj0C',
  (SELECT id FROM roles WHERE nombre = 'Administrador' LIMIT 1),
  (SELECT id FROM perfiles WHERE nombre = 'Admin' LIMIT 1),
  'activo',
  true
)
ON CONFLICT (username) DO NOTHING;
```

4. Click **"Run"** (o Ctrl+Enter)

**Credenciales**:
```
Usuario: admin
Password: Admin123!
```

---

### **PASO 3: Ver Logs de Vercel** 📊

Si después de los pasos anteriores sigue fallando:

1. Ve a Vercel Dashboard
2. Tu proyecto → **Deployments**
3. Click en el deployment activo (el verde)
4. Click en **"Function Logs"** (tab superior)

**Buscar**:
- Líneas rojas (errores)
- Mensajes de "Supabase"
- Errores de conexión

**Copiar el error completo** y podremos solucionarlo.

---

## 🧪 **VERIFICAR CONEXIÓN CON SUPABASE**

### **Test Rápido**:

1. Abre tu navegador
2. Ve a: `https://dokosvvtuzfggidilycs.supabase.co/rest/v1/`

**Resultado esperado**:
- ✅ Página con JSON o mensaje de Supabase
- ❌ Si no carga: Supabase está offline o URL incorrecta

---

## 🎯 **CHECKLIST DE VERIFICACIÓN**

- [ ] Variables de entorno configuradas en Vercel (5 variables)
- [ ] Los 3 ambientes seleccionados en cada variable
- [ ] Usuario admin existe en Supabase
- [ ] Usuario admin tiene `is_active = true`
- [ ] Usuario admin tiene `estado = 'activo'`
- [ ] Supabase URL responde
- [ ] Redeploy hecho después de agregar variables

---

## 🚀 **DESPUÉS DE CORREGIR**

1. **Redeploy en Vercel**:
   - Vercel Dashboard → Tu proyecto
   - Click **"Redeploy"**
   - Esperar 2-4 min

2. **Probar Login**:
   ```
   URL: https://tu-proyecto.vercel.app/login
   Usuario: admin
   Password: Admin123!
   ```

3. **Verificar**:
   - ✅ Debe iniciar sesión correctamente
   - ✅ Redirigir al Dashboard
   - ✅ Sin errores 500

---

## 💡 **OTROS ERRORES COMUNES**

### **Error: "Cannot read properties of null"**
**Causa**: Usuario admin no tiene rol o perfil asignado  
**Solución**: Verificar en Supabase que `rol_id` y `perfil_id` existen

### **Error: "Invalid token"**
**Causa**: `JWT_SECRET` incorrecto o faltante  
**Solución**: Verificar variable `JWT_SECRET` en Vercel

### **Error: "Connection refused"**
**Causa**: Supabase URL incorrecta  
**Solución**: Verificar `NEXT_PUBLIC_SUPABASE_URL`

---

## 📞 **COMANDOS DE DEBUG**

Si tienes acceso a los logs de Vercel, busca:

```bash
# Líneas importantes:
🔍 Buscando usuario: admin
✅ Usuario encontrado: [id]
🔐 Verificando contraseña...
✅ Contraseña válida
✅ Login exitoso para usuario: admin

# Si ves esto, el login funciona
# Si no ves estas líneas, hay un error antes
```

---

## 🎉 **SOLUCIÓN MÁS RÁPIDA**

**99% de las veces el problema es**:

1. Variables de entorno NO configuradas en Vercel
2. Usuario admin NO existe en Supabase

**Sigue PASO 1 y PASO 2**, luego redeploy. Eso debería resolverlo.

---

**Fecha**: 11 de Octubre 2025  
**Status**: Esperando verificación

