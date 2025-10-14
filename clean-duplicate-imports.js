#!/usr/bin/env node

/**
 * Script de Limpieza de Imports Duplicados y Malformados
 * ControlAcceso V2 - Corrección de imports problemáticos
 */

const fs = require('fs');
const path = require('path');

console.log('🧹 Iniciando limpieza de imports duplicados y malformados...\n');

// Función para limpiar imports duplicados y malformados
function cleanImports(filePath) {
  if (!fs.existsSync(filePath)) return false;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar línea de import de @mui/icons-material
  const importPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/icons-material['"]/g;
  let match;
  
  while ((match = importPattern.exec(content)) !== null) {
    const originalImport = match[0];
    const importsList = match[1];
    
    // Limpiar imports: remover duplicados, comas extra, espacios
    const imports = importsList
      .split(',')
      .map(imp => imp.trim())
      .filter(imp => imp && imp !== '') // Remover elementos vacíos
      .filter((imp, index, array) => array.indexOf(imp) === index); // Remover duplicados
    
    if (imports.length > 0) {
      const cleanImport = `import { ${imports.join(', ')} } from '@mui/icons-material';`;
      content = content.replace(originalImport, cleanImport);
      modified = true;
    } else {
      // Si no hay imports válidos, remover la línea
      content = content.replace(originalImport + '\n', '');
      modified = true;
    }
  }
  
  // Limpiar imports de @mui/material duplicados
  const muiMaterialPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/material['"]/g;
  let muiMatch;
  
  while ((muiMatch = muiMaterialPattern.exec(content)) !== null) {
    const originalImport = muiMatch[0];
    const importsList = muiMatch[1];
    
    // Limpiar imports de Material-UI
    const imports = importsList
      .split(',')
      .map(imp => imp.trim())
      .filter(imp => imp && imp !== '')
      .filter((imp, index, array) => array.indexOf(imp) === index);
    
    if (imports.length > 0) {
      const cleanImport = `import { ${imports.join(', ')} } from '@mui/material';`;
      content = content.replace(originalImport, cleanImport);
      modified = true;
    }
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content);
    return true;
  }
  
  return false;
}

// Lista de archivos a limpiar
const filesToClean = [
  'app/(auth)/bitacora/page.tsx',
  'app/(auth)/configuracion/page.tsx',
  'app/(auth)/dashboard/page.tsx',
  'app/(auth)/enrolamiento/page.tsx',
  'app/(auth)/reporteria/page.tsx',
  'app/(auth)/residentes/page.tsx',
  'app/(auth)/usuarios/page.tsx',
  'app/(auth)/visitas/page.tsx',
  'app/(auth)/visitas-externas/page.tsx',
  'app/components/layout/Navbar.tsx',
  'app/components/layout/Sidebar.tsx',
  'app/components/common/ErrorBoundary.tsx'
];

// Función principal
function cleanAllFiles() {
  let totalCleaned = 0;
  
  console.log('🔍 Limpiando archivos con imports problemáticos...\n');
  
  filesToClean.forEach(file => {
    const filePath = path.join(__dirname, file);
    
    if (fs.existsSync(filePath)) {
      console.log(`🧹 Limpiando ${file}...`);
      
      if (cleanImports(filePath)) {
        console.log(`   ✅ ${file} limpiado correctamente`);
        totalCleaned++;
      } else {
        console.log(`   ✅ ${file} - no requiere limpieza`);
      }
    } else {
      console.log(`   ❌ Archivo no encontrado: ${file}`);
    }
  });
  
  console.log(`\n📊 Resumen de limpieza:`);
  console.log(`   ✅ Archivos limpiados: ${totalCleaned}`);
  console.log(`   📁 Archivos procesados: ${filesToClean.length}`);
  
  if (totalCleaned > 0) {
    console.log('\n🎉 ¡Limpieza de imports completada exitosamente!');
    console.log('\n📋 Próximos pasos:');
    console.log('   1. Ejecutar: npm run build');
    console.log('   2. Verificar que no hay errores');
    console.log('   3. Hacer commit y push de los cambios');
  } else {
    console.log('\n✅ No se encontraron imports problemáticos.');
  }
}

// Ejecutar limpieza
cleanAllFiles();
