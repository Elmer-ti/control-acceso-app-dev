# 🔧 Solución al Error de Supabase

## Error Detectado
```
supabaseKey is required
```

## 🚀 Solución Rápida

### Opción 1: Script Automático
```bash
node setup-env.js
```

### Opción 2: Configuración Manual

1. **Crear archivo `.env.local`** en la raíz del proyecto
2. **Copiar el siguiente contenido:**

```env
# =====================================================
# VARIABLES DE ENTORNO - ControlAcceso V2
# =====================================================

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://dokosvvtuzfggidilycs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s

# JWT
JWT_SECRET=cXxb1F+4Ws7fa7ZoOBCv4iw8Fo5L71MLXzWHylJUBQNBTtcS/kOw46WfHg55GFkKXOWrWjHCIQMXYvw/Jgy5YQ==
JWT_EXPIRES_IN=24h
```

3. **Reiniciar el servidor:**
```bash
npm run dev
```

## ✅ Verificación

Después de configurar las variables, deberías ver:

1. **Sin errores** en la consola del navegador
2. **Conexión exitosa** a Supabase
3. **Sincronización en tiempo real** funcionando
4. **Página de usuarios** cargando correctamente

## 🔍 Diagnóstico

Si el error persiste:

1. **Verificar archivo `.env.local`** existe en la raíz
2. **Revisar variables** están correctamente copiadas
3. **Reiniciar servidor** completamente
4. **Limpiar caché** del navegador

## 📋 Comandos Útiles

```bash
# Verificar archivo existe
ls -la .env.local

# Ver contenido del archivo
cat .env.local

# Reiniciar servidor
npm run dev

# Limpiar caché de Next.js
rm -rf .next
npm run dev
```

## 🆘 Si Nada Funciona

1. **Copiar desde `env.example`:**
```bash
cp env.example .env.local
```

2. **Verificar permisos** del archivo
3. **Revisar logs** del servidor
4. **Contactar soporte** con detalles del error

## 📖 Documentación Adicional

- [SINCRONIZACION_BIDIRECCIONAL.md](./SINCRONIZACION_BIDIRECCIONAL.md)
- [INSTRUCCIONES_SUPABASE.md](./INSTRUCCIONES_SUPABASE.md)
- [INICIO_RAPIDO.md](./INICIO_RAPIDO.md)

---

**Nota:** Este error es común cuando las variables de entorno no están configuradas. Una vez solucionado, la sincronización bidireccional funcionará perfectamente.


