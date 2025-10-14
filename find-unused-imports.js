#!/usr/bin/env node

/**
 * Script Temporal para Encontrar Imports y Variables No Utilizadas
 * ControlAcceso V2 - Detección automática de errores de build
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Buscando imports y variables no utilizadas...\n');

// Función para buscar imports no utilizados
function findUnusedImports(filePath) {
  if (!fs.existsSync(filePath)) return [];
  
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const issues = [];
  
  // Buscar imports de React hooks
  const reactHookPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]react['"]/g;
  let match;
  
  while ((match = reactHookPattern.exec(content)) !== null) {
    const imports = match[1].split(',').map(imp => imp.trim().split(' as ')[0]);
    
    imports.forEach(importName => {
      if (importName && importName !== 'React') {
        // Buscar si se usa en el archivo (excluyendo la línea del import)
        const remainingContent = content.replace(match[0], '');
        const usagePattern = new RegExp(`\\b${importName}\\b`, 'g');
        const usageMatches = remainingContent.match(usagePattern);
        
        if (!usageMatches || usageMatches.length === 0) {
          const lineNumber = content.substring(0, match.index).split('\n').length;
          issues.push({
            type: 'unused-import',
            import: importName,
            line: lineNumber,
            file: filePath
          });
        }
      }
    });
  }
  
  // Buscar imports de Material-UI
  const muiPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/material['"]/g;
  
  while ((match = muiPattern.exec(content)) !== null) {
    const imports = match[1].split(',').map(imp => imp.trim().split(' as ')[0]);
    
    imports.forEach(importName => {
      if (importName) {
        const remainingContent = content.replace(match[0], '');
        const usagePattern = new RegExp(`\\b${importName}\\b`, 'g');
        const usageMatches = remainingContent.match(usagePattern);
        
        if (!usageMatches || usageMatches.length === 0) {
          const lineNumber = content.substring(0, match.index).split('\n').length;
          issues.push({
            type: 'unused-import',
            import: importName,
            line: lineNumber,
            file: filePath
          });
        }
      }
    });
  }
  
  // Buscar imports de Material-UI icons
  const muiIconsPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/icons-material['"]/g;
  
  while ((match = muiIconsPattern.exec(content)) !== null) {
    const imports = match[1].split(',').map(imp => imp.trim().split(' as ')[0]);
    
    imports.forEach(importName => {
      if (importName) {
        const remainingContent = content.replace(match[0], '');
        const usagePattern = new RegExp(`\\b${importName}\\b`, 'g');
        const usageMatches = remainingContent.match(usagePattern);
        
        if (!usageMatches || usageMatches.length === 0) {
          const lineNumber = content.substring(0, match.index).split('\n').length;
          issues.push({
            type: 'unused-import',
            import: importName,
            line: lineNumber,
            file: filePath
          });
        }
      }
    });
  }
  
  return issues;
}

// Función para buscar variables no utilizadas
function findUnusedVariables(filePath) {
  if (!fs.existsSync(filePath)) return [];
  
  const content = fs.readFileSync(filePath, 'utf8');
  const issues = [];
  
  // Buscar useState no utilizados
  const useStatePattern = /const\s*\[\s*([^,]+),\s*set[A-Z][^,]*\s*\]\s*=\s*useState/g;
  let match;
  
  while ((match = useStatePattern.exec(content)) !== null) {
    const varName = match[1].trim();
    const setterName = match[0].match(/set[A-Z][^,]*/)[0];
    
    // Buscar si se usa la variable
    const remainingContent = content.replace(match[0], '');
    const varUsage = new RegExp(`\\b${varName}\\b`, 'g');
    const setterUsage = new RegExp(`\\b${setterName}\\b`, 'g');
    
    const varMatches = remainingContent.match(varUsage);
    const setterMatches = remainingContent.match(setterUsage);
    
    if ((!varMatches || varMatches.length === 0) && (!setterMatches || setterMatches.length === 0)) {
      const lineNumber = content.substring(0, match.index).split('\n').length;
      issues.push({
        type: 'unused-variable',
        variable: varName,
        line: lineNumber,
        file: filePath
      });
    }
  }
  
  // Buscar funciones no utilizadas
  const functionPattern = /const\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*\(/g;
  
  while ((match = functionPattern.exec(content)) !== null) {
    const funcName = match[1];
    
    // Buscar si se usa la función
    const remainingContent = content.replace(match[0], '');
    const funcUsage = new RegExp(`\\b${funcName}\\b`, 'g');
    const usageMatches = remainingContent.match(funcUsage);
    
    if (!usageMatches || usageMatches.length === 0) {
      const lineNumber = content.substring(0, match.index).split('\n').length;
      issues.push({
        type: 'unused-function',
        function: funcName,
        line: lineNumber,
        file: filePath
      });
    }
  }
  
  return issues;
}

