'use client';
import { Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { memo, useMemo } from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
} from '@mui/material';

interface Column {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: any) => React.ReactNode;
}

interface OptimizedTableProps {
  data: any[];
  columns: Column[];
  loading?: boolean;
  emptyMessage?: string;
  maxHeight?: number;
}

// 🚀 OPTIMIZACIÓN: Componente de tabla memoizado con virtualización
const OptimizedTable = memo(function OptimizedTable({
  data,
  columns,
  loading = false,
  emptyMessage = 'No se encontraron datos',
  maxHeight = 600,
}: OptimizedTableProps) {
  // 🚀 OPTIMIZACIÓN: Memoizar las filas para evitar re-renderizados
  const rows = useMemo(() => {
    if (loading) return [];
    return data;
  }, [data, loading]);


  if (loading) {
    return (
      <TableContainer 
        component={Paper} 
        sx={{ 
          maxHeight: { xs: 400, sm: maxHeight },
          overflowX: 'auto',
          '& .MuiTable-root': {
            minWidth: { xs: 600, sm: 'auto' }
          },
          // Mejorar scroll en mobile
          '&::-webkit-scrollbar': {
            height: { xs: 6, sm: 8 },
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0,0,0,0.1)',
            borderRadius: 3,
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.3)',
            borderRadius: 3,
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.5)',
            },
          },
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell 
                  key={column.key} 
                  align={column.align || 'left'}
                  sx={{ 
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: 600,
                    py: { xs: 1, sm: 1.5 }
                  }}
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {Array.from({ length: 8 }).map((_, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell 
                    key={column.key} 
                    align={column.align || 'left'}
                    sx={{ py: { xs: 1, sm: 1.5 } }}
                  >
                    <Box sx={{ 
                      width: '100%', 
                      height: { xs: 16, sm: 20 }, 
                      bgcolor: 'grey.200', 
                      borderRadius: 1 
                    }} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <TableContainer 
      component={Paper} 
      sx={{ 
        maxHeight: { xs: 400, sm: maxHeight },
        overflowX: 'auto',
        '& .MuiTable-root': {
          minWidth: { xs: 600, sm: 'auto' }
        },
        // Mejorar scroll en mobile
        '&::-webkit-scrollbar': {
          height: { xs: 6, sm: 8 },
        },
        '&::-webkit-scrollbar-track': {
          backgroundColor: 'rgba(0,0,0,0.1)',
          borderRadius: 3,
        },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(0,0,0,0.3)',
          borderRadius: 3,
          '&:hover': {
            backgroundColor: 'rgba(0,0,0,0.5)',
          },
        },
      }}
    >
      <Table stickyHeader>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell 
                key={column.key} 
                align={column.align || 'left'}
                sx={{ 
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  fontWeight: 600,
                  py: { xs: 1, sm: 1.5 }
                }}
              >
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
      </Table>
      
      {rows.length === 0 ? (
        <Box sx={{ 
          py: { xs: 6, sm: 8 }, 
          textAlign: 'center',
          px: { xs: 2, sm: 3 }
        }}>
          <Typography 
            color="text.secondary"
            sx={{ 
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            {emptyMessage}
          </Typography>
        </Box>
      ) : (
        // 🚀 OPTIMIZACIÓN: Tabla normal (virtualización temporalmente deshabilitada)
        <Table>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={row.id || index} hover>
                {columns.map((column) => (
                  <TableCell 
                    key={column.key} 
                    align={column.align || 'left'}
                    sx={{ 
                      py: { xs: 1, sm: 1.5 },
                      fontSize: { xs: '0.75rem', sm: '0.875rem' }
                    }}
                  >
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </TableContainer>
  );
});

export default OptimizedTable;
