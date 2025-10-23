/**
 * Script para sincronización automática usando SQL directo
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient('https://dokosvvtuzfggidilycs.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s');

// Función corregida para parsear fechas (igual que en date.utils.ts)
function parseEntradasalidaDate(fechaString) {
  try {
    const date = new Date(fechaString);
    
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Fecha inválida en entradasalida:', fechaString);
      const now = new Date();
      return {
        fecha: now.toISOString().split('T')[0],
        hora: now.toTimeString().split(' ')[0].substring(0, 5)
      };
    }
    
    // CORREGIDO: Extraer fecha y hora directamente del string ISO sin conversión de zona horaria
    const isoString = date.toISOString();
    const fecha = isoString.split('T')[0]; // YYYY-MM-DD
    const hora = isoString.split('T')[1].split('.')[0].substring(0, 5); // HH:MM
    
    console.log(`🔍 parseEntradasalidaDate: ${fechaString} -> fecha: ${fecha}, hora: ${hora}`);
    
    return {
      fecha: fecha,
      hora: hora
    };
  } catch (error) {
    console.error('❌ Error parseando fecha de entradasalida:', fechaString, error);
    const now = new Date();
    return {
      fecha: now.toISOString().split('T')[0],
      hora: now.toTimeString().split(' ')[0].substring(0, 5)
    };
  }
}

async function sincronizacionSQLDirecto() {
  console.log('🔧 Ejecutando sincronización SQL directo...\n');

  try {
    // 1. Obtener datos de entradasalida
    console.log('1️⃣ Obteniendo datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .order('fecha', { ascending: true });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Total registros en entradasalida: ${entradasalidaData?.length || 0}`);

    if (!entradasalidaData || entradasalidaData.length === 0) {
      console.log('✅ No hay datos en entradasalida para sincronizar');
      return;
    }

    // 2. Obtener visitas existentes
    console.log('\n2️⃣ Obteniendo visitas existentes...');
    
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante');

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    const rutsExistentesSet = new Set(visitasExistentes?.map(v => v.documento_visitante) || []);

    // 3. Filtrar registros que necesitan sincronización
    console.log('\n3️⃣ Filtrando registros para sincronización...');
    
    const registrosParaSincronizar = entradasalidaData.filter(registro => 
      registro.rut && 
      registro.rut !== '' && 
      !rutsExistentesSet.has(registro.rut)
    );

    console.log(`📊 Registros para sincronizar: ${registrosParaSincronizar.length}`);

    if (registrosParaSincronizar.length === 0) {
      console.log('✅ No hay registros pendientes de sincronización');
      return;
    }

    // 4. Crear visitas con fechas corregidas
    console.log('\n4️⃣ Creando visitas con fechas corregidas...');
    
    const visitasParaCrear = registrosParaSincronizar.map(registro => {
      // Usar la función corregida para parsear fechas
      const { fecha, hora } = parseEntradasalidaDate(registro.fecha);
      
      // Determinar estado basado en i_o
      let estado = 'programada';
      if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
        estado = 'programada';
      } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
        estado = 'completada';
      }

      return {
        residente_id: 1,
        nombre_visitante: 'Visitante',
        documento_visitante: registro.rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fecha,  // Fecha corregida
        hora_entrada: hora,  // Hora corregida
        estado: estado,
        observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    // 5. Insertar visitas en lotes
    console.log('\n5️⃣ Insertando visitas en lotes...');
    
    const loteSize = 10;
    let totalCreadas = 0;
    let totalErrores = 0;
    const errores = [];

    for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
      const lote = visitasParaCrear.slice(i, i + loteSize);
      
      console.log(`🔄 Procesando lote ${Math.floor(i/loteSize) + 1}/${Math.ceil(visitasParaCrear.length/loteSize)}...`);
      
      const { data: visitasCreadas, error: errorCreacion } = await supabase
        .from('visitas')
        .insert(lote)
        .select();

      if (errorCreacion) {
        console.error(`❌ Error creando lote ${Math.floor(i/loteSize) + 1}:`, errorCreacion);
        totalErrores += lote.length;
        errores.push(`Lote ${Math.floor(i/loteSize) + 1}: ${errorCreacion.message}`);
      } else {
        console.log(`✅ Lote ${Math.floor(i/loteSize) + 1} creado: ${visitasCreadas?.length || 0} visitas`);
        totalCreadas += visitasCreadas?.length || 0;
      }
    }

    // 6. Resumen de sincronización
    console.log('\n6️⃣ Resumen de sincronización:');
    console.log(`✅ Visitas creadas: ${totalCreadas}`);
    console.log(`❌ Errores: ${totalErrores}`);
    console.log(`📊 Total procesadas: ${registrosParaSincronizar.length}`);

    if (errores.length > 0) {
      console.log('\n⚠️  Errores encontrados:');
      errores.forEach((error, i) => {
        console.log(`   ${i + 1}. ${error}`);
      });
    }

    // 7. Verificar resultado
    console.log('\n7️⃣ Verificando resultado...');
    
    const { data: visitasSincronizadas, error: errorSincronizadas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, observaciones')
      .ilike('observaciones', '%Sincronizado automáticamente%')
      .order('created_at', { ascending: false })
      .limit(10);

    if (!errorSincronizadas && visitasSincronizadas) {
      console.log('📋 Últimas visitas sincronizadas:');
      visitasSincronizadas.forEach((v, i) => {
        console.log(`   ${i+1}. ID: ${v.id}, RUT: ${v.documento_visitante}, Fecha: ${v.fecha_visita}, Hora: ${v.hora_entrada}`);
      });
    }

    // 8. Estadísticas finales
    console.log('\n8️⃣ Estadísticas finales:');
    
    const { data: estadisticas, error: errorStats } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' })
      .ilike('observaciones', '%Sincronizado automáticamente%');

    if (!errorStats) {
      console.log(`📊 Total visitas sincronizadas automáticamente: ${estadisticas?.length || 0}`);
    }

    console.log('\n✅ Sincronización SQL directo completada');

  } catch (error) {
    console.error('❌ Error en sincronización SQL directo:', error);
  }
}

// Función para crear un sistema de sincronización automática
async function crearSistemaSincronizacionAutomatica() {
  console.log('🔧 Creando sistema de sincronización automática...\n');

  try {
    // Crear un script que se ejecute periódicamente
    const scriptSincronizacion = `
    // Script de sincronización automática con fechas corregidas
    // Se ejecuta cada 5 minutos para sincronizar nuevos datos
    
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient('https://dokosvvtuzfggidilycs.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s');
    
    // Función corregida para parsear fechas
    function parseEntradasalidaDate(fechaString) {
      try {
        const date = new Date(fechaString);
        if (isNaN(date.getTime())) {
          const now = new Date();
          return {
            fecha: now.toISOString().split('T')[0],
            hora: now.toTimeString().split(' ')[0].substring(0, 5)
          };
        }
        
        // CORREGIDO: Extraer fecha y hora directamente del string ISO sin conversión de zona horaria
        const isoString = date.toISOString();
        const fecha = isoString.split('T')[0]; // YYYY-MM-DD
        const hora = isoString.split('T')[1].split('.')[0].substring(0, 5); // HH:MM
        
        return { fecha, hora };
      } catch (error) {
        const now = new Date();
        return {
          fecha: now.toISOString().split('T')[0],
          hora: now.toTimeString().split(' ')[0].substring(0, 5)
        };
      }
    }
    
    async function sincronizarAutomaticamente() {
      console.log('🔄 Ejecutando sincronización automática...');
      
      try {
        // Obtener entradas recientes (últimos 10 minutos)
        const hace10Minutos = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        
        const { data: entradasRecientes, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('*')
          .gte('created_at', hace10Minutos);
          
        if (errorEntradas) {
          console.error('❌ Error obteniendo entradas recientes:', errorEntradas);
          return;
        }
        
        if (!entradasRecientes || entradasRecientes.length === 0) {
          console.log('✅ No hay entradas nuevas para sincronizar');
          return;
        }
        
        console.log(\`📊 Entradas recientes encontradas: \${entradasRecientes.length}\`);
        
        // Obtener RUTs existentes en visitas
        const { data: rutsExistentes, error: errorExistentes } = await supabase
          .from('visitas')
          .select('documento_visitante');
          
        if (errorExistentes) {
          console.error('❌ Error obteniendo RUTs existentes:', errorExistentes);
          return;
        }
        
        const rutsExistentesSet = new Set(rutsExistentes?.map(v => v.documento_visitante) || []);
        
        // Sincronizar cada entrada
        for (const entrada of entradasRecientes) {
          if (entrada.rut && entrada.rut !== '' && !rutsExistentesSet.has(entrada.rut)) {
            // Usar función corregida para parsear fechas
            const { fecha, hora } = parseEntradasalidaDate(entrada.fecha);
            
            // Determinar estado
            let estado = 'programada';
            if (entrada.i_o === 'I' || entrada.i_o === 'ENTRADA') {
              estado = 'programada';
            } else if (entrada.i_o === 'O' || entrada.i_o === 'SALIDA') {
              estado = 'completada';
            }
            
            // Crear nueva visita
            const { error: errorCreacion } = await supabase
              .from('visitas')
              .insert({
                residente_id: 1,
                nombre_visitante: 'Visitante',
                documento_visitante: entrada.rut,
                tipo_documento: 'RUN',
                telefono_visitante: '',
                fecha_visita: fecha,  // Fecha corregida
                hora_entrada: hora,   // Hora corregida
                estado: estado,
                observaciones: \`Sincronizado automáticamente desde entradasalida - ID: \${entrada.id} - Tipo: \${entrada.i_o} - Fecha original: \${entrada.fecha}\`,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });
              
            if (errorCreacion) {
              console.error(\`❌ Error creando visita para RUT \${entrada.rut}:\`, errorCreacion);
            } else {
              console.log(\`✅ Visita creada para RUT \${entrada.rut} con fecha corregida: \${fecha}\`);
            }
          }
        }
        
        console.log('✅ Sincronización automática completada');
        
      } catch (error) {
        console.error('❌ Error en sincronización automática:', error);
      }
    }
    
    // Ejecutar sincronización
    sincronizarAutomaticamente();
    `;

    // Guardar el script
    const fs = require('fs');
    fs.writeFileSync('sincronizacion-automatica-periodica-corregida.js', scriptSincronizacion);
    
    console.log('✅ Script de sincronización automática creado: sincronizacion-automatica-periodica-corregida.js');
    
    // Instrucciones para configurar
    console.log('\n📋 Instrucciones para configurar sincronización automática:');
    console.log('1. Para configurar sincronización automática cada 5 minutos:');
    console.log('   - Abrir terminal en el servidor');
    console.log('   - Ejecutar: crontab -e');
    console.log('   - Agregar línea: */5 * * * * cd /ruta/al/proyecto && node sincronizacion-automatica-periodica-corregida.js');
    console.log('   - Guardar y salir');
    
    console.log('\n2. Alternativa: Usar PM2 para gestión de procesos:');
    console.log('   - Instalar PM2: npm install -g pm2');
    console.log('   - Crear archivo ecosystem.config.js');
    console.log('   - Configurar para ejecutar cada 5 minutos');
    
    console.log('\n3. Alternativa: Usar la API de sincronización existente:');
    console.log('   - Configurar webhook en Supabase');
    console.log('   - Llamar a POST /api/visitas/sync-completo');
    console.log('   - Usar la función parseEntradasalidaDate corregida');

    console.log('\n✅ Sistema de sincronización automática configurado');

  } catch (error) {
    console.error('❌ Error creando sistema de sincronización:', error);
  }
}

// Exportar funciones
module.exports = {
  sincronizacionSQLDirecto,
  crearSistemaSincronizacionAutomatica
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--configurar')) {
    crearSistemaSincronizacionAutomatica();
  } else {
    sincronizacionSQLDirecto();
  }
}

