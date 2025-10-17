'use client';
import { useEffect } from 'react';

/**
 * Hook para bloquear el scroll del body
 * Útil cuando se abre un modal o drawer en mobile
 */
export function useLockBodyScroll(lock: boolean): void {
  useEffect(() => {
    if (lock) {
      // Guardar el scroll actual
      const scrollY = window.scrollY;
      
      // Aplicar estilos para bloquear scroll
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      // Cleanup: restaurar scroll
      return () => {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [lock]);
}
