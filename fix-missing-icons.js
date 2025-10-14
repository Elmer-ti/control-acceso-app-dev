#!/usr/bin/env node

/**
 * Script Temporal para Corregir Iconos Faltantes
 * ControlAcceso V2 - Detección y corrección automática de iconos
 */

const fs = require('fs');
const path = require('path');

console.log('🎨 Iniciando corrección automática de iconos faltantes...\n');

// Mapeo de iconos comunes y sus imports
const iconMappings = {
  // Iconos de navegación y UI
  'HomeIcon': 'Home as HomeIcon',
  'PeopleIcon': 'People as PeopleIcon',
  'BookIcon': 'Book as BookIcon',
  'MeetingRoomIcon': 'MeetingRoom as MeetingRoomIcon',
  'AssessmentIcon': 'Assessment as AssessmentIcon',
  'SecurityIcon': 'Security as SecurityIcon',
  'SettingsIcon': 'Settings as SettingsIcon',
  
  // Iconos de estado
  'CheckCircleIcon': 'CheckCircle as CheckCircleIcon',
  'CancelIcon': 'Cancel as CancelIcon',
  'WarningIcon': 'Warning as WarningIcon',
  'ErrorIcon': 'Error as ErrorIcon',
  
  // Iconos de acciones
  'AddIcon': 'Add as AddIcon',
  'EditIcon': 'Edit as EditIcon',
  'DeleteIcon': 'Delete as DeleteIcon',
  'SearchIcon': 'Search as SearchIcon',
  'RefreshIcon': 'Refresh as RefreshIcon',
  'SaveIcon': 'Save as SaveIcon',
  
  // Iconos específicos
  'PersonIcon': 'Person as PersonIcon',
  'PersonOffIcon': 'PersonOff as PersonOffIcon',
  'PhoneIcon': 'Phone as PhoneIcon',
  'EmailIcon': 'Email as EmailIcon',
  'ApartmentIcon': 'Apartment as ApartmentIcon',
  'BlockIcon': 'Block as BlockIcon',
  'ToggleOnIcon': 'ToggleOn as ToggleOnIcon',
  'ToggleOffIcon': 'ToggleOff as ToggleOffIcon',
  'VisibilityIcon': 'Visibility as VisibilityIcon',
  'ExitToAppIcon': 'ExitToApp as ExitToAppIcon',
  'LoginIcon': 'Login as LoginIcon',
  
  // Iconos de reportes
  'FilterIcon': 'FilterList as FilterIcon',
  'PdfIcon': 'PictureAsPdf as PdfIcon',
  'ExcelIcon': 'TableChart as ExcelIcon',
  'TimelineIcon': 'Timeline as TimelineIcon',
  'TrendingUpIcon': 'TrendingUp as TrendingUpIcon',
  
  // Iconos de configuración
  'NotificationsIcon': 'Notifications as NotificationsIcon',
  'StorageIcon': 'Storage as StorageIcon',
  'BackupIcon': 'Backup as BackupIcon',
  'RestoreIcon': 'Restore as RestoreIcon',
  
  // Iconos de eventos
  'EventIcon': 'Event as EventIcon',
  'SecurityIcon': 'Security as SecurityIcon',
  
  // Iconos de layout
  'MenuIcon': 'Menu as MenuIcon',
  'CloseIcon': 'Close as CloseIcon',
  'KeyboardArrowDownIcon': 'KeyboardArrowDown as KeyboardArrowDownIcon'
};

// Función para encontrar iconos faltantes en un archivo
function findMissingIcons(filePath) {
  if (!fs.existsSync(filePath)) return [];
  
  const content = fs.readFileSync(filePath, 'utf8');
  const missingIcons = [];
  
  // Buscar patrones de uso de iconos
  const iconPattern = /<(\w+Icon)\s/g;
  let match;
  
  while ((match = iconPattern.exec(content)) !== null) {
    const iconName = match[1];
    
    // Verificar si el icono está importado
    const importPattern = new RegExp(`import.*${iconName}.*from.*@mui/icons-material`, 'g');
    const isImported = importPattern.test(content);
    
    if (!isImported && iconMappings[iconName]) {
      missingIcons.push({
        iconName,
        importMapping: iconMappings[iconName]
      });
    }
  }
  
  return missingIcons;
}

