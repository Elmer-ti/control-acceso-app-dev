# 📱 Responsive Testing Suite - ControlAcceso V2

Este conjunto de scripts automatiza las pruebas de responsividad para todos los componentes de la aplicación ControlAcceso V2, asegurando que funcionen correctamente en todos los dispositivos.

## 🚀 Características

- **Testing Automatizado**: Pruebas de responsividad para todos los componentes
- **Múltiples Viewports**: iPhone, iPad, Desktop y más
- **Captura de Errores**: Identificación automática de problemas
- **Reportes Detallados**: HTML, JSON y CI/CD friendly
- **Screenshots**: Capturas automáticas para debugging
- **CI/CD Integration**: GitHub Actions y otros pipelines

## 📦 Instalación

```bash
# Instalar dependencias
cd scripts
npm install

# O usar el script de instalación
npm run install-deps
```

## 🧪 Ejecutar Tests

### Tests Básicos de Responsividad
```bash
npm run test:responsive
```

### Tests Específicos de Componentes
```bash
npm run test:component
```

### Tests Automatizados (CI/CD)
```bash
npm run test:automated
```

### Todos los Tests
```bash
npm run test:all
```

### Script Principal
```bash
node run-responsive-tests.js
```

## 🔧 Configuración

### Variables de Entorno

```bash
# URL base de la aplicación
export BASE_URL=http://localhost:3000

# Modo headless (true/false)
export HEADLESS=true

# Timeout en milisegundos
export TIMEOUT=30000

# Directorio de salida
export OUTPUT_DIR=test-results
```

### Configuración por Entorno

```javascript
// development, staging, production, ci
const config = getConfig('development');
```

## 📊 Reportes

Los tests generan varios tipos de reportes:

### 1. Reporte JSON
- `test-results/responsive-test-report.json`
- Datos estructurados para análisis

### 2. Reporte HTML
- `test-results/responsive-test-report.html`
- Visualización interactiva de resultados

### 3. Reporte CI/CD
- `test-results/ci-report.json`
- Formato compatible con pipelines

### 4. Screenshots
- `test-results/screenshots/`
- Capturas de cada test para debugging

## 🎯 Componentes Testeados

### Layout Principal
- ✅ Responsive layout
- ✅ Sidebar drawer en móviles
- ✅ Navbar adaptativo
- ✅ Contenido principal flexible

### Tablas
- ✅ UsuariosTable
- ✅ VisitasExternasTable
- ✅ Scroll horizontal en móviles
- ✅ Cards en dispositivos pequeños

### Formularios
- ✅ UsuarioForm
- ✅ VisitaExternaForm
- ✅ Campos apilados en móviles
- ✅ Touch-friendly inputs

## 📱 Viewports Soportados

| Dispositivo | Ancho | Alto | Descripción |
|-------------|-------|------|-------------|
| iPhone SE | 375px | 667px | Móvil pequeño |
| iPhone 11 Pro Max | 414px | 896px | Móvil grande |
| iPhone 12 Pro | 390px | 844px | Móvil moderno |
| iPad | 768px | 1024px | Tablet |
| iPad Pro | 1024px | 1366px | Tablet grande |
| Desktop | 1920px | 1080px | Escritorio |

## 🚨 Detección de Errores

### Errores de Layout
- ❌ Overflow horizontal
- ❌ Elementos fuera del viewport
- ❌ Dimensiones incorrectas
- ❌ Texto ilegible

### Errores de Accesibilidad
- ❌ Elementos táctiles muy pequeños
- ❌ Contraste insuficiente
- ❌ Navegación inaccesible

### Errores de JavaScript
- ❌ Errores de consola
- ❌ Errores de página
- ❌ Componentes no encontrados

## 🔄 CI/CD Integration

### GitHub Actions
```yaml
name: Responsive Testing
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run responsive tests
        run: |
          cd scripts
          npm install
          npm run test:automated
```

### Variables de Entorno para CI
```bash
BASE_URL=http://localhost:3000
HEADLESS=true
OUTPUT_DIR=test-results
```

## 📈 Métricas y Scores

### Score de Responsividad
- **90-100%**: Excelente
- **80-89%**: Bueno
- **70-79%**: Aceptable
- **<70%**: Necesita mejoras

### Tests Incluidos
1. **Visibilidad**: Elemento visible y renderizado
2. **Overflow**: Sin desbordamiento horizontal
3. **Viewport**: Dentro de los límites de pantalla
4. **Responsive**: Se adapta al tamaño de pantalla
5. **Legibilidad**: Texto legible (≥12px)
6. **Touch-friendly**: Elementos táctiles apropiados (≥44px)

## 🛠️ Debugging

### Ver Screenshots
```bash
# Abrir directorio de screenshots
open test-results/screenshots/
```

### Logs Detallados
```bash
# Ejecutar con logs verbosos
DEBUG=true npm run test:responsive
```

### Test Individual
```bash
# Test solo de layout
node responsive-testing.js --component=Layout
```

## 📝 Personalización

### Agregar Nuevo Componente
```javascript
// En test-config.js
{
  name: 'NuevoComponente',
  url: '/nueva-ruta',
  selector: '[data-testid="nuevo-componente"]'
}
```

### Agregar Nuevo Viewport
```javascript
// En test-config.js
{
  name: 'custom-viewport',
  width: 1200,
  height: 800
}
```

### Test Personalizado
```javascript
// Crear nuevo test
describe('Mi Test Personalizado', () => {
  test('should work correctly', async () => {
    // Tu lógica de test aquí
  });
});
```

## 🐛 Troubleshooting

### Error: "Element not found"
- Verificar que el selector existe
- Asegurar que el componente se carga
- Revisar timing de carga

### Error: "Timeout"
- Aumentar timeout en configuración
- Verificar que la app está corriendo
- Revisar conectividad

### Error: "Screenshot failed"
- Verificar permisos de escritura
- Crear directorio manualmente
- Revisar espacio en disco

## 📞 Soporte

Para problemas o preguntas:
1. Revisar logs de error
2. Verificar configuración
3. Consultar documentación
4. Crear issue en el repositorio

## 🔄 Actualizaciones

Para mantener los tests actualizados:
1. Actualizar selectores cuando cambien componentes
2. Agregar nuevos viewports según necesidades
3. Revisar y actualizar thresholds
4. Mantener dependencias actualizadas

---

**¡Happy Testing! 🎉**
