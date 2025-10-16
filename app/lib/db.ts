/**
 * Database Helper - Wrapper para Supabase sin problemas de tipos
 * Solución temporal hasta generar tipos automáticos desde la BD
 */

// import { supabaseAdmin } from './supabase'; // Comentado: imports no utilizados

type QueryBuilder = any;

class DatabaseClient {
  private client: any;

  constructor() {
    this.client = supabaseAdmin();
  }

  from(table: string): QueryBuilder {
    return this.client.from(table);
  }

  get raw() {
    return this.client;
  }
}

// Instancia singleton
export const db = new DatabaseClient();

// Re-export para compatibilidad
export { supabaseAdmin };

