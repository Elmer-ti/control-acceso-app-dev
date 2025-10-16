#!/usr/bin/env node

/**
 * Script temporal para corregir errores de variables no utilizadas
 * Detecta y elimina importaciones no utilizadas automáticamente
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Corrigiendo errores de variables no utilizadas...\n');

// Función para leer archivo
function readFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    return null;
  }
}

// Función para escribir archivo
function writeFile(filePath, content) {
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  } catch (error) {
    return false;
  }
}

// Función para buscar archivos
function findFiles(pattern, directory = 'app') {
  const files = [];
  
  function searchDir(dir) {
    try {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          searchDir(fullPath);
        } else if (stat.isFile() && item.match(pattern)) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // Ignorar errores
    }
  }
  
  searchDir(directory);
  return files;
}

// Función para ejecutar build y capturar errores específicos
function captureUnusedVariableErrors() {
  console.log('🔍 Ejecutando build para capturar errores de variables no utilizadas...');
  
  try {
    const output = execSync('npm run build 2>&1', { encoding: 'utf8' });
    return { success: true, errors: [] };
  } catch (error) {
    const output = error.stdout || error.stderr || '';
    const errors = [];
    
    // Extraer errores específicos de variables no utilizadas
    const errorLines = output.split('\n');
    for (const line of errorLines) {
      if (line.includes('is declared but its value is never read')) {
        const match = line.match(/\.\/(.+):(\d+):(\d+)/);
        if (match) {
          const file = match[1];
          const lineNum = parseInt(match[2]);
          const colNum = parseInt(match[3]);
          
          // Extraer nombre de la variable
          const variableMatch = line.match(/'([^']+)' is declared but its value is never read/);
          if (variableMatch) {
            errors.push({
              file: file,
              line: lineNum,
              column: colNum,
              variable: variableMatch[1]
            });
          }
        }
      }
    }
    
    return { success: false, errors: errors };
  }
}

// Función para corregir errores específicos
function fixSpecificErrors(errors) {
  console.log('🔧 Corrigiendo errores específicos...');
  
  let fixedCount = 0;
  
  for (const error of errors) {
    const filePath = error.file;
    const variable = error.variable;
    
    let content = readFile(filePath);
    if (!content) continue;
    
    const lines = content.split('\n');
    const newLines = [];
    let modified = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Buscar líneas de importación de @mui/material
      if (line.includes('import') && line.includes('from') && line.includes('@mui/material')) {
        // Extraer importaciones
        const importMatch = line.match(/import\s*\{([^}]+)\}\s*from/);
        if (importMatch) {
          const imports = importMatch[1].split(',').map(imp => imp.trim());
          const filteredImports = imports.filter(imp => {
            const cleanImp = imp.replace(/\s+as\s+\w+/, '').trim();
            return cleanImp !== variable;
          });
          
          if (filteredImports.length !== imports.length) {
            if (filteredImports.length > 0) {
              const newLine = line.replace(/\{[^}]+\}/, `{${filteredImports.join(', ')}}`);
              newLines.push(newLine);
            } else {
              // Si no hay importaciones válidas, eliminar la línea
              continue;
            }
            modified = true;
          } else {
            newLines.push(line);
          }
        } else {
          newLines.push(line);
        }
      } else {
        newLines.push(line);
      }
    }
    
    if (modified) {
      const newContent = newLines.join('\n');
      if (writeFile(filePath, newContent)) {
        console.log(`✅ Variable '${variable}' eliminada de ${filePath}`);
        fixedCount++;
      }
    }
  }
  
  console.log(`📊 Errores corregidos: ${fixedCount}\n`);
  return fixedCount;
}

// Función para limpiar archivos con problemas de sintaxis
function cleanSyntaxIssues() {
  console.log('🔍 Limpiando problemas de sintaxis...');
  
  const tsxFiles = findFiles(/\.tsx?$/);
  let fixedCount = 0;
  
  for (const file of tsxFiles) {
    let content = readFile(file);
    if (!content) continue;
    
    let modified = false;
    
    // Limpiar líneas vacías con solo punto y coma
    const originalContent = content;
    content = content.replace(/^\s*;\s*$/gm, '');
    
    // Limpiar importaciones mal formateadas
    content = content.replace(/import\s*;\s*/g, '');
    
    // Limpiar líneas con solo espacios y punto y coma
    content = content.replace(/^\s*;\s*$/gm, '');
    
    // Limpiar líneas vacías múltiples
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    // Limpiar importaciones vacías
    content = content.replace(/import\s*\{\s*\}\s*from\s*'@mui\/material';/g, '');
    
    if (content !== originalContent) {
      if (writeFile(file, content)) {
        console.log(`✅ Sintaxis limpiada: ${file}`);
        fixedCount++;
      }
    }
  }
  
  console.log(`📊 Archivos con sintaxis limpiada: ${fixedCount}\n`);
}

// Función principal
async function main() {
  try {
    console.log('🚀 Iniciando corrección de variables no utilizadas...\n');
    
    let iteration = 1;
    let totalFixed = 0;
    
    while (iteration <= 10) { // Máximo 10 iteraciones
      console.log(`🔄 Iteración ${iteration}...`);
      
      // Capturar errores
      const result = captureUnusedVariableErrors();
      
      if (result.success) {
        console.log('🎉 ¡Build exitoso! Todas las variables no utilizadas han sido corregidas.');
        break;
      }
      
      if (result.errors.length === 0) {
        console.log('ℹ️  No se encontraron errores de variables no utilizadas.');
        break;
      }
      
      console.log(`📋 Encontrados ${result.errors.length} errores de variables no utilizadas:`);
      for (const error of result.errors) {
        console.log(`   - ${error.file}:${error.line}:${error.column} - Variable '${error.variable}' no utilizada`);
      }
      
      // Corregir errores
      const fixed = fixSpecificErrors(result.errors);
      totalFixed += fixed;
      
      if (fixed === 0) {
        console.log('⚠️  No se pudieron corregir más errores automáticamente.');
        break;
      }
      
      iteration++;
    }
    
    // Limpiar problemas de sintaxis
    cleanSyntaxIssues();
    
    console.log(`✅ Corrección completada. Total de errores corregidos: ${totalFixed}`);
    
    // Verificar resultado final
    console.log('\n🔍 Verificando resultado final...');
    const finalResult = captureUnusedVariableErrors();
    
    if (finalResult.success) {
      console.log('🎉 ¡Build exitoso! Todos los errores han sido corregidos.');
    } else {
      console.log('⚠️  Aún hay errores restantes. Ejecuta "npm run build" para ver los detalles.');
    }
    
  } catch (error) {
    console.error('❌ Error durante la corrección:', error.message);
    process.exit(1);
  }
}

// Ejecutar script
main();
