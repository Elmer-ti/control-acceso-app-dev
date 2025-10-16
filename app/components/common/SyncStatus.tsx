'use client';
import { Box, Typography, Button, Alert, IconButton, Tooltip, Chip, Collapse } from '@mui/material';
import { RefreshIcon, ErrorIcon } from '@mui/icons-material';;
;
import { memo } from 'react';

;
import { SyncProblem as SyncProblemIcon, CheckCircle as CheckCircleIcon, Error as ErrorIcon, Refresh as RefreshIcon } from '@mui/icons-material';;

interface SyncStatusProps {
  connected: boolean;
  error: string | null;
  lastSync: Date | null;
  onReconnect?: () => void;
  showDetails?: boolean;
}

function SyncStatus({ 
  connected, 
  error, 
  lastSync, 
  onReconnect,
  showDetails = false 
}: SyncStatusProps) {
  const getStatusColor = () => {
    if (error) return 'error';
    if (connected) return 'success';
    return 'warning';
  };

  const getStatusIcon = () => {
    if (error) return <ErrorIcon />;
    if (connected) return <CheckCircleIcon />;
    return <SyncProblemIcon />;
  };

  const getStatusText = () => {
    if (error) return 'Error de sincronización';
    if (connected) return 'Sincronizado';
    return 'Desconectado';
  };

  const formatLastSync = () => {
    if (!lastSync) return 'Nunca';
    
    const now = new Date();
    const diff = now.getTime() - lastSync.getTime();
    const seconds = Math.floor(diff / 1000);
    
    if (seconds < 60) return 'Hace unos segundos';
    if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} h`;
    return lastSync.toLocaleDateString();
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Chip
        icon={getStatusIcon()}
        label={getStatusText()}
        color={getStatusColor()}
        size="small"
        variant={connected ? 'filled' : 'outlined'}
      />
      
      {showDetails && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Última sincronización: {formatLastSync()}
          </Typography>
          
          {onReconnect && !connected && (
            <Tooltip title="Reconectar">
              <IconButton 
                size="small" 
                onClick={onReconnect}
                color="primary"
              >
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}

      {error && showDetails && (
        <Collapse in={!!error}>
          <Alert 
            severity="error" 
            size="small"
            sx={{ mt: 1, maxWidth: 300 }}
          >
            <Typography variant="caption">
              {error}
            </Typography>
          </Alert>
        </Collapse>
      )}
    </Box>
  );
}

export default memo(SyncStatus);