// Función para corregir imports de iconos
function fixIconImports(filePath, missingIcons) {
  if (missingIcons.length === 0) return false;
  
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  
  // Buscar línea de import existente de @mui/icons-material
  const existingImportPattern = /import\s*{\s*([^}]+)\s*}\s*from\s*['"]@mui\/icons-material['"]/g;
  let match = existingImportPattern.exec(content);
  
  if (match) {
    // Agregar iconos faltantes al import existente
    const existingImports = match[1].split(',').map(imp => imp.trim());
    const newImports = missingIcons.map(icon => icon.importMapping);
    const allImports = [...existingImports, ...newImports];
    
    const newImportLine = `import { ${allImports.join(', ')} } from '@mui/icons-material';`;
    content = content.replace(match[0], newImportLine);
    modified = true;
  } else {
    // Crear nuevo import
    const newImports = missingIcons.map(icon => icon.importMapping);
    const newImportLine = `import { ${newImports.join(', ')} } from '@mui/icons-material';\n`;
    
    // Buscar dónde insertar el import (después de los imports de @mui/material)
    const muiMaterialPattern = /import\s*{\s*[^}]+}\s*from\s*['"]@mui\/material['"];?\s*\n/;
    const muiMatch = muiMaterialPattern.exec(content);
    
    if (muiMatch) {
      const insertPosition = muiMatch.index + muiMatch[0].length;
      content = content.slice(0, insertPosition) + newImportLine + content.slice(insertPosition);
      modified = true;
    }
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content);
    return true;
  }
  
  return false;
}

// Lista de archivos a verificar
const filesToCheck = [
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
  'app/components/common/ErrorBoundary.tsx',
  'app/components/common/LoadDataButton.tsx'
];

// Función principal
function fixAllMissingIcons() {
  let totalFixed = 0;
  let totalIcons = 0;
  
  console.log('🔍 Escaneando archivos en busca de iconos faltantes...\n');
  
  filesToCheck.forEach(file => {
    const filePath = path.join(__dirname, file);
    
    if (fs.existsSync(filePath)) {
      console.log(`📁 Verificando ${file}...`);
      
      const missingIcons = findMissingIcons(filePath);
      
      if (missingIcons.length > 0) {
        console.log(`   ❌ Iconos faltantes encontrados:`);
        missingIcons.forEach(icon => {
          console.log(`      - ${icon.iconName}`);
        });
        
        if (fixIconImports(filePath, missingIcons)) {
          console.log(`   ✅ Iconos agregados correctamente`);
          totalFixed++;
          totalIcons += missingIcons.length;
        } else {
          console.log(`   ❌ Error al agregar iconos`);
        }
      } else {
        console.log(`   ✅ No se encontraron iconos faltantes`);
      }
    } else {
      console.log(`   ⚠️  Archivo no encontrado: ${file}`);
    }
  });
  
  console.log(`\n📊 Resumen de correcciones:`);
  console.log(`   ✅ Archivos corregidos: ${totalFixed}`);
  console.log(`   🎨 Iconos agregados: ${totalIcons}`);
  console.log(`   📁 Archivos verificados: ${filesToCheck.length}`);
  
  if (totalFixed > 0) {
    console.log('\n🎉 ¡Corrección de iconos completada exitosamente!');
    console.log('\n📋 Próximos pasos:');
    console.log('   1. Ejecutar: npm run build');
    console.log('   2. Verificar que no hay errores');
    console.log('   3. Hacer commit y push de los cambios');
  } else {
    console.log('\n✅ No se encontraron iconos faltantes en ningún archivo.');
  }
}

// Ejecutar corrección
fixAllMissingIcons();
