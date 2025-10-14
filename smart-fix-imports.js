#!/usr/bin/env node

/**
 * Script Inteligente para Corregir Solo Imports Realmente No Utilizados
 * ControlAcceso V2 - Corrección selectiva de errores
 */

const fs = require('fs');
const path = require('path');

console.log('🧠 Aplicando corrección inteligente de imports...\n');

// Función para verificar si un import se usa realmente
function isImportUsed(content, importName) {
  // Remover la línea del import para evitar falsos positivos
  const withoutImportLine = content.replace(/import\s*{[^}]*}\s*from\s*['"]@mui\/icons-material['"];?\s*\n?/g, '');
  
  // Buscar el uso del import
  const usagePattern = new RegExp(`\\b${importName}\\b`, 'g');
  const matches = withoutImportLine.match(usagePattern);
  
  return matches && matches.length > 0;
}

// Función para limpiar imports de manera inteligente
function smartCleanImports(filePath) {
  if (!fs.existsSync(filePath)) return false;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar línea de import de @mui/icons-material
  const importPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/icons-material['"]/g;
  let match;
  
  while ((match = importPattern.exec(content)) !== null) {
    const originalImport = match[0];
    const importsList = match[1];
    
    // Separar imports
    const imports = importsList.split(',').map(imp => imp.trim());
    const usedImports = [];
    const unusedImports = [];
    
    imports.forEach(imp => {
      const importName = imp.split(' as ')[0].trim();
      if (isImportUsed(content, importName)) {
        usedImports.push(imp);
      } else {
        unusedImports.push(importName);
      }
    });
    
    if (unusedImports.length > 0) {
      console.log(`   📁 ${filePath}:`);
      unusedImports.forEach(unused => {
        console.log(`      ❌ Removiendo: ${unused}`);
      });
      
      if (usedImports.length === 0) {
        // Remover toda la línea de import
        content = content.replace(originalImport + '\n', '');
      } else {
        // Reemplazar con imports utilizados
        const newImport = `import { ${usedImports.join(', ')} } from '@mui/icons-material';`;
        content = content.replace(originalImport, newImport);
      }
      modified = true;
    }
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content);
    return true;
  }
  
  return false;
}

// Lista de archivos a procesar
const filesToProcess = [
  'app/(auth)/residentes/page.tsx',
  'app/(auth)/visitas/page.tsx',
  'app/(auth)/usuarios/page.tsx',
  'app/(auth)/enrolamiento/page.tsx',
  'app/(auth)/visitas-externas/page.tsx',
  'app/(auth)/reporteria/page.tsx',
  'app/components/layout/Navbar.tsx',
  'app/components/layout/Sidebar.tsx',
  'app/components/common/ErrorBoundary.tsx',
  'app/components/common/LoadDataButton.tsx'
];

// Procesar archivos
let totalFixed = 0;

filesToProcess.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`🔧 Procesando ${file}...`);
    if (smartCleanImports(filePath)) {
      totalFixed++;
      console.log(`   ✅ ${file} corregido`);
    } else {
      console.log(`   ✅ ${file} - no requiere corrección`);
    }
  } else {
    console.log(`   ❌ ${file} - archivo no encontrado`);
  }
});

console.log(`\n📊 Resumen:`);
console.log(`   ✅ Archivos procesados: ${filesToProcess.length}`);
console.log(`   🔧 Archivos corregidos: ${totalFixed}`);

console.log('\n🎉 ¡Corrección inteligente completada!');
console.log('\n📋 Próximos pasos:');
console.log('   1. Ejecutar: npm run build');
console.log('   2. Verificar que no hay errores');
console.log('   3. Hacer commit y push de los cambios');
