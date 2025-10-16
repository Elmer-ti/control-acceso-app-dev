#!/usr/bin/env node

/**
 * Script simple para corregir todas las variables no utilizadas
 */

const fs = require('fs');

console.log('🔧 Corrigiendo todas las variables no utilizadas...\n');

// Lista de variables comúnmente no utilizadas que deben eliminarse
const unusedVariables = [
  'Tab', 'Menu', 'MenuItem', 'Select', 'FormControl', 'InputLabel',
  'Switch', 'FormControlLabel', 'Tabs', 'List', 'ListItem', 'ListItemText',
  'ListItemIcon', 'ListItemSecondaryAction', 'Checkbox', 'Alert',
  'Skeleton', 'Chip', 'Avatar', 'CircularProgress', 'Dialog',
  'DialogTitle', 'DialogContent', 'DialogActions', 'Tooltip',
  'IconButton', 'InputAdornment', 'TextField', 'Button', 'Card',
  'Paper', 'Table', 'TableBody', 'TableCell', 'TableContainer',
  'TableHead', 'TableRow', 'Typography', 'Box'
];

// Función para procesar un archivo
function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar líneas de importación de @mui/material
  const lines = content.split('\n');
  const newLines = [];
  
  for (const line of lines) {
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
    fs.writeFileSync(filePath, newContent, 'utf8');
    return true;
  }
  
  return false;
}

// Función para buscar archivos
function findFiles(pattern, directory = 'app') {
  const files = [];
  
  function searchDir(dir) {
    try {
      const items = fs.readdirSync(dir);
      
      for (const item of items) {
        const fullPath = `${dir}/${item}`;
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

// Procesar todos los archivos
const tsxFiles = findFiles(/\.tsx?$/);
let fixedCount = 0;

console.log(`🔍 Procesando ${tsxFiles.length} archivos...`);

for (const file of tsxFiles) {
  try {
    if (processFile(file)) {
      console.log(`✅ Corregido: ${file}`);
      fixedCount++;
    }
  } catch (error) {
    console.log(`❌ Error procesando ${file}:`, error.message);
  }
}

console.log(`\n📊 Archivos corregidos: ${fixedCount}`);
console.log('✅ Corrección completada. Ejecuta "npm run build" para verificar.');
