// import { useState, useMemo, useCallback } from 'react'; // Comentado: imports no utilizados

interface UseOptimizedPaginationProps {
  totalItems: number;
  itemsPerPage?: number;
  initialPage?: number;
}

interface PaginationState {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function useOptimizedPagination({
  totalItems,
  itemsPerPage = 10,
  initialPage = 1,
}: UseOptimizedPaginationProps) {
  const [currentPage, setCurrentPage] = useState(initialPage);

  // 🚀 OPTIMIZACIÓN: Memoizar cálculos de paginación
  const paginationState = useMemo((): PaginationState => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
    
    return {
      currentPage,
      totalPages,
      startIndex,
      endIndex,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    };
  }, [currentPage, totalItems, itemsPerPage]);

  // 🚀 OPTIMIZACIÓN: Memoizar funciones de navegación
  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= paginationState.totalPages) {
      setCurrentPage(page);
    }
  }, [paginationState.totalPages]);

  const nextPage = useCallback(() => {
    if (paginationState.hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  }, [paginationState.hasNextPage]);

  const prevPage = useCallback(() => {
    if (paginationState.hasPrevPage) {
      setCurrentPage(prev => prev - 1);
    }
  }, [paginationState.hasPrevPage]);

  const resetPagination = useCallback(() => {
    setCurrentPage(1);
  }, []);

  return {
    ...paginationState,
    goToPage,
    nextPage,
    prevPage,
    resetPagination,
    setCurrentPage,
  };
}
