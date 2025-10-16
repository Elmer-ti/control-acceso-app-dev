/**
 * Cliente de Supabase
 * Configuración para conectar con la base de datos PostgreSQL administrada
 */

import { supabaseAdmin } from '@/app/lib/supabase';
// import { createClient } from '@supabase/supabase-js'; // Comentado: imports no utilizados

// Validar variables de entorno
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

// Validar que las claves estén configuradas
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Variables de entorno de Supabase no configuradas');
  console.error('Por favor, crea un archivo .env.local con las siguientes variables:');
  console.error('NEXT_PUBLIC_SUPABASE_URL=tu_url_de_supabase');
  console.error('NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_clave_anonima');
  console.error('SUPABASE_SERVICE_ROLE_KEY=tu_clave_de_servicio');
}

// Cliente para uso en el cliente (browser)
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// Cliente con Service Role para operaciones del servidor
export const supabaseAdmin = () => {
  if (!serviceRoleKey) {
    console.error('❌ SUPABASE_SERVICE_ROLE_KEY no configurada');
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required');
  }
  
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
};

export default supabase;
