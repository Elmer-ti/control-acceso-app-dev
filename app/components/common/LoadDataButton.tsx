'use client';
import { Refresh as RefreshIcon, Search as SearchIcon, RefreshIcon, SearchIcon } from '@mui/icons-material';
import { Button, Box, Typography } from '@mui/material';
import { memo } from 'react';


interface LoadDataButtonProps {
  onLoad: () => void;
  loading?: boolean;
  hasData?: boolean;
  dataCount?: number;
  title?: string;
}

// 🚀 OPTIMIZACIÓN: Componente memoizado para cargar datos
const LoadDataButton = memo(function LoadDataButton({
  onLoad,
  loading = false,
  hasData = false,
  dataCount = 0,
  title = "Cargar datos"
}: LoadDataButtonProps) {
  if (hasData) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {dataCount} registros encontrados
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={onLoad}
          disabled={loading}
          size="small"
        >
          Actualizar
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Haz clic en el botón para cargar los datos
      </Typography>
      <Button
        variant="contained"
        startIcon={loading ? <RefreshIcon /> : <SearchIcon />}
        onClick={onLoad}
        disabled={loading}
        size="large"
      >
        {loading ? 'Cargando...' : 'Cargar Datos'}
      </Button>
    </Box>
  );
});

export default LoadDataButton;
