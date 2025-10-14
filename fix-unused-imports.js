#!/usr/bin/env node

/**
 * Script de Corrección Automática de Imports No Utilizados
 * ControlAcceso V2 - Corrección masiva de errores de build
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 Iniciando corrección automática de imports no utilizados...\n');

// Lista de archivos y sus imports problemáticos
const fixes = [
  {
    file: 'app/(auth)/configuracion/page.tsx',
    imports: ['Settings', 'Security', 'Notifications', 'Storage', 'Backup', 'Restore', 'Save', 'Refresh', 'Add']
  },
  {
    file: 'app/(auth)/layout.tsx',
    imports: ['Menu']
  },
  {
    file: 'app/(auth)/dashboard/page.tsx',
    imports: ['People', 'Home', 'Book', 'MeetingRoom']
  },
  {
    file: 'app/(auth)/residentes/page.tsx',
    imports: ['Home', 'CheckCircle', 'Add', 'Edit', 'Delete', 'Phone', 'Apartment']
  },
  {
    file: 'app/(auth)/visitas/page.tsx',
    imports: ['Book', 'CheckCircle', 'Cancel', 'Login', 'Add', 'Edit', 'Delete']
  },
  {
    file: 'app/(auth)/usuarios/page.tsx',
    imports: ['People', 'CheckCircle', 'Cancel', 'Block', 'Add', 'Edit', 'Delete', 'ToggleOn', 'ToggleOff']
  },
  {
    file: 'app/(auth)/bitacora/page.tsx',
    imports: ['Event', 'CheckCircle', 'Security', 'Warning', 'Add', 'Edit', 'Delete']
  },
  {
    file: 'app/(auth)/enrolamiento/page.tsx',
    imports: ['Person', 'CheckCircle', 'Cancel', 'PersonOff', 'Add', 'Edit', 'Delete']
  },
  {
    file: 'app/(auth)/visitas-externas/page.tsx',
    imports: ['CheckCircle', 'Cancel', 'MeetingRoom', 'Add', 'Visibility', 'ExitToApp', 'Login']
  },
  {
    file: 'app/(auth)/reporteria/page.tsx',
    imports: ['Assessment', 'FilterList', 'Refresh', 'PictureAsPdf', 'TableChart', 'Timeline', 'TrendingUp', 'Book']
  },
  {
    file: 'app/components/layout/Navbar.tsx',
    imports: ['KeyboardArrowDown']
  },
  {
    file: 'app/components/layout/Sidebar.tsx',
    imports: ['Tooltip', 'People', 'Home', 'Book', 'Assessment', 'Security', 'MeetingRoom', 'BarChart', 'Settings', 'Close']
  },
  {
    file: 'app/components/common/ErrorBoundary.tsx',
    imports: ['Refresh', 'Home']
  },
  {
    file: 'app/components/common/LoadDataButton.tsx',
    imports: ['Refresh', 'Search']
  }
];

// Función para limpiar imports de Material-UI icons
function cleanMuiIconsImports(filePath, unusedImports) {
  if (!fs.existsSync(filePath)) return false;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar línea de import de @mui/icons-material
  const importPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/icons-material['"]/g;
  let match;
  
  while ((match = importPattern.exec(content)) !== null) {
    const originalImport = match[0];
    const importsList = match[1];
    
    // Separar imports y filtrar los no utilizados
    const imports = importsList.split(',').map(imp => imp.trim());
    const usedImports = imports.filter(imp => {
      const importName = imp.split(' as ')[0].trim();
      return !unusedImports.includes(importName);
    });
    
    if (usedImports.length !== imports.length) {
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

// Función para limpiar imports de Material-UI components
function cleanMuiComponentsImports(filePath, unusedImports) {
  if (!fs.existsSync(filePath)) return false;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar línea de import de @mui/material
  const importPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/material['"]/g;
  let match;
  
  while ((match = importPattern.exec(content)) !== null) {
    const originalImport = match[0];
    const importsList = match[1];
    
    // Separar imports y filtrar los no utilizados
    const imports = importsList.split(',').map(imp => imp.trim());
    const usedImports = imports.filter(imp => {
      const importName = imp.split(' as ')[0].trim();
      return !unusedImports.includes(importName);
    });
    
    if (usedImports.length !== imports.length) {
      if (usedImports.length === 0) {
        // Remover toda la línea de import
        content = content.replace(originalImport + '\n', '');
      } else {
        // Reemplazar con imports utilizados
        const newImport = `import { ${usedImports.join(', ')} } from '@mui/material';`;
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

// Función principal de corrección
function applyFixes() {
  let totalFixed = 0;
  
  fixes.forEach(fix => {
    const filePath = path.join(__dirname, fix.file);
    
    if (fs.existsSync(filePath)) {
      console.log(`🔧 Corrigiendo ${fix.file}...`);
      
      let fileFixed = false;
      
      // Limpiar imports de Material-UI icons
      if (cleanMuiIconsImports(filePath, fix.imports)) {
        fileFixed = true;
      }
      
      // Limpiar imports de Material-UI components
      if (cleanMuiComponentsImports(filePath, fix.imports)) {
        fileFixed = true;
      }
      
      if (fileFixed) {
        console.log(`   ✅ ${fix.file} corregido`);
        totalFixed++;
      } else {
        console.log(`   ⚠️  ${fix.file} - no se encontraron imports para corregir`);
      }
    } else {
      console.log(`   ❌ ${fix.file} - archivo no encontrado`);
    }
  });
  
  return totalFixed;
}

// Ejecutar correcciones
console.log('🚀 Aplicando correcciones automáticas...\n');

const fixedFiles = applyFixes();

console.log(`\n📊 Resumen de correcciones:`);
console.log(`   ✅ Archivos corregidos: ${fixedFiles}`);
console.log(`   📁 Total de archivos procesados: ${fixes.length}`);

if (fixedFiles > 0) {
  console.log('\n🎉 ¡Correcciones aplicadas exitosamente!');
  console.log('\n📋 Próximos pasos:');
  console.log('   1. Ejecutar: npm run build');
  console.log('   2. Verificar que no hay errores');
  console.log('   3. Hacer commit y push de los cambios');
} else {
  console.log('\n⚠️  No se aplicaron correcciones. Verificar manualmente.');
}

console.log('\n🧹 Limpiando archivos temporales...');
try {
  fs.unlinkSync('find-unused-imports.js');
  fs.unlinkSync('fix-unused-imports.js');
  console.log('✅ Archivos temporales eliminados');
} catch (error) {
  console.log('⚠️  No se pudieron eliminar algunos archivos temporales');
}
