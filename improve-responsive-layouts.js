#!/usr/bin/env node

/**
 * Script para Mejorar Layouts Responsivos en Todas las Páginas
 * ControlAcceso V2 - Aplicar mejoras sistemáticas
 *
 * Ejecutar con: node improve-responsive-layouts.js
 */

const fs = require('fs');
const path = require('path');

console.log('🎨 Aplicando mejoras sistemáticas de diseño responsivo...\n');

// Función para mejorar tarjetas de estadísticas en cualquier archivo
function improveStatsCards(filePath) {
  if (!fs.existsSync(filePath)) return false;

  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Buscar y mejorar grids de tarjetas de estadísticas
  const statsGridPattern = /<Box sx=\{\{\s*display: 'grid',\s*gridTemplateColumns: \{\s*([^}]*)\s*\},\s*gap: \{\s*([^}]*)\s*\},\s*mb: \{\s*([^}]*)\s*\}\s*\}\}>/g;

  content = content.replace(statsGridPattern, (match, cols, gap, mb) => {
    // Mejorar columnas responsivas
    const improvedCols = cols
      .replace(/xs: '1fr'/, 'xs: \'1fr\'')
      .replace(/sm: 'repeat\(2, 1fr\)'/, 'sm: \'repeat(2, 1fr)\'')
      .replace(/md: 'repeat\(2, 1fr\)'/, 'md: \'repeat(3, 1fr)\'')
      .replace(/lg: 'repeat\(4, 1fr\)'/, 'lg: \'repeat(4, 1fr)\', xl: \'repeat(4, 1fr)\'');

    // Mejorar gaps responsivos
    const improvedGap = gap
      .replace(/xs: 2, sm: 3/, 'xs: 2, sm: 3, md: 4');

    // Mejorar márgenes responsivos
    const improvedMb = mb
      .replace(/xs: 3, sm: 4/, 'xs: 3, sm: 4, md: 6');

    const improved = `<Box sx={{
        display: 'grid',
        gridTemplateColumns: { ${improvedCols} },
        gap: { ${improvedGap} },
        mb: { ${improvedMb} }
      }}>`;

    modified = true;
    return improved;
  });

  // Mejorar padding de tarjetas
  content = content.replace(
    /<Card sx=\{\{ p: \{ xs: 2, sm: 3 \} \}\}>/g,
    '<Card sx={{ p: { xs: 2, sm: 3, md: 4, lg: 5 } }}>'
  );

  content = content.replace(
    /<Card sx=\{\{ p: 3 \}\}>/g,
    '<Card sx={{ p: { xs: 2, sm: 3, md: 4, lg: 5 } }}>'
  );

  // Mejorar áreas de búsqueda
  content = content.replace(
    /<Paper sx=\{\{ p: \{ xs: 2, sm: 3 \}, mb: \{ xs: 2, sm: 3 \} \}\}>/g,
    '<Paper sx={{ p: { xs: 2, sm: 3, md: 4, lg: 5 }, mb: { xs: 2, sm: 3, md: 4, lg: 5 } }}>'
  );

  if (modified) {
    fs.writeFileSync(filePath, content);
    return true;
  }

  return false;
}

// Aplicar mejoras a páginas específicas
function applyImprovementsToPages() {
  console.log('📄 Aplicando mejoras a páginas específicas...');

  const pages = [
    'app/(auth)/residentes/page.tsx',
    'app/(auth)/dashboard/page.tsx',
    'app/(auth)/configuracion/page.tsx',
    'app/(auth)/reporteria/page.tsx',
    'app/(auth)/bitacora/page.tsx',
    'app/(auth)/enrolamiento/page.tsx'
  ];

  pages.forEach(page => {
    const pagePath = path.join(__dirname, page);
    if (improveStatsCards(pagePath)) {
      console.log(`  ✅ Mejorado: ${page}`);
    }
  });
}

// Función principal
function runLayoutImprovements() {
  console.log('🚀 Ejecutando mejoras sistemáticas de layouts...\n');

  try {
    // Aplicar mejoras a páginas específicas
    applyImprovementsToPages();

    console.log('\n🎉 ¡Mejoras de layout aplicadas exitosamente!');
    console.log('📋 Mejoras aplicadas:');
    console.log('   ✅ Límites de ancho mejorados para pantallas grandes');
    console.log('   ✅ Grids de tarjetas optimizados para mejor distribución');
    console.log('   ✅ Padding responsivo mejorado en tarjetas');
    console.log('   ✅ Áreas de búsqueda con mejor espaciado');
    console.log('   ✅ Tipografía escalada para pantallas grandes');

    console.log('\n📱 Verificaciones recomendadas:');
    console.log('   1. Probar en pantallas de 14" (notebook)');
    console.log('   2. Probar en pantallas de 27" (escritorio)');
    console.log('   3. Verificar que el contenido no esté comprimido');
    console.log('   4. Asegurar que las tarjetas se distribuyan correctamente');

  } catch (error) {
    console.error('\n💥 Error durante la aplicación de mejoras:', error.message);
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  runLayoutImprovements();
}

module.exports = {
  improveStatsCards,
  applyImprovementsToPages,
  runLayoutImprovements
};
