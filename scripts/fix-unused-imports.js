#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Script para corregir imports no utilizados automáticamente\n');

// Función para encontrar archivos TypeScript/JavaScript
function findTsFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
      findTsFiles(filePath, fileList);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      fileList.push(filePath);
    }
  });
  
  return fileList;
}

// Función para analizar y corregir imports no utilizados
function fixUnusedImports(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    let modified = false;
    const newLines = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Detectar imports de Material-UI
      if (line.includes('from \'@mui/material\'') || line.includes('from "@mui/material"')) {
        const importMatch = line.match(/import\s*\{([^}]+)\}\s*from\s*['"]@mui\/material['"]/);
        if (importMatch) {
          const imports = importMatch[1].split(',').map(imp => imp.trim());
          const usedImports = [];
          
          // Verificar cuáles imports se usan en el archivo
          imports.forEach(imp => {
            const cleanImp = imp.replace(/\s+as\s+\w+/, '').trim();
            if (content.includes(cleanImp) && !line.includes(cleanImp + ' as')) {
              usedImports.push(imp);
            }
          });
          
          if (usedImports.length !== imports.length) {
            if (usedImports.length > 0) {
              newLines.push(`import { ${usedImports.join(', ')} } from '@mui/material';`);
            } else {
              // Si no hay imports usados, eliminar la línea
              continue;
            }
            modified = true;
          } else {
            newLines.push(line);
          }
        } else {
          newLines.push(line);
        }
      }
      // Detectar imports de Material-UI Icons
      else if (line.includes('from \'@mui/icons-material\'') || line.includes('from "@mui/icons-material"')) {
        const importMatch = line.match(/import\s*\{([^}]+)\}\s*from\s*['"]@mui\/icons-material['"]/);
        if (importMatch) {
          const imports = importMatch[1].split(',').map(imp => imp.trim());
          const usedImports = [];
          
          imports.forEach(imp => {
            const cleanImp = imp.replace(/\s+as\s+\w+/, '').trim();
            if (content.includes(cleanImp) && !line.includes(cleanImp + ' as')) {
              usedImports.push(imp);
            }
          });
          
          if (usedImports.length !== imports.length) {
            if (usedImports.length > 0) {
              newLines.push(`import { ${usedImports.join(', ')} } from '@mui/icons-material';`);
            } else {
              continue;
            }
            modified = true;
          } else {
            newLines.push(line);
          }
        } else {
          newLines.push(line);
        }
      }
      // Detectar imports de React
      else if (line.includes('from \'react\'') || line.includes('from "react"')) {
        const importMatch = line.match(/import\s*\{([^}]+)\}\s*from\s*['"]react['"]/);
        if (importMatch) {
          const imports = importMatch[1].split(',').map(imp => imp.trim());
          const usedImports = [];
          
          imports.forEach(imp => {
            if (content.includes(imp) && !line.includes(imp + ' as')) {
              usedImports.push(imp);
            }
          });
          
          if (usedImports.length !== imports.length) {
            if (usedImports.length > 0) {
              newLines.push(`import { ${usedImports.join(', ')} } from 'react';`);
            } else {
              continue;
            }
            modified = true;
          } else {
            newLines.push(line);
          }
        } else {
          newLines.push(line);
        }
      }
      else {
        newLines.push(line);
      }
    }
    
    if (modified) {
      fs.writeFileSync(filePath, newLines.join('\n'));
      console.log(`✅ Corregido: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error procesando ${filePath}:`, error.message);
    return false;
  }
}

// Función para remover variables no utilizadas
function fixUnusedVariables(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    let modified = false;
    const newLines = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Detectar variables no utilizadas en destructuring
      const destructuringMatch = line.match(/const\s*\{([^}]+)\}\s*=\s*(\w+)/);
      if (destructuringMatch) {
        const variables = destructuringMatch[1].split(',').map(v => v.trim());
        const source = destructuringMatch[2];
        const usedVariables = [];
        
        variables.forEach(variable => {
          if (content.includes(variable) && !line.includes(variable)) {
            usedVariables.push(variable);
          }
        });
        
        if (usedVariables.length !== variables.length) {
          if (usedVariables.length > 0) {
          } else {
            // Si no hay variables usadas, eliminar la línea
            continue;
          }
          modified = true;
        } else {
          newLines.push(line);
        }
      } else {
        newLines.push(line);
      }
    }
    
    if (modified) {
      fs.writeFileSync(filePath, newLines.join('\n'));
      console.log(`✅ Variables corregidas: ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error procesando variables en ${filePath}:`, error.message);
    return false;
  }
}

// Función principal
async function main() {
  console.log('🔍 Buscando archivos TypeScript/JavaScript...\n');
  
  const appDir = path.join(__dirname, '..', 'app');
  const files = findTsFiles(appDir);
  
  console.log(`📁 Encontrados ${files.length} archivos\n`);
  
  let totalFixed = 0;
  
  for (const file of files) {
    console.log(`🔧 Procesando: ${file}`);
    
    const importsFixed = fixUnusedImports(file);
    const variablesFixed = fixUnusedVariables(file);
    
    if (importsFixed || variablesFixed) {
      totalFixed++;
    }
  }
  
  console.log(`\n✅ Proceso completado. ${totalFixed} archivos modificados.`);
  
  // Verificar que el build funcione
  console.log('\n🔨 Verificando build...');
  try {
    execSync('npm run build', { stdio: 'inherit' });
    console.log('\n🎉 ¡Build exitoso! Todos los errores corregidos.');
  } catch (error) {
    console.log('\n⚠️  Build falló. Ejecutando script nuevamente...');
    // Ejecutar una segunda pasada si es necesario
    for (const file of files) {
      fixUnusedImports(file);
      fixUnusedVariables(file);
    }
    
    try {
      execSync('npm run build', { stdio: 'inherit' });
      console.log('\n🎉 ¡Build exitoso en segunda pasada!');
    } catch (secondError) {
      console.log('\n❌ Aún hay errores. Revisar manualmente.');
    }
  }
}

main().catch(console.error);
