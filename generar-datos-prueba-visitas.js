/**
 * Script para generar datos de prueba para visitas
 * Esto ayudará a probar la funcionalidad de paginación
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Faltan variables de entorno de Supabase');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Datos de prueba para visitas
const visitasPrueba = [
  {
    residente_id: 1,
    nombre_visitante: 'Juan Pérez',
    apellido_paterno: 'Pérez',
    apellido_materno: 'González',
    documento_visitante: '12345678-9',
    tipo_documento: 'RUN',
    telefono_visitante: '+56912345678',
    fecha_visita: '2025-01-15',
    hora_entrada: '09:00:00',
    estado: 'activa',
    observaciones: 'Visita de prueba 1',
    departamento_visita: 'Administración',
    vehiculo_placa: 'ABC123',
    vehiculo_modelo: 'Toyota Corolla',
    vehiculo_color: 'Blanco',
    ingreso_vehiculo: true
  },
  {
    residente_id: 1,
    nombre_visitante: 'María García',
    apellido_paterno: 'García',
    apellido_materno: 'López',
    documento_visitante: '23456789-0',
    tipo_documento: 'RUN',
    telefono_visitante: '+56923456789',
    fecha_visita: '2025-01-15',
    hora_entrada: '10:30:00',
    estado: 'completada',
    hora_salida: '12:00:00',
    observaciones: 'Visita de prueba 2',
    departamento_visita: 'Mantenimiento',
    ingreso_vehiculo: false
  },
  {
    residente_id: 1,
    nombre_visitante: 'Carlos Rodríguez',
    apellido_paterno: 'Rodríguez',
    apellido_materno: 'Martínez',
    documento_visitante: '34567890-1',
    tipo_documento: 'RUN',
    telefono_visitante: '+56934567890',
    fecha_visita: '2025-01-14',
    hora_entrada: '14:15:00',
    estado: 'activa',
    observaciones: 'Visita de prueba 3',
    departamento_visita: 'Seguridad',
    vehiculo_placa: 'DEF456',
    vehiculo_modelo: 'Honda Civic',
    vehiculo_color: 'Azul',
    ingreso_vehiculo: true
  },
  {
    residente_id: 1,
    nombre_visitante: 'Ana Silva',
    apellido_paterno: 'Silva',
    apellido_materno: 'Torres',
    documento_visitante: '45678901-2',
    tipo_documento: 'RUN',
    telefono_visitante: '+56945678901',
    fecha_visita: '2025-01-14',
    hora_entrada: '16:45:00',
    estado: 'cancelada',
    observaciones: 'Visita cancelada',
    departamento_visita: 'Contabilidad',
    ingreso_vehiculo: false
  },
  {
    residente_id: 1,
    nombre_visitante: 'Luis Morales',
    apellido_paterno: 'Morales',
    apellido_materno: 'Vega',
    documento_visitante: '56789012-3',
    tipo_documento: 'RUN',
    telefono_visitante: '+56956789012',
    fecha_visita: '2025-01-13',
    hora_entrada: '11:20:00',
    estado: 'completada',
    hora_salida: '13:30:00',
    observaciones: 'Visita de prueba 5',
    departamento_visita: 'Recursos Humanos',
    vehiculo_placa: 'GHI789',
    vehiculo_modelo: 'Nissan Sentra',
    vehiculo_color: 'Rojo',
    ingreso_vehiculo: true
  }
];

// Generar más datos variando fechas y nombres
const nombres = ['Pedro', 'Carmen', 'Roberto', 'Isabel', 'Fernando', 'Patricia', 'Miguel', 'Rosa', 'Antonio', 'Elena'];
const apellidos = ['Herrera', 'Jiménez', 'Ruiz', 'Díaz', 'Moreno', 'Álvarez', 'Romero', 'Navarro', 'Muñoz', 'Delgado'];
const departamentos = ['Administración', 'Mantenimiento', 'Seguridad', 'Contabilidad', 'Recursos Humanos', 'Tecnología', 'Marketing', 'Ventas'];

// Generar 20 visitas adicionales
for (let i = 0; i < 20; i++) {
  const nombre = nombres[Math.floor(Math.random() * nombres.length)];
  const apellido = apellidos[Math.floor(Math.random() * apellidos.length)];
  const departamento = departamentos[Math.floor(Math.random() * departamentos.length)];
  const fecha = new Date(2025, 0, 10 + Math.floor(Math.random() * 10)); // Fechas entre 10-20 de enero
  const hora = Math.floor(Math.random() * 12) + 8; // Horas entre 8-19
  const minuto = Math.floor(Math.random() * 60);
  
  visitasPrueba.push({
    residente_id: 1,
    nombre_visitante: nombre,
    apellido_paterno: apellido,
    apellido_materno: apellidos[Math.floor(Math.random() * apellidos.length)],
    documento_visitante: `${Math.floor(Math.random() * 90000000) + 10000000}-${Math.floor(Math.random() * 10)}`,
    tipo_documento: 'RUN',
    telefono_visitante: `+569${Math.floor(Math.random() * 90000000) + 10000000}`,
    fecha_visita: fecha.toISOString().split('T')[0],
    hora_entrada: `${hora.toString().padStart(2, '0')}:${minuto.toString().padStart(2, '0')}:00`,
    estado: ['activa', 'completada', 'cancelada'][Math.floor(Math.random() * 3)],
    observaciones: `Visita generada automáticamente ${i + 1}`,
    departamento_visita: departamento,
    vehiculo_placa: Math.random() > 0.5 ? `${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${Math.floor(Math.random() * 900) + 100}` : null,
    vehiculo_modelo: Math.random() > 0.5 ? ['Toyota Corolla', 'Honda Civic', 'Nissan Sentra', 'Ford Focus', 'Chevrolet Cruze'][Math.floor(Math.random() * 5)] : null,
    vehiculo_color: Math.random() > 0.5 ? ['Blanco', 'Negro', 'Azul', 'Rojo', 'Gris'][Math.floor(Math.random() * 5)] : null,
    ingreso_vehiculo: Math.random() > 0.5
  });
}

async function generarDatosPrueba() {
  try {
    console.log('🚀 Iniciando generación de datos de prueba para visitas...');
    
    // Insertar todas las visitas de prueba
    const { data, error } = await supabase
      .from('visitas')
      .insert(visitasPrueba);

    if (error) {
      console.error('❌ Error al insertar visitas:', error);
      return;
    }

    console.log('✅ Datos de prueba generados exitosamente!');
    console.log(`📊 Se insertaron ${visitasPrueba.length} visitas de prueba`);
    console.log('🔍 Ahora puedes probar la paginación con más datos');
    
  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar el script
generarDatosPrueba();
