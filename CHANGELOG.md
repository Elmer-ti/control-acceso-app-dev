# 📋 Changelog - Control de Acceso V2

Todos los cambios notables de este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2025-11-19] - Mejoras de UI y Correcciones de Dashboard

### ✨ Mejoras de Interfaz de Usuario

#### Modal de Confirmación de Eliminación
- **Actualizado**: `app/components/common/ConfirmationModal.tsx`
- **Cambios**:
  - Rediseñada la modal de confirmación de eliminación para que tenga el mismo estilo visual que la modal de confirmación de salida de visita
  - Título con fondo de color según el tipo (rojo para error, amarillo para warning, azul para info) y texto blanco centrado
  - Icono integrado en el título con el mismo estilo
  - Alert simplificado similar al de la modal de salida
  - Box de información con estilo `grey.50` y borde, igual que en la modal de salida
  - Botones centrados con el mismo estilo y colores
  - Agregada prop `details` para mostrar información adicional de forma flexible (nombre, documento, estado, etc.)

#### Eliminación de Residentes
- **Actualizado**: `app/(auth)/residentes/page.tsx`
- **Cambios**:
  - Reemplazado el `confirm()` nativo del navegador por la modal de confirmación estilizada
  - Agregados estados para controlar la modal (`showDeleteModal`, `residenteToDelete`, `isDeleting`)
  - Refactorizada la función `handleDelete` para abrir la modal en lugar de usar el alert nativo
  - Creadas funciones `confirmDeleteResidente` y `cancelDeleteResidente` para manejar la confirmación
  - La modal muestra información detallada del residente (nombre completo, documento, estado actual)
  - Mejor experiencia de usuario con confirmación visual consistente con el resto de la aplicación

### 🐛 Correcciones de Dashboard

#### Cálculo de Totales Diarios
- **Actualizado**: `app/services/dashboard.service.ts`
- **Problema corregido**: Las cards "Visitas Hoy" y "Entregas y Servicios" estaban mostrando datos de ayer cuando no había registros del día actual
- **Cambios**:
  - **Visitas Hoy**: Corregido para contar SOLO las visitas de hoy (fecha local), sin sumar las de ayer
    - Eliminada la dependencia de la función SQL `get_total_visitas_hoy()` que usaba `CURRENT_DATE` en UTC
    - Implementada consulta directa que busca visitas con `fecha_visita = hoy` (fecha local del cliente)
    - Mantiene el conteo sin duplicados por RUT y fecha
  - **Entregas y Servicios**: Corregido para contar SOLO las entregas de hoy (fecha local), sin sumar las de ayer
    - Simplificada la consulta para buscar solo `fecha_entrada = hoy`
    - Eliminada la suma de entregas de ayer que causaba el problema
- **Resultado**: 
  - Si hoy no hay visitas, la card muestra 0 (no muestra las de ayer)
  - Si hoy no hay entregas, la card muestra 0 (no muestra las de ayer)
  - Solo cuenta registros con la fecha de hoy según la hora local del cliente

### 📝 Archivos Modificados

1. `app/components/common/ConfirmationModal.tsx`
   - Rediseño completo del componente para unificar estilos
   - Agregada prop `details` para información flexible
   - Mejoras visuales y de UX

2. `app/(auth)/residentes/page.tsx`
   - Reemplazo de `confirm()` nativo por modal
   - Agregados estados y funciones de manejo de eliminación
   - Integración con `ConfirmationModal`

3. `app/services/dashboard.service.ts`
   - Corrección del cálculo de visitas diarias
   - Corrección del cálculo de entregas diarias
   - Eliminación de lógica que sumaba datos de ayer

### 🔍 Detalles Técnicos

#### Modal de Confirmación
- **Estilo unificado**: Ahora todas las modales de confirmación tienen el mismo diseño visual
- **Flexibilidad**: La prop `details` permite mostrar información personalizada sin modificar el componente base
- **Accesibilidad**: Mantiene todos los atributos de accesibilidad y manejo de estados de carga

#### Dashboard
- **Zona horaria**: El cálculo ahora usa la fecha local del cliente, evitando problemas con UTC del servidor
- **Precisión**: Solo cuenta registros del día actual, sin incluir datos históricos
- **Rendimiento**: Consultas optimizadas sin funciones SQL adicionales

---

## Notas

- Todos los cambios fueron probados y validados
- No se requieren migraciones de base de datos
- Los cambios son compatibles con versiones anteriores
- Se mantiene la funcionalidad existente mientras se mejora la experiencia de usuario

---

**Fecha de actualización**: 2025-11-19  
**Versión**: Sin cambios de versión (mejoras y correcciones)






