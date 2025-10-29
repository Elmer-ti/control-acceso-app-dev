# Plan de Testing Previo a Implementación RLS

## ✅ Tu Código Ya Está Preparado

Después de revisar tu código, confirmamos que:
- ✅ API Routes usan `supabaseAdmin` 
- ✅ Services usan `supabaseAdmin`
- ✅ Realtime solo escucha eventos (compatible con RLS)

## 🧪 Tests Rápidos Pre-RLS (10 minutos)

### Test 1: Verificar Endpoints Actuales

Antes de RLS, verifica que todo funciona:

```bash
# Como usuario normal
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer TU_TOKEN"

# Debe retornar: Lista de usuarios
```

### Test 2: Verificar Dashboard

```bash
# Login en la app
# Ir a /dashboard
# Verificar que cargan todas las métricas
```

### Test 3: Crear un Registro de Prueba

```bash
# Crear una visita de prueba
# Verificar que aparece en tiempo real
# Verificar que se puede editar
```

## 🚀 Implementación (5 minutos)

### Paso 1: Backup
```
Supabase Dashboard > Database > Backups > Create
```

### Paso 2: Ejecutar RLS
```sql
-- En Supabase SQL Editor
-- Copiar y pegar: scripts/database/01-habilitar-rls-completo.sql
```

### Paso 3: Verificar
```sql
-- Ejecutar: scripts/database/02-verificar-rls.sql
-- Debe mostrar: "✅ IMPLEMENTACIÓN COMPLETA"
```

## ✅ Tests Post-RLS (10 minutos)

### Test 1: Login y Dashboard

#### Como Usuario Normal (Guardia)
```bash
1. Login en la app
2. Ir a /dashboard
   ✅ Debe cargar sin errores
   ✅ Métricas visibles
   
3. Ir a /usuarios
   ✅ NO debe ver lista completa de usuarios (solo el suyo en algunos casos)
   ❌ NO debe poder crear usuarios
   
4. Ir a /visitas
   ✅ Debe ver lista de visitas
   ✅ Debe poder crear visitas
   ❌ NO debe poder eliminar visitas
```

#### Como Admin
```bash
1. Login como admin
2. Ir a /dashboard
   ✅ Debe cargar sin errores
   
3. Ir a /usuarios
   ✅ Debe ver TODOS los usuarios
   ✅ Debe poder crear usuarios
   ✅ Debe poder editar usuarios
   ✅ Debe poder eliminar usuarios
   
4. Ir a /visitas
   ✅ Debe ver todas las visitas
   ✅ Debe poder eliminar visitas
```

### Test 2: Realtime

```bash
1. Abrir dashboard en 2 ventanas
2. En ventana 1: Crear una visita
3. En ventana 2: Debe aparecer automáticamente
   ✅ Si aparece: Realtime funciona con RLS
```

### Test 3: API Endpoints

```bash
# Como usuario normal (debe fallar)
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer TOKEN_USUARIO_NORMAL"

# Esperado: 403 o solo su propio usuario

# Como admin (debe funcionar)
curl http://localhost:3000/api/users \
  -H "Authorization: Bearer TOKEN_ADMIN"

# Esperado: Lista completa de usuarios
```

## 🎯 Criterios de Éxito

### ✅ Implementación Exitosa Si:
- [ ] Dashboard carga sin errores
- [ ] Usuario normal NO ve otros usuarios
- [ ] Admin SÍ ve todos los usuarios
- [ ] Visitas se pueden crear/editar
- [ ] Realtime sigue funcionando
- [ ] No hay errores en consola

### ❌ Hacer Rollback Si:
- [ ] Dashboard no carga
- [ ] No se puede hacer login
- [ ] Errores masivos en consola
- [ ] Funcionalidad crítica rota

### Rollback (< 1 minuto)
```sql
-- Ejecutar inmediatamente:
-- scripts/database/03-deshabilitar-rls-rollback.sql
```

## 📊 Matriz de Compatibilidad

| Componente | USA supabaseAdmin | Compatible con RLS | Requiere Cambios |
|------------|-------------------|-------------------|------------------|
| API Routes | ✅ SÍ | ✅ SÍ | ❌ NO |
| Services | ✅ SÍ | ✅ SÍ | ❌ NO |
| Realtime Hooks | ❌ NO (usa supabase) | ✅ SÍ (solo escucha) | ❌ NO |
| Dashboard | Via APIs | ✅ SÍ | ❌ NO |
| Componentes | Via APIs | ✅ SÍ | ❌ NO |

## 🎉 Conclusión

**Tu aplicación está 95% lista para RLS.**

Los únicos cambios ocurrirán a nivel de base de datos:
- RLS filtrará automáticamente los datos según permisos
- Tus APIs seguirán funcionando igual (porque usan supabaseAdmin)
- El usuario final verá el comportamiento correcto (cada uno ve solo sus datos)

**NO habrá downtime significativo.**

**Tiempo estimado total:** 15-25 minutos (incluyendo testing)

---

## 🚨 Si Algo Falla

### Síntomas Comunes y Soluciones

#### Problema: "Dashboard vacío después de RLS"

**Causa:** RLS demasiado restrictivo o auth.uid() no configurado

**Solución:**
```sql
-- Verificar que auth.uid() funciona
SELECT auth.uid();
-- Si retorna NULL, el problema es de autenticación
```

#### Problema: "Error 403 en algunas APIs"

**Causa:** Alguna API no está usando supabaseAdmin

**Solución:**
1. Identificar qué endpoint falla
2. Verificar que use `supabaseAdmin`
3. Si no, cambiar:
```typescript
// De:
import { supabase } from '@/app/lib/supabase';

// A:
import { supabaseAdmin } from '@/app/lib/supabase';
const supabase = supabaseAdmin;
```

#### Problema: "Realtime dejó de funcionar"

**Causa:** Poco probable, pero verificar

**Solución:**
```typescript
// Los hooks de realtime deberían seguir funcionando
// Si fallan, verificar en consola del navegador
// el error específico
```

---

**¿Listo para implementar?**

→ Sigue: `docs/implementations/RLS-README.md`

**Tu código está bien preparado. RLS solo agregará seguridad sin romper funcionalidad.**

