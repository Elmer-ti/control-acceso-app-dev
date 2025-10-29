/**
 * Cliente de Supabase - SINGLETON OPTIMIZADO
 * 
 * Configuración para conectar con la base de datos PostgreSQL administrada.
 * Implementa un patrón singleton estricto para evitar múltiples instancias de GoTrueClient.
 * 
 * NOTA: Como usamos autenticación JWT personalizada, deshabilitamos completamente
 * el sistema de autenticación de Supabase para evitar advertencias y conflictos.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Validar variables de entorno
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

/**
 * Configuración de autenticación para evitar múltiples instancias de GoTrueClient.
 * 
 * - persistSession: false - No persistimos sesiones (usamos JWT propio)
 * - autoRefreshToken: false - No renovamos tokens automáticamente
 * - detectSessionInUrl: false - No detectamos sesiones en la URL
 * - storage: undefined - Deshabilitamos el storage completamente
 */
const AUTH_CONFIG = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
  storage: undefined,
};

// Usar globalThis para sobrevivir a HMR (Hot Module Replacement) en desarrollo
const globalForSupabase = globalThis as unknown as {
  supabaseClient?: SupabaseClient;
  supabaseAdminClient?: SupabaseClient;
};

/**
 * Obtiene el cliente de Supabase (Singleton global).
 * Se inicializa solo una vez y se reutiliza incluso después de HMR.
 */
function getSupabaseClient(): SupabaseClient {
  if (!globalForSupabase.supabaseClient) {
    globalForSupabase.supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: AUTH_CONFIG,
    });
  }
  return globalForSupabase.supabaseClient;
}

/**
 * Obtiene el cliente admin de Supabase (Singleton global).
 * Se inicializa solo una vez y se reutiliza incluso después de HMR.
 */
function getSupabaseAdminClient(): SupabaseClient {
  if (!globalForSupabase.supabaseAdminClient) {
    if (!serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY is required');
    }
    globalForSupabase.supabaseAdminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: AUTH_CONFIG,
    });
  }
  return globalForSupabase.supabaseAdminClient;
}

// Exportar clientes usando getters para inicialización lazy
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return getSupabaseClient()[prop as keyof SupabaseClient];
  }
});

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return getSupabaseAdminClient()[prop as keyof SupabaseClient];
  }
});

export default supabase;
