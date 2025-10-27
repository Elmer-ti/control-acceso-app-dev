'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  IconButton,
  Divider,
  Alert,
  AlertTitle
} from '@mui/material';
import { 
  Warning as WarningIcon, 
  Close as CloseIcon,
  Delete as DeleteIcon,
  Cancel as CancelIcon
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
  userInfo
}: ConfirmationModalProps) {
  
  const getIcon = () => {
    switch (type) {
      case 'error':
        return <DeleteIcon sx={{ color: 'error.main', fontSize: '2rem' }} />;
      case 'info':
        return <WarningIcon sx={{ color: 'info.main', fontSize: '2rem' }} />;
      default:
        return <WarningIcon sx={{ color: 'warning.main', fontSize: '2rem' }} />;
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
      PaperProps={{
        sx: {
          borderRadius: 2,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          maxWidth: '500px'
        }
      }}
    >
      <DialogTitle sx={{ 
        pb: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
        borderBottom: '1px solid #e0e0e0'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {getIcon()}
          <Typography variant="h6" sx={{ 
            fontWeight: 600,
            color: 'text.primary',
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }}>
            {title}
          </Typography>
        </Box>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ 
            color: 'text.secondary',
            '&:hover': { 
              backgroundColor: 'rgba(0,0,0,0.04)' 
            }
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 3, pb: 2 }}>
        <Alert 
          severity={type} 
          sx={{ 
            mb: 3,
            borderRadius: 2,
            '& .MuiAlert-message': {
              width: '100%'
            }
          }}
        >
          <AlertTitle sx={{ fontWeight: 600, mb: 1 }}>
            {message}
          </AlertTitle>
          
          {userInfo && (
            <Box sx={{ mt: 2, p: 2, backgroundColor: 'rgba(0,0,0,0.02)', borderRadius: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: 'text.primary' }}>
                Información del usuario:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  <strong>Nombre:</strong> {userInfo.nombre} {userInfo.apellido}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  <strong>Email:</strong> {userInfo.email}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  <strong>Usuario:</strong> {userInfo.username}
                </Typography>
              </Box>
            </Box>
          )}
        </Alert>

        <Typography variant="body2" sx={{ 
          color: 'text.secondary',
          textAlign: 'center',
          fontStyle: 'italic',
          mt: 2
        }}>
          Esta acción no se puede deshacer.
        </Typography>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ 
        p: 3,
        gap: 2,
        justifyContent: 'center',
        backgroundColor: '#fafafa'
      }}>
        <Button
          onClick={onClose}
          variant="outlined"
          startIcon={<CancelIcon />}
          disabled={loading}
          sx={{
            minWidth: 120,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '0.9rem',
            py: 1,
            borderColor: 'grey.300',
            color: 'text.secondary',
            '&:hover': {
              borderColor: 'grey.400',
              backgroundColor: 'rgba(0,0,0,0.04)'
            }
          }}
        >
          {cancelText}
        </Button>
        
        <Button
          onClick={onConfirm}
          variant="contained"
          startIcon={<DeleteIcon />}
          disabled={loading}
          color={getConfirmButtonColor()}
          sx={{
            minWidth: 120,
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.9rem',
            py: 1,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              transform: 'translateY(-1px)'
            },
            '&:active': {
              transform: 'translateY(0)'
            }
          }}
        >
          {loading ? 'Eliminando...' : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmationModal;

