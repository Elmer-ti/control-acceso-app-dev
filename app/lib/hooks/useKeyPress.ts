'use client';
import { useEffect } from 'react';

/**
 * Hook para detectar teclas presionadas
 * @param targetKey - Tecla a detectar (ej: 'Escape', 'Enter')
 * @param handler - Función a ejecutar cuando se presiona la tecla
 */
export function useKeyPress(
  targetKey: string,
  handler: (event: KeyboardEvent) => void
): void {
  useEffect(() => {
    const keyHandler = (event: KeyboardEvent) => {
      if (event.key === targetKey) {
        handler(event);
      }
    };

    // Agregar listener
    document.addEventListener('keydown', keyHandler);

    // Cleanup
    return () => {
      document.removeEventListener('keydown', keyHandler);
    };
  }, [targetKey, handler]);
}
