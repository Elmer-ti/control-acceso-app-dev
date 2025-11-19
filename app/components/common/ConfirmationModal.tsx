'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Alert,
  AlertTitle
} from '@mui/material';
import { 
  Warning as WarningIcon, 
  Delete as DeleteIcon
} from '@mui/icons-material';

interface ConfirmationModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'warning' | 'error' | 'info';
  loading?: boolean;
  userInfo?: {
    nombre: string;
    apellido: string;
    email: string;
    username: string;
  };
  details?: {
    title: string;
    items: Array<{ label: string; value: string }>;
  };
}

export function ConfirmationModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  type = 'warning',
  loading = false,
  userInfo,
  details
}: ConfirmationModalProps) {
  
  const getIcon = () => {
    switch (type) {
      case 'error':
        return <DeleteIcon />;
      case 'info':
        return <WarningIcon />;
      default:
        return <WarningIcon />;
    }
  };

  const getTitleColor = () => {
    switch (type) {
      case 'error':
        return 'error.main';
      case 'info':
        return 'info.main';
      default:
        return 'warning.main';
    }
  };

  const getConfirmButtonColor = () => {
    switch (type) {
      case 'error':
        return 'error';
      case 'info':
        return 'primary';
      default:
        return 'warning';
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      sx={{
        '& .MuiDialog-paper': {
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
        }
      }}
    >
      <DialogTitle sx={{ 
        bgcolor: getTitleColor(), 
        color: 'white', 
        textAlign: 'center', 
        py: 2,
        fontSize: '1.25rem',
        fontWeight: 'bold'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          {getIcon()}
          {title}
        </Box>
      </DialogTitle>
      
      <DialogContent sx={{ p: 3 }}>
        <Alert severity={type} sx={{ mb: 2 }}>
          <AlertTitle>{message}</AlertTitle>
          {type === 'error' && 'Esta acción no se puede deshacer.'}
        </Alert>
        
        {userInfo && (
          <Box sx={{ 
            bgcolor: 'grey.50', 
            p: 2, 
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'grey.200'
          }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Detalles del usuario:
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="body2">
                <strong>Nombre:</strong> {userInfo.nombre} {userInfo.apellido}
              </Typography>
              <Typography variant="body2">
                <strong>Email:</strong> {userInfo.email}
              </Typography>
              <Typography variant="body2">
                <strong>Usuario:</strong> {userInfo.username}
              </Typography>
            </Box>
          </Box>
        )}
        
        {details && (
          <Box sx={{ 
            bgcolor: 'grey.50', 
            p: 2, 
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'grey.200'
          }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              {details.title}:
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {details.items.map((item, index) => (
                <Typography key={index} variant="body2">
                  <strong>{item.label}:</strong> {item.value}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </DialogContent>
      
      <DialogActions sx={{ 
        p: 3, 
        gap: 2,
        justifyContent: 'center'
      }}>
        <Button 
          onClick={onClose}
          variant="outlined"
          color="inherit"
          disabled={loading}
          sx={{ 
            minWidth: 120,
            borderColor: 'grey.400',
            color: 'text.secondary'
          }}
        >
          {cancelText}
        </Button>
        <Button 
          onClick={onConfirm}
          variant="contained"
          color={getConfirmButtonColor()}
          disabled={loading}
          sx={{ 
            minWidth: 120,
            bgcolor: type === 'error' ? 'error.main' : type === 'info' ? 'info.main' : 'warning.main',
            '&:hover': {
              bgcolor: type === 'error' ? 'error.dark' : type === 'info' ? 'info.dark' : 'warning.dark'
            }
          }}
          startIcon={getIcon()}
        >
          {loading ? 'Eliminando...' : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmationModal;

