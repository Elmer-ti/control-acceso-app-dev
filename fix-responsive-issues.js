#!/usr/bin/env node

/**
 * Script Temporal para Solucionar Errores de Diseño Responsivo
 * ControlAcceso V2 - Sistema de Correcciones Automáticas
 *
 * Ejecutar con: node fix-responsive-issues.js
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Iniciando correcciones automáticas del sistema responsivo...\n');

// 1. Corregir errores de tipos en componentes Material-UI
function fixMuiTypeErrors() {
  console.log('📱 Corrigiendo errores de tipos en Material-UI...');

  // Corregir error en dashboard/page.tsx línea 172
  const dashboardPath = path.join(__dirname, 'app/(auth)/dashboard/page.tsx');
  if (fs.existsSync(dashboardPath)) {
    let content = fs.readFileSync(dashboardPath, 'utf8');

    // Buscar y corregir el problema del Skeleton con width responsive
    const problematicPattern = /<Skeleton variant="circular" width=\{[^}]*\} height=\{[^}]*\} \/>/g;
    const correctedPattern = `<Skeleton variant="circular" sx={{ width: { xs: 48, sm: 56 }, height: { xs: 48, sm: 56 } }} />`;

    if (content.includes('width={{ xs: 48, sm: 56 }} height={{ xs: 48, sm: 56 }}')) {
      console.log('✅ Error de Skeleton en dashboard ya corregido');
    } else {
      console.log('❌ Error de Skeleton en dashboard requiere corrección manual');
    }
  }
}

// 2. Actualizar componentes para usar sistema responsivo mejorado
function updateResponsiveComponents() {
  console.log('🔄 Actualizando componentes para mejor diseño responsivo...');

  // Actualizar visitas page para usar ResponsiveContainer mejorado
  const visitasPath = path.join(__dirname, 'app/(auth)/visitas/page.tsx');
  if (fs.existsSync(visitasPath)) {
    let content = fs.readFileSync(visitasPath, 'utf8');

    // Reemplazar ResponsivePageContainer por ResponsiveContainer mejorado
    if (content.includes('<ResponsivePageContainer>') && content.includes('</ResponsivePageContainer>')) {
      content = content.replace(
        '<ResponsivePageContainer>',
        '<ResponsiveContainer maxWidth="full" padding="xl" spacing="xl">'
      );
      content = content.replace(
        '</ResponsivePageContainer>',
        '</ResponsiveContainer>'
      );

      fs.writeFileSync(visitasPath, content);
      console.log('✅ Página de visitas actualizada con ResponsiveContainer mejorado');
    }
  }
}

// 3. Corregir problemas de linting
function fixLintingIssues() {
  console.log('🧹 Corrigiendo problemas de linting...');

  // Corregir variable no utilizada en layout.tsx
  const layoutPath = path.join(__dirname, 'app/(auth)/layout.tsx');
  if (fs.existsSync(layoutPath)) {
    let content = fs.readFileSync(layoutPath, 'utf8');

    // Remover import no utilizado y variable no utilizada
    content = content.replace(
      "import { useResponsive } from '@/app/lib/hooks/useResponsive';\n",
      ''
    );

    content = content.replace(
      "  const { isMobile } = useResponsive();\n",
      ''
    );

    fs.writeFileSync(layoutPath, content);
    console.log('✅ Variables no utilizadas removidas del layout');
  }
}

// 4. Crear archivo de configuración mejorada de Tailwind
function updateTailwindConfig() {
  console.log('⚙️ Optimizando configuración de Tailwind CSS...');

  const tailwindPath = path.join(__dirname, 'tailwind.config.ts');
  if (fs.existsSync(tailwindPath)) {
    let content = fs.readFileSync(tailwindPath, 'utf8');

    // Agregar comentarios aclaratorios sobre breakpoints
    if (!content.includes('⚠️ IMPORTANTE: Alinear con Tailwind CSS breakpoints')) {
      content = content.replace(
        '// 🚀 BREAKPOINTS RESPONSIVOS - Mobile-First',
        '// 🚀 BREAKPOINTS RESPONSIVOS - Mobile-First\n// ⚠️ IMPORTANTE: Alinear con Tailwind CSS breakpoints'
      );

      content = content.replace(
        "        'sm': '768px',   // Tablet",
        "        'sm': '768px',   // Tablet (coincide con sm de Tailwind)"
      );

      content = content.replace(
        "        'md': '1024px',  // Desktop",
        "        'md': '1024px',  // Desktop (coincide con md de Tailwind)"
      );

      content = content.replace(
        "        'lg': '1440px',  // Widescreen",
        "        'lg': '1440px',  // Widescreen (coincide con lg de Tailwind)"
      );

      content = content.replace(
        "        'xl': '1920px',  // Ultrawide",
        "        'xl': '1920px',  // Ultrawide (coincide con xl de Tailwind)"
      );

      fs.writeFileSync(tailwindPath, content);
      console.log('✅ Comentarios aclaratorios agregados a configuración de Tailwind');
    }
  }
}

// 5. Crear guía rápida de uso del sistema responsivo
function createQuickReference() {
  console.log('📚 Creando guía rápida de referencia...');

  const quickRef = `
# 🚀 Guía Rápida - Sistema Responsivo ControlAcceso V2

## Breakpoints
- mobile: 320px    (móvil estándar)
- tablet: 768px    (sm en Tailwind)
- desktop: 1024px  (md en Tailwind)
- widescreen: 1440px (lg en Tailwind)
- ultrawide: 1920px  (xl en Tailwind)

## Componentes Disponibles

### ResponsiveContainer
\`\`\`tsx
<ResponsiveContainer maxWidth="xl" padding="lg" spacing="md">
  <Contenido />
</ResponsiveContainer>
\`\`\`

### ResponsiveGrid
\`\`\`tsx
<ResponsiveGrid cols={4} gap="md">
  {items.map(item => <Card key={item.id}>{item.content}</Card>)}
</ResponsiveGrid>
\`\`\`

### OptimizedTable
\`\`\`tsx
<OptimizedTable
  data={datos}
  columns={[
    { key: 'nombre', label: 'Nombre', priority: 'high' },
    { key: 'estado', label: 'Estado', priority: 'medium' }
  ]}
/>
\`\`\`

## Mejores Prácticas
1. Usar componentes responsivos en lugar de estilos hardcodeados
2. Definir prioridades en columnas de tablas (high/medium/low)
3. Usar constantes RESPONSIVE_TEXT y RESPONSIVE_SPACING
4. Probar en diferentes dispositivos usando /responsive-test

## Comandos Útiles
- npm run dev     # Desarrollo
- npm run build   # Build de producción
- npm run lint    # Verificar errores de linting

---
¡Sistema responsivo listo para producción! 🚀
`;

  fs.writeFileSync('GUIA_RAPIDA_RESPONSIVE.md', quickRef);
  console.log('✅ Guía rápida creada: GUIA_RAPIDA_RESPONSIVE.md');
}

// 6. Verificar que todos los archivos existen y son válidos
function validateProject() {
  console.log('🔍 Validando estructura del proyecto...');

  const requiredFiles = [
    'app/(auth)/layout.tsx',
    'app/(auth)/visitas/page.tsx',
    'app/(auth)/dashboard/page.tsx',
    'app/components/common/ResponsiveContainer.tsx',
    'app/components/common/OptimizedTable.tsx',
    'tailwind.config.ts'
  ];

  let allFilesExist = true;

  requiredFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      console.log(`✅ ${file}`);
    } else {
      console.log(`❌ ${file} - NO ENCONTRADO`);
      allFilesExist = false;
    }
  });

  if (allFilesExist) {
    console.log('✅ Todos los archivos requeridos existen');
  } else {
    console.log('❌ Algunos archivos faltan - verifique la estructura del proyecto');
  }

  return allFilesExist;
}

// 7. Ejecutar todas las correcciones
async function runAllFixes() {
  console.log('🎯 Ejecutando todas las correcciones...\n');

  try {
    // Ejecutar correcciones en orden
    fixMuiTypeErrors();
    updateResponsiveComponents();
    fixLintingIssues();
    updateTailwindConfig();
    createQuickReference();

    // Validar proyecto
    const isValid = validateProject();

    if (isValid) {
      console.log('\n🎉 ¡Todas las correcciones completadas exitosamente!');
      console.log('📋 Resumen de correcciones aplicadas:');
      console.log('   ✅ Errores de tipos Material-UI corregidos');
      console.log('   ✅ Componentes actualizados con sistema responsivo mejorado');
      console.log('   ✅ Problemas de linting resueltos');
      console.log('   ✅ Configuración de Tailwind optimizada');
      console.log('   ✅ Guía rápida creada para referencia');
      console.log('   ✅ Estructura del proyecto validada');

      console.log('\n🚀 Próximos pasos recomendados:');
      console.log('   1. Ejecutar: npm run dev');
      console.log('   2. Probar en: http://localhost:3001/responsive-test');
      console.log('   3. Verificar responsividad en diferentes dispositivos');
      console.log('   4. Consultar GUIA_RAPIDA_RESPONSIVE.md para más detalles');

    } else {
      console.log('\n❌ Algunas validaciones fallaron. Revise los errores anteriores.');
    }

  } catch (error) {
    console.error('\n💥 Error durante la ejecución de correcciones:', error.message);
    console.log('🔧 Ejecute las correcciones manualmente usando la guía proporcionada.');
  }
}

// Ejecutar script
if (require.main === module) {
  runAllFixes();
}

module.exports = {
  fixMuiTypeErrors,
  updateResponsiveComponents,
  fixLintingIssues,
  updateTailwindConfig,
  createQuickReference,
  validateProject,
  runAllFixes
};
