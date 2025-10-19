'use client';
import { useState, useEffect, useCallback } from 'react';
import { useMediaQuery, useTheme } from '@mui/material';
interface UseSidebarReturn {
  isOpen: boolean;
  isMobile: boolean;
  toggle: () => void;
  open: () => void;
  close: () => void;
}

/**
 * Hook personalizado para manejar el estado del sidebar
 * Incluye persistencia en localStorage y lógica responsiva
 */
export function useSidebar(): UseSidebarReturn {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const [isOpen, setIsOpen] = useState(false);

  // Cargar estado inicial desde localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('sidebar-open');
    if (savedState !== null) {
      setIsOpen(JSON.parse(savedState));
    } else {
      // Por defecto: abierto en desktop, cerrado en mobile
      setIsOpen(!isMobile);
    }
  }, [isMobile]);

  // Persistir estado en localStorage
  useEffect(() => {
    localStorage.setItem('sidebar-open', JSON.stringify(isOpen));
  }, [isOpen]);

  // Cerrar sidebar automáticamente al cambiar a mobile
  useEffect(() => {
    if (isMobile && isOpen) {
      setIsOpen(false);
    }
  }, [isMobile, isOpen]);

  const toggle = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  return {
    isOpen,
    isMobile,
    toggle,
    open,
    close,
  };
}

