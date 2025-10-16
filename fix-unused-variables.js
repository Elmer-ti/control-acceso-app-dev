#!/usr/bin/env node

/**
 * Script para identificar y corregir todas las variables no utilizadas
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Identificando todas las variables no utilizadas...\n');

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

// Función para analizar y corregir variables no utilizadas
function fixUnusedVariables() {
  console.log('🔍 Analizando variables no utilizadas...');
  
  const tsxFiles = findFiles(/\.tsx?$/);
  let totalFixed = 0;
  
  // Lista de componentes Material-UI que comúnmente no se usan
  const commonlyUnused = [
    'Tab', 'Menu', 'MenuItem', 'Select', 'FormControl', 'InputLabel',
    'Switch', 'FormControlLabel', 'Tabs', 'List', 'ListItem', 'ListItemText',
    'ListItemIcon', 'ListItemSecondaryAction', 'Checkbox', 'Alert',
    'Skeleton', 'Chip', 'Avatar', 'CircularProgress', 'Dialog',
    'DialogTitle', 'DialogContent', 'DialogActions', 'Tooltip',
    'IconButton', 'InputAdornment', 'TextField', 'Button', 'Card',
    'Paper', 'Table', 'TableBody', 'TableCell', 'TableContainer',
    'TableHead', 'TableRow', 'Typography', 'Box'
  ];
  
  for (const file of tsxFiles) {
    let content = readFile(file);
    if (!content) continue;
    
    // Buscar líneas de importación de @mui/material
    const lines = content.split('\n');
    const newLines = [];
    let modified = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.includes('import') && line.includes('from') && line.includes('@mui/material')) {
        // Extraer importaciones
        const importMatch = line.match(/import\s*\{([^}]+)\}\s*from/);
        if (importMatch) {
          const imports = importMatch[1].split(',').map(imp => imp.trim());
          const usedImports = [];
          
          // Verificar si cada importación se usa en el archivo
          for (const imp of imports) {
            const cleanImp = imp.replace(/\s+as\s+\w+/, '').trim();
            
            // Buscar uso del componente en el archivo
            const isUsed = content.includes(`<${cleanImp}`) || 
                          content.includes(`<${cleanImp} `) || 
                          content.includes(`</${cleanImp}>`) ||
                          content.includes(`${cleanImp}(`) ||
                          content.includes(`use${cleanImp}`) ||
                          content.includes(`{${cleanImp}}`) ||
                          content.includes(`[${cleanImp}]`) ||
                          content.includes(`.${cleanImp}`) ||
                          content.includes(`"${cleanImp}"`) ||
                          content.includes(`'${cleanImp}'`);
            
            if (isUsed) {
              usedImports.push(imp);
            }
          }
          
          if (usedImports.length !== imports.length) {
            if (usedImports.length > 0) {
              const newLine = line.replace(/\{[^}]+\}/, `{${usedImports.join(', ')}}`);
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
      if (writeFile(file, newContent)) {
        console.log(`✅ Variables no utilizadas eliminadas: ${file}`);
        totalFixed++;
      }
    }
  }
  
  console.log(`📊 Archivos corregidos: ${totalFixed}\n`);
  return totalFixed;
}

// Función para ejecutar build y capturar errores
function runBuildAndCaptureErrors() {
  console.log('🔍 Ejecutando build para capturar errores...');
  
  try {
    const output = execSync('npm run build 2>&1', { encoding: 'utf8' });
    console.log('✅ Build exitoso!');
    return { success: true, errors: [] };
  } catch (error) {
    const output = error.stdout || error.stderr || '';
    const errors = [];
    
    // Extraer errores de variables no utilizadas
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

// Función principal
async function main() {
  try {
    console.log('🚀 Iniciando corrección de variables no utilizadas...\n');
    
    // Primera pasada: corrección automática
    const fixedCount = fixUnusedVariables();
    
    if (fixedCount > 0) {
      console.log('🔄 Ejecutando build para verificar correcciones...\n');
      
      // Ejecutar build para verificar
      const result = runBuildAndCaptureErrors();
      
      if (result.success) {
        console.log('🎉 ¡Build exitoso! Todas las variables no utilizadas han sido corregidas.');
      } else {
        console.log('⚠️  Aún hay errores. Errores restantes:');
        for (const error of result.errors) {
          console.log(`   - ${error.file}:${error.line}:${error.column} - Variable '${error.variable}' no utilizada`);
        }
        console.log('\n💡 Ejecuta "npm run build" manualmente para ver todos los errores.');
      }
    } else {
      console.log('ℹ️  No se encontraron variables no utilizadas para corregir.');
    }
    
  } catch (error) {
    console.error('❌ Error durante la corrección:', error.message);
    process.exit(1);
  }
}

// Ejecutar script
main();