// Función para escanear todos los archivos
function scanAllFiles() {
  const filesToCheck = [
    'app/(auth)/configuracion/page.tsx',
    'app/(auth)/layout.tsx',
    'app/(auth)/dashboard/page.tsx',
    'app/(auth)/residentes/page.tsx',
    'app/(auth)/visitas/page.tsx',
    'app/(auth)/usuarios/page.tsx',
    'app/(auth)/bitacora/page.tsx',
    'app/(auth)/enrolamiento/page.tsx',
    'app/(auth)/visitas-externas/page.tsx',
    'app/(auth)/reporteria/page.tsx',
    'app/components/layout/Navbar.tsx',
    'app/components/layout/Sidebar.tsx',
    'app/components/common/ResponsiveTest.tsx',
    'app/components/common/OptimizedTable.tsx',
    'app/components/common/LazyPage.tsx',
    'app/components/common/ErrorBoundary.tsx',
    'app/components/common/PageLoader.tsx',
    'app/components/common/TableSkeleton.tsx',
    'app/components/common/LoadDataButton.tsx',
    'app/components/dashboard/HeatMap.tsx'
  ];
  
  const allIssues = [];
  
  filesToCheck.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      const importIssues = findUnusedImports(filePath);
      const variableIssues = findUnusedVariables(filePath);
      
      allIssues.push(...importIssues, ...variableIssues);
    }
  });
  
  return allIssues;
}

// Función principal
function runScan() {
  console.log('🔍 Escaneando archivos en busca de imports y variables no utilizadas...\n');
  
  const issues = scanAllFiles();
  
  if (issues.length === 0) {
    console.log('✅ No se encontraron imports o variables no utilizadas.');
    return;
  }
  
  console.log(`❌ Se encontraron ${issues.length} problemas:\n`);
  
  // Agrupar por archivo
  const issuesByFile = {};
  issues.forEach(issue => {
    if (!issuesByFile[issue.file]) {
      issuesByFile[issue.file] = [];
    }
    issuesByFile[issue.file].push(issue);
  });
  
  // Mostrar problemas por archivo
  Object.keys(issuesByFile).forEach(file => {
    console.log(`📁 ${file}:`);
    issuesByFile[file].forEach(issue => {
      if (issue.type === 'unused-import') {
        console.log(`   ❌ Línea ${issue.line}: Import '${issue.import}' no utilizado`);
      } else if (issue.type === 'unused-variable') {
        console.log(`   ❌ Línea ${issue.line}: Variable '${issue.variable}' no utilizada`);
      } else if (issue.type === 'unused-function') {
        console.log(`   ❌ Línea ${issue.line}: Función '${issue.function}' no utilizada`);
      }
    });
    console.log('');
  });
  
  console.log('🔧 Recomendaciones:');
  console.log('   1. Remover imports no utilizados');
  console.log('   2. Remover variables no utilizadas');
  console.log('   3. Remover funciones no utilizadas');
  console.log('   4. Ejecutar npm run build para verificar');
}

// Ejecutar escaneo
runScan();
