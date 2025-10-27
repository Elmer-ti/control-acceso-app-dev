#!/usr/bin/env node

/**
 * Script para verificar el estado real de todos los usuarios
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

async function checkAllUsers() {
  console.log('🔍 Verificando estado real de todos los usuarios...\n');

  try {
    // Obtener TODOS los usuarios sin filtros
    const { data: allUsers, error } = await supabase
      .from('usuarios')
      .select('id, username, email, estado, is_active, created_at, updated_at')
      .order('id', { ascending: true });

    if (error) {
      console.error('❌ Error obteniendo usuarios:', error);
      return;
    }

    console.log(`📊 Total de usuarios en BD: ${allUsers.length}\n`);

    allUsers.forEach(user => {
      const status = user.is_active ? '✅ ACTIVO' : '❌ INACTIVO';
      const estado = user.estado === 'activo' ? '🟢 activo' : '🔴 inactivo';
      
      console.log(`👤 Usuario ID: ${user.id}`);
      console.log(`   Username: ${user.username}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   is_active: ${status}`);
      console.log(`   estado: ${estado}`);
      console.log(`   Creado: ${user.created_at}`);
      console.log(`   Actualizado: ${user.updated_at}`);
      
      // Verificar inconsistencias
      if (user.is_active && user.estado === 'inactivo') {
        console.log(`   ⚠️  INCONSISTENCIA: is_active=true pero estado=inactivo`);
      } else if (!user.is_active && user.estado === 'activo') {
        console.log(`   ⚠️  INCONSISTENCIA: is_active=false pero estado=activo`);
      }
      
      console.log('');
    });

    // Resumen
    const activeUsers = allUsers.filter(u => u.is_active === true);
    const inactiveUsers = allUsers.filter(u => u.is_active === false);
    const inconsistentUsers = allUsers.filter(u => 
      (u.is_active && u.estado === 'inactivo') || 
      (!u.is_active && u.estado === 'activo')
    );

    console.log('📈 RESUMEN:');
    console.log(`   Usuarios activos (is_active=true): ${activeUsers.length}`);
    console.log(`   Usuarios inactivos (is_active=false): ${inactiveUsers.length}`);
    console.log(`   Usuarios con inconsistencias: ${inconsistentUsers.length}`);

    if (inconsistentUsers.length > 0) {
      console.log('\n⚠️  USUARIOS CON INCONSISTENCIAS:');
      inconsistentUsers.forEach(user => {
        console.log(`   - ID: ${user.id}, Usuario: ${user.username}`);
        console.log(`     is_active: ${user.is_active}, estado: ${user.estado}`);
      });
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar verificación
checkAllUsers().then(() => {
  console.log('\n🏁 Verificación completada');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando verificación:', error);
  process.exit(1);
});

