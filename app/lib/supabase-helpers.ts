/**
 * Helpers para Supabase con tipos simplificados
 * Solución temporal hasta generar tipos desde la base de datos
 */

// import { supabaseAdmin } from './supabase'; // Comentado: imports no utilizados

export const db = {
  // Helper genérico para queries
  from: (table: string) => {
    const supabase = supabaseAdmin();
    return (supabase as any).from(table);
  },
  
  // Helper para usuario admin
  admin: () => {
    return supabaseAdmin() as any;
  }
};

// Re-export para mantener compatibilidad
export { supabaseAdmin };

