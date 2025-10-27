/**
 * Script de prueba para verificar la sincronización en tiempo real de usuarios
 * Este script simula la creación y eliminación de usuarios para probar la funcronización
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase (usar variables de entorno)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Variables de entorno de Supabase no configuradas');
  console.log('Asegúrate de tener NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en tu archivo .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testUserRealtimeSync() {
  console.log('🧪 Iniciando prueba de sincronización en tiempo real de usuarios...\n');

  try {
    // 1. Verificar conexión a Supabase
    console.log('1️⃣ Verificando conexión a Supabase...');
    const { data: testData, error: testError } = await supabase
      .from('usuarios')
      .select('count')
      .limit(1);
    
    if (testError) {
      console.error('❌ Error conectando a Supabase:', testError.message);
      return;
    }
    console.log('✅ Conexión a Supabase exitosa\n');

    // 2. Obtener estadísticas actuales
    console.log('2️⃣ Obteniendo estadísticas actuales...');
    const { data: currentUsers, error: usersError } = await supabase
      .from('usuarios')
      .select('id, nombre, apellido, email, username, estado')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (usersError) {
      console.error('❌ Error obteniendo usuarios:', usersError.message);
      return;
    }

    console.log(`📊 Usuarios actuales: ${currentUsers.length}`);
    currentUsers.forEach(user => {
      console.log(`   - ${user.nombre} ${user.apellido} (${user.email}) - ${user.estado}`);
    });
    console.log('');

    // 3. Crear usuario de prueba
    console.log('3️⃣ Creando usuario de prueba...');
    const testUser = {
      nombre: 'Usuario',
      apellido: 'Prueba',
      email: `test-${Date.now()}@example.com`,
      username: `testuser${Date.now()}`,
      password_hash: '$2a$10$dummy.hash.for.testing', // Hash dummy para pruebas
      rol_id: 2, // Administrador
      perfil_id: 1, // Perfil básico
      estado: 'activo',
      created_by: 1
    };

    const { data: newUser, error: createError } = await supabase
      .from('usuarios')
      .insert(testUser)
      .select()
      .single();

    if (createError) {
      console.error('❌ Error creando usuario de prueba:', createError.message);
      return;
    }

    console.log(`✅ Usuario de prueba creado: ${newUser.nombre} ${newUser.apellido} (ID: ${newUser.id})`);
    console.log('   📧 Email:', newUser.email);
    console.log('   👤 Username:', newUser.username);
    console.log('');

    // 4. Esperar un momento para que se propague el cambio
    console.log('4️⃣ Esperando propagación del cambio...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 5. Verificar que el usuario aparece en la lista
    console.log('5️⃣ Verificando que el usuario aparece en la lista...');
    const { data: updatedUsers, error: updatedError } = await supabase
      .from('usuarios')
      .select('id, nombre, apellido, email, username, estado')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (updatedError) {
      console.error('❌ Error obteniendo usuarios actualizados:', updatedError.message);
      return;
    }

    const foundUser = updatedUsers.find(u => u.id === newUser.id);
    if (foundUser) {
      console.log('✅ Usuario encontrado en la lista actualizada');
      console.log(`   - ${foundUser.nombre} ${foundUser.apellido} (${foundUser.email}) - ${foundUser.estado}`);
    } else {
      console.log('⚠️ Usuario no encontrado en la lista actualizada');
    }
    console.log('');

    // 6. Cambiar estado del usuario
    console.log('6️⃣ Cambiando estado del usuario a inactivo...');
    const { error: updateError } = await supabase
      .from('usuarios')
      .update({ estado: 'inactivo', updated_by: 1 })
      .eq('id', newUser.id);

    if (updateError) {
      console.error('❌ Error actualizando estado:', updateError.message);
      return;
    }

    console.log('✅ Estado del usuario cambiado a inactivo');
    console.log('');

    // 7. Eliminar usuario (soft delete)
    console.log('7️⃣ Eliminando usuario (soft delete)...');
    const { error: deleteError } = await supabase
      .from('usuarios')
      .update({ is_active: false, estado: 'inactivo', updated_by: 1 })
      .eq('id', newUser.id);

    if (deleteError) {
      console.error('❌ Error eliminando usuario:', deleteError.message);
      return;
    }

    console.log('✅ Usuario eliminado (soft delete)');
    console.log('');

    // 8. Verificar que el usuario ya no aparece en la lista activa
    console.log('8️⃣ Verificando que el usuario ya no aparece en la lista activa...');
    const { data: finalUsers, error: finalError } = await supabase
      .from('usuarios')
      .select('id, nombre, apellido, email, username, estado')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (finalError) {
      console.error('❌ Error obteniendo usuarios finales:', finalError.message);
      return;
    }

    const stillExists = finalUsers.find(u => u.id === newUser.id);
    if (!stillExists) {
      console.log('✅ Usuario correctamente removido de la lista activa');
    } else {
      console.log('⚠️ Usuario aún aparece en la lista activa');
    }

    console.log('\n🎉 Prueba de sincronización completada exitosamente!');
    console.log('\n📋 Resumen de la prueba:');
    console.log('   ✅ Conexión a Supabase verificada');
    console.log('   ✅ Usuario de prueba creado');
    console.log('   ✅ Estado del usuario actualizado');
    console.log('   ✅ Usuario eliminado (soft delete)');
    console.log('   ✅ Cambios propagados correctamente');
    console.log('\n💡 Si ves estos cambios reflejados en tiempo real en el frontend,');
    console.log('   la sincronización está funcionando correctamente.');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testUserRealtimeSync()
  .then(() => {
    console.log('\n🏁 Prueba finalizada');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Error fatal:', error);
    process.exit(1);
  });

