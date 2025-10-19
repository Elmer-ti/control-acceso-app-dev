'use client';
import { useState, useEffect } from 'react';

/**
 * Hook personalizado para detectar breakpoints de pantalla
 * @param query - Media query string (ej: '(max-width: 768px)')
 * @returns boolean - true si la query coincide
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    
    // Verificar si ya coincide al montar
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    // Listener para cambios
    const listener = () => setMatches(media.matches);
    
    // Agregar listener
    media.addEventListener('change', listener);
    
    // Cleanup
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);

  return matches;
}

/**
 * Hook para detectar si estamos en mobile (< 768px)
 */
export function useIsMobile(): boolean {
  return useMediaQuery('(max-width: 767px)');
}

/**
 * Hook para detectar si estamos en tablet (768px - 1024px)
 */
export function useIsTablet(): boolean {
  return useMediaQuery('(min-width: 768px) and (max-width: 1023px)');
}

/**
 * Hook para detectar si estamos en desktop (> 1024px)
 */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 1024px)');
}

/**
 * Hook para detectar si la pantalla es pequeña (mobile + tablet)
 */
export function useIsSmallScreen(): boolean {
  return useMediaQuery('(max-width: 1023px)');
}

