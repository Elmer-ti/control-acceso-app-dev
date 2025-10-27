#!/usr/bin/env node

/**
 * Script para probar la eliminación usando el mismo servicio que el frontend
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variables de entorno faltantes');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Simular el servicio deleteUser exactamente como en el código
async function deleteUser(id, deletedBy) {
  try {
    console.log(`🔍 Intentando eliminar usuario ID: ${id}, deletedBy: ${deletedBy}`);
    
    // Verificar si el usuario existe
    const { data: existingUser, error: findError } = await supabase
      .from('usuarios')
      .select('id, username, email, is_active, estado')
      .eq('id', id)
      .single();

    if (findError) {
      console.error('❌ Error buscando usuario:', findError);
      return { success: false, error: 'Usuario no encontrado' };
    }

    if (!existingUser) {
      console.log('❌ Usuario no encontrado');
      return { success: false, error: 'Usuario no encontrado' };
    }

    console.log('✅ Usuario encontrado:', {
      id: existingUser.id,
      username: existingUser.username,
      email: existingUser.email,
      is_active: existingUser.is_active,
      estado: existingUser.estado
    });

    // Soft delete - marcar como inactivo
    const { error: deleteError } = await supabase
      .from('usuarios')
      .update({ 
        is_active: false,
        estado: 'inactivo',
        updated_by: deletedBy,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (deleteError) {
      console.error('❌ Error eliminando usuario:', deleteError);
      return { success: false, error: 'Error al eliminar usuario de la base de datos' };
    }

    console.log('✅ Usuario eliminado exitosamente (soft delete)');

    // Verificar que se eliminó correctamente
    const { data: verifyUser, error: verifyError } = await supabase
      .from('usuarios')
      .select('id, username, is_active, estado, updated_at')
      .eq('id', id)
      .single();

    if (verifyError) {
      console.error('❌ Error verificando eliminación:', verifyError);
    } else {
      console.log('🔍 Verificación post-eliminación:', {
        id: verifyUser.id,
        username: verifyUser.username,
        is_active: verifyUser.is_active,
        estado: verifyUser.estado,
        updated_at: verifyUser.updated_at
      });
    }

    return { success: true };

  } catch (error) {
    console.error('❌ Error general en deleteUser:', error);
    return { success: false, error: 'Error interno' };
  }
}

async function testRealDeletion() {
  console.log('🧪 Probando eliminación real con servicio...\n');

  try {
    // Obtener usuarios activos
    const { data: activeUsers, error: usersError } = await supabase
      .from('usuarios')
      .select('id, username, email, is_active, estado')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (usersError) {
      console.error('❌ Error obteniendo usuarios:', usersError);
      return;
    }

    console.log(`📊 Usuarios activos encontrados: ${activeUsers.length}`);
    activeUsers.forEach(user => {
      console.log(`   - ID: ${user.id}, Usuario: ${user.username}, Email: ${user.email}`);
    });
    console.log('');

    if (activeUsers.length === 0) {
      console.log('ℹ️  No hay usuarios activos para eliminar');
      return;
    }

    // Eliminar el primer usuario
    const userToDelete = activeUsers[0];
    console.log(`🎯 Eliminando usuario: ${userToDelete.username} (ID: ${userToDelete.id})`);
    
    const result = await deleteUser(userToDelete.id, 1); // deletedBy = 1 (admin)
    
    if (result.success) {
      console.log('✅ Eliminación exitosa');
      
      // Verificar que ya no aparece en usuarios activos
      const { data: activeAfterDelete } = await supabase
        .from('usuarios')
        .select('id, username, is_active, estado')
        .eq('is_active', true);

      const stillActive = activeAfterDelete?.find(u => u.id === userToDelete.id);
      
      if (stillActive) {
        console.log('❌ PROBLEMA: El usuario sigue apareciendo como activo');
        console.log('   Usuario encontrado:', stillActive);
      } else {
        console.log('✅ CORRECTO: El usuario ya no aparece en usuarios activos');
      }

      // Mostrar usuarios activos restantes
      console.log(`\n📊 Usuarios activos restantes: ${activeAfterDelete?.length || 0}`);
      activeAfterDelete?.forEach(user => {
        console.log(`   - ID: ${user.id}, Usuario: ${user.username}`);
      });

    } else {
      console.log('❌ Eliminación falló:', result.error);
    }

  } catch (error) {
    console.error('❌ Error en testRealDeletion:', error);
  }
}

// Ejecutar prueba
testRealDeletion().then(() => {
  console.log('\n🏁 Prueba completada');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando prueba:', error);
  process.exit(1);
});

