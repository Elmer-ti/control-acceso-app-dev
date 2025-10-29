/**
 * Script para corregir las fechas de visitas sincronizadas desde entradasalida
 * Este script re-sincroniza las fechas usando el enfoque corregido sin conversión UTC
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '../.env.local' });

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Faltan variables de entorno NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

/**
 * Función para parsear fecha sin conversión UTC (igual que la corregida en TypeScript)
 */
function parseEntradasalidaDate(fechaString) {
  try {
    if (!fechaString || typeof fechaString !== 'string') {
      console.warn('⚠️ Fecha inválida:', fechaString);
      const now = new Date();
      return {
        fecha: now.toISOString().split('T')[0],
        hora: now.toTimeString().split(' ')[0].substring(0, 8)
      };
    }

    // Si el string ya está en formato ISO (YYYY-MM-DDTHH:MM:SS)
    if (fechaString.includes('T')) {
      const [fechaParte, horaParte] = fechaString.split('T');
      const fecha = fechaParte; // YYYY-MM-DD
      // Remover información de zona horaria si existe (+ o - al final)
      const horaLimpia = horaParte.split(/[+-]/)[0].split('.')[0]; // HH:MM:SS
      
      return {
        fecha: fecha,
        hora: horaLimpia
      };
    }
    
    // Si no está en formato ISO, intentar crear objeto Date y usar zona horaria local
    const date = new Date(fechaString);
    
    // Validar que la fecha sea válida
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Fecha inválida:', fechaString);
      const now = new Date();
      return {
        fecha: now.toISOString().split('T')[0],
        hora: now.toTimeString().split(' ')[0].substring(0, 8)
      };
    }
    
    // Usar zona horaria local
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    
    return {
      fecha: `${year}-${month}-${day}`,
      hora: `${hours}:${minutes}:${seconds}`
    };
  } catch (error) {
    console.error('❌ Error parseando fecha:', fechaString, error);
    const now = new Date();
    return {
      fecha: now.toISOString().split('T')[0],
      hora: now.toTimeString().split(' ')[0].substring(0, 8)
    };
  }
}

async function corregirFechasVisitas() {
  console.log('🔄 Iniciando corrección de fechas de visitas...\n');

  try {
    // PASO 1: Obtener visitas sincronizadas desde entradasalida
    console.log('📊 Obteniendo visitas sincronizadas...');
    const { data: visitasSincronizadas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, observaciones')
      .ilike('observaciones', '%entradasalida%');

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      throw errorVisitas;
    }

    console.log(`✅ Se encontraron ${visitasSincronizadas?.length || 0} visitas sincronizadas\n`);

    if (!visitasSincronizadas || visitasSincronizadas.length === 0) {
      console.log('ℹ️ No hay visitas sincronizadas para corregir');
      return;
    }

    // PASO 2: Obtener datos originales de entradasalida
    console.log('📊 Obteniendo datos originales de entradasalida...');
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      throw errorEntradasalida;
    }

    console.log(`✅ Se encontraron ${entradasalidaData?.length || 0} registros en entradasalida\n`);

    // PASO 3: Corregir fechas de cada visita
    console.log('🔧 Iniciando corrección de fechas...\n');
    let visitasCorregidas = 0;
    let visitasSinCambios = 0;
    let visitasSinEntradasalida = 0;

    for (const visita of visitasSincronizadas) {
      // Extraer el ID de entradasalida de las observaciones
      const idMatch = visita.observaciones?.match(/ID: (\d+)/);
      if (!idMatch) {
        visitasSinEntradasalida++;
        console.log(`⚠️ Visita ID ${visita.id} - No se pudo extraer ID de entradasalida de observaciones`);
        continue;
      }

      const entradasalidaId = parseInt(idMatch[1]);
      
      // Buscar el registro específico en entradasalida por ID
      const entradaOriginal = entradasalidaData?.find(e => e.id === entradasalidaId);

      if (!entradaOriginal) {
        visitasSinEntradasalida++;
        console.log(`⚠️ Visita ID ${visita.id} - No se encontró registro en entradasalida con ID ${entradasalidaId}`);
        continue;
      }

      // Parsear fecha correctamente
      const { fecha: fechaCorregida, hora: horaCorregida } = parseEntradasalidaDate(entradaOriginal.fecha);

      // Verificar si necesita corrección
      if (visita.fecha_visita === fechaCorregida && visita.hora_entrada === horaCorregida) {
        visitasSinCambios++;
        continue;
      }

      // Actualizar visita con fecha corregida
      const { error: errorUpdate } = await supabase
        .from('visitas')
        .update({
          fecha_visita: fechaCorregida,
          hora_entrada: horaCorregida,
          updated_at: new Date().toISOString()
        })
        .eq('id', visita.id);

      if (errorUpdate) {
        console.error(`❌ Error actualizando visita ID ${visita.id}:`, errorUpdate);
      } else {
        visitasCorregidas++;
        console.log(`✅ Visita ID ${visita.id} corregida:`);
        console.log(`   Antes: ${visita.fecha_visita} ${visita.hora_entrada}`);
        console.log(`   Después: ${fechaCorregida} ${horaCorregida}`);
      }
    }

    // PASO 4: Mostrar resumen
    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMEN DE CORRECCIÓN');
    console.log('='.repeat(60));
    console.log(`Total visitas sincronizadas: ${visitasSincronizadas.length}`);
    console.log(`Visitas corregidas: ${visitasCorregidas}`);
    console.log(`Visitas sin cambios: ${visitasSinCambios}`);
    console.log(`Visitas sin registro en entradasalida: ${visitasSinEntradasalida}`);
    console.log('='.repeat(60));

    if (visitasCorregidas > 0) {
      console.log('\n✅ Corrección completada exitosamente');
    } else {
      console.log('\nℹ️ No se realizaron correcciones (todas las fechas están correctas)');
    }

  } catch (error) {
    console.error('\n❌ Error durante la corrección:', error);
    process.exit(1);
  }
}

// Ejecutar script
console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║   SCRIPT DE CORRECCIÓN DE FECHAS DE VISITAS              ║');
console.log('║   Sistema de Control de Acceso V2                         ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

corregirFechasVisitas()
  .then(() => {
    console.log('\n✅ Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });

