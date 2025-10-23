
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
        
        console.log(`📊 Entradas recientes encontradas: ${entradasRecientes.length}`);
        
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
                observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${entrada.id} - Tipo: ${entrada.i_o} - Fecha original: ${entrada.fecha}`,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });
              
            if (errorCreacion) {
              console.error(`❌ Error creando visita para RUT ${entrada.rut}:`, errorCreacion);
            } else {
              console.log(`✅ Visita creada para RUT ${entrada.rut} con fecha corregida: ${fecha}`);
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
    