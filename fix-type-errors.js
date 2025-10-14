#!/usr/bin/env node

/**
 * Script Temporal para Solucionar Errores de Tipo y Linting
 * ControlAcceso V2 - Sistema de Correcciones Automáticas
 *
 * Ejecutar con: node fix-type-errors.js
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 Iniciando correcciones automáticas de errores de tipo...\n');

// 1. Función para corregir errores de imports no utilizados
function fixUnusedImports() {
  console.log('📦 Corrigiendo imports no utilizados...');

  // Archivos conocidos con problemas de imports
  const filesToCheck = [
    'app/components/common/OptimizedTable.tsx',
    'app/components/common/ResponsiveGrid.tsx',
    'app/components/common/ResponsiveTest.tsx',
    'app/components/layout/Navbar.tsx',
    'app/components/layout/Sidebar.tsx',
    'app/components/common/MobileMenu.tsx',
    'app/(auth)/visitas/page.tsx',
    'app/(auth)/layout.tsx'
  ];

  filesToCheck.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      let content = fs.readFileSync(filePath, 'utf8');
      let modified = false;

      // 1. Remover imports de useResponsive no utilizados
      if (content.includes('import { useResponsive } from') && !content.includes('useResponsive()')) {
        // Buscar líneas que importen useResponsive pero no lo usen
        const lines = content.split('\n');
        for (let i = lines.length - 1; i >= 0; i--) {
          if (lines[i].includes('import { useResponsive }') && !lines[i].includes('useCurrentBreakpoint')) {
            // Verificar si se usa en el archivo
            const remainingContent = lines.slice(i + 1).join('\n');
            if (!remainingContent.includes('useResponsive()') && !remainingContent.includes('isMobile') && !remainingContent.includes('isTablet') && !remainingContent.includes('isDesktop')) {
              lines.splice(i, 1);
              modified = true;
              console.log(`  ✅ Removido import useResponsive de ${file}`);
            }
          }
        }
        content = lines.join('\n');
      }

      // 2. Remover variables destruidas no utilizadas
      if (content.includes('const {') && content.includes('} = useResponsive()')) {
        const responsiveMatch = content.match(/const\s*{\s*([^}]+)\s*}\s*=\s*useResponsive\(\)/);
        if (responsiveMatch) {
          const destructured = responsiveMatch[1].split(',').map(v => v.trim());
          const usedVars = [];

          // Verificar qué variables se usan realmente
          destructured.forEach(varName => {
            if (content.includes(varName)) {
              usedVars.push(varName);
            }
          });

          if (usedVars.length !== destructured.length) {
            const newDestructured = usedVars.join(', ');
            content = content.replace(
              /const\s*{\s*[^}]+\s*}\s*=\s*useResponsive\(\)/,
              `const { ${newDestructured} } = useResponsive()`
            );
            modified = true;
            console.log(`  ✅ Variables no utilizadas removidas de ${file}`);
          }
        }
      }

      // 3. Remover imports específicos no utilizados
      const unusedImports = [
        { pattern: 'import { RESPONSIVE_SPACING }', file: 'app/components/common/ResponsiveGrid.tsx' },
        { pattern: 'import { ResponsivePageContainer }', file: 'app/(auth)/visitas/page.tsx' },
        { pattern: 'import { Divider }', file: 'app/components/common/MobileMenu.tsx' },
        { pattern: 'import { Chip }', file: 'app/components/common/OptimizedTable.tsx' },
        { pattern: 'import { Avatar }', file: 'app/components/common/OptimizedTable.tsx' },
        { pattern: 'import { Grid }', file: 'app/components/common/ResponsiveTest.tsx' }
      ];

      unusedImports.forEach(({ pattern, file: targetFile }) => {
        if (file === targetFile && content.includes(pattern)) {
          content = content.replace(new RegExp(pattern + '[^;]*;\\s*', 'g'), '');
          modified = true;
          console.log(`  ✅ Removido import no utilizado: ${pattern} de ${file}`);
        }
      });

      // 4. Corregir problemas específicos de componentes Material-UI
      if (file === 'app/components/common/ResponsiveTest.tsx') {
        // Reemplazar Grid por Box para evitar problemas de tipos
        content = content.replace(
          /<Grid container spacing=\{2\}>(.*?)<Grid item xs=\{12\} sm=\{6\} md=\{3\}>(.*?)<\/Grid>(.*?)<\/Grid>/gs,
          '<Box sx={{ display: \'grid\', gridTemplateColumns: { xs: \'1fr\', sm: \'repeat(2, 1fr)\', md: \'repeat(4, 1fr)\' }, gap: 2 }}>$1<Box>$2</Box>$3</Box>'
        );
        modified = true;
        console.log(`  ✅ Corregido componente Grid en ${file}`);
      }

      if (modified) {
        fs.writeFileSync(filePath, content);
        console.log(`  📝 Archivo actualizado: ${file}`);
      }
    }
  });
}

// 2. Función para verificar errores de tipos específicos
function fixTypeSpecificErrors() {
  console.log('🔍 Corrigiendo errores de tipos específicos...');

  // Corregir error de Skeleton en dashboard
  const dashboardPath = path.join(__dirname, 'app/(auth)/dashboard/page.tsx');
  if (fs.existsSync(dashboardPath)) {
    let content = fs.readFileSync(dashboardPath, 'utf8');

    // Buscar y corregir el problema del Skeleton
    if (content.includes('width={{ xs: 48, sm: 56 }} height={{ xs: 48, sm: 56 }}')) {
      content = content.replace(
        'width={{ xs: 48, sm: 56 }} height={{ xs: 48, sm: 56 }}',
        'sx={{ width: { xs: 48, sm: 56 }, height: { xs: 48, sm: 56 } }}'
      );
      fs.writeFileSync(dashboardPath, content);
      console.log('  ✅ Corregido error de Skeleton en dashboard');
    }
  }
}

// 3. Función para limpiar código muerto
function cleanupDeadCode() {
  console.log('🧹 Limpiando código muerto...');

  // Buscar y remover comentarios de código muerto
  const files = [
    'app/components/common/OptimizedTable.tsx',
    'app/(auth)/layout.tsx'
  ];

  files.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      let content = fs.readFileSync(filePath, 'utf8');

      // Remover líneas comentadas que contienen código
      content = content.replace(/\/\/.*import.*\n/g, '');
      content = content.replace(/\/\/.*require.*\n/g, '');
      content = content.replace(/\/\/.*const.*\n/g, '');
      content = content.replace(/\/\/.*var.*\n/g, '');
      content = content.replace(/\/\/.*let.*\n/g, '');

      fs.writeFileSync(filePath, content);
      console.log(`  ✅ Código muerto removido de ${file}`);
    }
  });
}

// 4. Función para validar que todo funciona
function validateFixes() {
  console.log('✅ Validando correcciones...');

  try {
    // Ejecutar build para verificar que no hay errores
    const { execSync } = require('child_process');
    console.log('  🔨 Ejecutando build de validación...');

    // Ejecutar build en modo silencioso para verificar errores
    execSync('npm run build', {
      stdio: 'pipe',
      timeout: 30000
    });

    console.log('  ✅ Build exitoso - todos los errores de tipo corregidos');
    return true;

  } catch (error) {
    console.log('  ❌ Aún hay errores de tipo. Revisar manualmente.');
    console.log('  Error:', error.message);
    return false;
  }
}

// 5. Función principal
async function runAllTypeFixes() {
  console.log('🎯 Ejecutando todas las correcciones de errores de tipo...\n');

  try {
    // Ejecutar correcciones en orden
    fixUnusedImports();
    fixTypeSpecificErrors();
    cleanupDeadCode();

    // Validar correcciones
    const isValid = validateFixes();

    if (isValid) {
      console.log('\n🎉 ¡Todas las correcciones de errores de tipo completadas exitosamente!');
      console.log('📋 Resumen de correcciones aplicadas:');
      console.log('   ✅ Imports no utilizados removidos');
      console.log('   ✅ Variables no utilizadas eliminadas');
      console.log('   ✅ Errores de componentes Material-UI corregidos');
      console.log('   ✅ Código muerto limpiado');
      console.log('   ✅ Validación de build exitosa');

      console.log('\n🚀 Próximos pasos recomendados:');
      console.log('   1. Ejecutar: npm run dev');
      console.log('   2. Probar funcionalidades críticas');
      console.log('   3. Ejecutar tests si están disponibles');
      console.log('   4. Hacer commit de los cambios');

    } else {
      console.log('\n❌ Algunas correcciones requieren revisión manual.');
      console.log('🔧 Ejecute el build manualmente para ver errores restantes.');
    }

  } catch (error) {
    console.error('\n💥 Error durante la ejecución de correcciones:', error.message);
    console.log('🔧 Ejecute las correcciones manualmente usando la guía proporcionada.');
  }
}

// Ejecutar script si se llama directamente
if (require.main === module) {
  runAllTypeFixes();
}

module.exports = {
  fixUnusedImports,
  fixTypeSpecificErrors,
  cleanupDeadCode,
  validateFixes,
  runAllTypeFixes
};
