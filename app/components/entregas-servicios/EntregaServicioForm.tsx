'use client';
import React, { useEffect, useState, memo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Divider,
  CircularProgress
} from '@mui/material';
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  Person as PersonIcon
} from '@mui/icons-material';

import { EntregaServicio } from '@/app/services/entregas-servicios.service';

interface EntregaServicioFormProps {
  open: boolean;
  entrega?: EntregaServicio | null;
  onSubmit: (entrega: EntregaServicio) => void;
  onCancel: () => void;
  loading?: boolean;
}

function EntregaServicioForm({ open, entrega: _entrega, onSubmit, onCancel, loading = false }: EntregaServicioFormProps) {
  const [formData, setFormData] = useState<EntregaServicio>({
    nombre_completo: '',
    documento: '',
    tipo_documento: 'CC',
    telefono: '',
    empresa: '',
    motivo_entrega: '',
    fecha_entrada: new Date().toLocaleDateString('en-CA'), // YYYY-MM-DD en zona horaria local
    hora_entrada: new Date().toLocaleTimeString('en-GB', { hour12: false }).substring(0, 5), // HH:MM en zona horaria local
    estado: 'activa',
    vehiculo_placa: '',
    vehiculo_modelo: '',
    vehiculo_color: '',
    destino_torre: '',
    destino_apartamento: '',
    autorizado_por: '',
    observaciones: '',
  });

  useEffect(() => {
    if (_entrega) {
      setFormData(_entrega);
    } else {
      setFormData({
        nombre_completo: '',
        documento: '',
        tipo_documento: 'CC',
        telefono: '',
        empresa: '',
        motivo_entrega: '',
        fecha_entrada: new Date().toLocaleDateString('en-CA'), // YYYY-MM-DD en zona horaria local
        hora_entrada: new Date().toLocaleTimeString('en-GB', { hour12: false }).substring(0, 5), // HH:MM en zona horaria local
        estado: 'activa',
        vehiculo_placa: '',
        vehiculo_modelo: '',
        vehiculo_color: '',
        destino_torre: '',
        destino_apartamento: '',
        autorizado_por: '',
        observaciones: '',
      });
    }
  }, [_entrega, open]);

  const handleChange = (field: keyof EntregaServicio, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    onSubmit(formData);
  };

  return (
    <Dialog 
      open={open} 
      onClose={onCancel} 
      maxWidth="md" 
      fullWidth
      fullScreen={false}
      disableEscapeKeyDown={loading}
      sx={{
        '& .MuiDialog-paper': {
          width: { xs: '100%', sm: '90%', md: '80%' },
          maxWidth: { xs: '100%', sm: 600, md: 800 },
          maxHeight: { xs: '100vh', sm: '90vh' },
          margin: { xs: 1, sm: 2 },
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonIcon />
        {_entrega ? 'Detalles de Entrega/Servicio' : 'Nueva Entrega/Servicio'}
      </DialogTitle>
      
      <DialogContent dividers data-testid="entrega-form">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
          {/* Información Personal */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 600 }}>
              Información Personal
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <TextField
                fullWidth
                label="Nombre Completo *"
                value={formData.nombre_completo}
                onChange={(e) => handleChange('nombre_completo', e.target.value)}
                required
                disabled={loading}
                size="small"
              />
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, flex: 1 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Tipo Documento *</InputLabel>
                  <Select
                    value={formData.tipo_documento}
                    onChange={(e) => handleChange('tipo_documento', e.target.value)}
                    label="Tipo Documento *"
                    disabled={loading}
                  >
                    <MenuItem value="CC">CC</MenuItem>
                    <MenuItem value="CE">CE</MenuItem>
                    <MenuItem value="TI">TI</MenuItem>
                    <MenuItem value="PP">PP</MenuItem>
                    <MenuItem value="NIT">NIT</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  fullWidth
                  label="Número *"
                  value={formData.documento}
                  onChange={(e) => handleChange('documento', e.target.value)}
                  required
                  disabled={loading}
                  size="small"
                />
              </Box>
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mt: 2 }}>
              <TextField
                fullWidth
                label="Teléfono"
                value={formData.telefono}
                onChange={(e) => handleChange('telefono', e.target.value)}
                disabled={loading}
                size="small"
              />
              <TextField
                fullWidth
                label="Empresa"
                value={formData.empresa}
                onChange={(e) => handleChange('empresa', e.target.value)}
                disabled={loading}
                size="small"
              />
            </Box>
          </Box>

          <Divider />

          {/* Información de Visita */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 600 }}>
              Información de Visita
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <TextField
                fullWidth
                label="Fecha de Entrada *"
                type="date"
                value={formData.fecha_entrada}
                onChange={(e) => handleChange('fecha_entrada', e.target.value)}
                required
                disabled={loading}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                fullWidth
                label="Hora de Entrada"
                type="time"
                value={formData.hora_entrada}
                onChange={(e) => handleChange('hora_entrada', e.target.value)}
                disabled={loading}
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            </Box>
            
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mt: 2 }}>
              <TextField
                fullWidth
                label="Torre Destino"
                value={formData.destino_torre}
                onChange={(e) => handleChange('destino_torre', e.target.value)}
                disabled={loading}
                size="small"
              />
              <TextField
                fullWidth
                label="Apartamento Destino"
                value={formData.destino_apartamento}
                onChange={(e) => handleChange('destino_apartamento', e.target.value)}
                disabled={loading}
                size="small"
              />
            </Box>
            
            <TextField
              fullWidth
              label="Autorizado Por"
              value={formData.autorizado_por}
              onChange={(e) => handleChange('autorizado_por', e.target.value)}
              disabled={loading}
              size="small"
              sx={{ mt: 2 }}
            />
          </Box>

          <Divider />

          {/* Información de Vehículo */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 600 }}>
              Información de Vehículo (Opcional)
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <TextField
                fullWidth
                label="Placa"
                value={formData.vehiculo_placa}
                onChange={(e) => handleChange('vehiculo_placa', e.target.value)}
                disabled={loading}
                size="small"
              />
              <TextField
                fullWidth
                label="Modelo"
                value={formData.vehiculo_modelo}
                onChange={(e) => handleChange('vehiculo_modelo', e.target.value)}
                disabled={loading}
                size="small"
              />
              <TextField
                fullWidth
                label="Color"
                value={formData.vehiculo_color}
                onChange={(e) => handleChange('vehiculo_color', e.target.value)}
                disabled={loading}
                size="small"
              />
            </Box>
          </Box>

          <Divider />

          {/* Observaciones */}
          <TextField
            fullWidth
            label="Motivo de Visita / Observaciones"
            multiline
            rows={3}
            value={formData.observaciones}
            onChange={(e) => handleChange('observaciones', e.target.value)}
            disabled={loading}
            size="small"
          />
        </Box>
      </DialogContent>
      
      <DialogActions sx={{ 
        p: { xs: 1.5, sm: 2 }, 
        flexDirection: { xs: 'column', sm: 'row' },
        gap: { xs: 1, sm: 0 }
      }}>
        <Button 
          onClick={onCancel} 
          disabled={loading}
          startIcon={<CancelIcon />}
          fullWidth={false}
          sx={{ 
            width: { xs: '100%', sm: 'auto' },
            order: { xs: 2, sm: 1 }
          }}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : <SaveIcon />}
          fullWidth={false}
          sx={{ 
            width: { xs: '100%', sm: 'auto' },
            order: { xs: 1, sm: 2 }
          }}
        >
          {loading ? 'Guardando...' : (_entrega ? 'Guardar Cambios' : 'Registrar Entrega/Servicio')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default memo(EntregaServicioForm);

