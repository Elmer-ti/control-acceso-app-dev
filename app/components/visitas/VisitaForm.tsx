'use client';
import React, { useEffect, useState, memo } from 'react';
import { TextField, Button, Box, Typography, Select, MenuItem, FormControl, CircularProgress } from '@mui/material';
import { Autocomplete } from '@mui/material';
import { Divider } from '@mui/material';
import { InputLabel } from '@mui/material';
import { DialogActions } from '@mui/material';
import { DialogContent } from '@mui/material';
import { DialogTitle } from '@mui/material';
import { Dialog } from '@mui/material';

import { Save as SaveIcon, Cancel as CancelIcon, Person as PersonIcon, Home as HomeIcon, QrCodeScanner as QrCodeScannerIcon } from '@mui/icons-material';
import { Visita } from '@/app/services/visitas.service';
import { Residente } from '@/app/services/residentes.service';
import { getLocalDateString, getLocalTimeString } from '@/app/utils/date.utils';
import { parseCarnetQR, validateRUT } from '@/app/utils/qr-scanner.utils';
interface VisitaFormProps {
  open: boolean;
  visita?: Visita | null;
  residentes: Residente[];
  onSubmit: (visita: Visita) => void;
  onCancel: () => void;
  loading?: boolean;
}

function VisitaForm({ open, visita, residentes, onSubmit, onCancel, loading = false }: VisitaFormProps) {
  const [formData, setFormData] = useState<Visita>({
    residente_id: 0,
    nombre_visitante: '',
    documento_visitante: '',
    tipo_documento: 'CC',
    telefono_visitante: '',
    fecha_visita: getLocalDateString(new Date()),
    hora_entrada: getLocalTimeString(new Date()),
    estado: 'activa',
    observaciones: '',
    vehiculo_placa: '',
    vehiculo_modelo: '',
    vehiculo_color: '',
  });
  const [qrScannerActive, setQrScannerActive] = useState(false);
  const [qrError, setQrError] = useState<string>('');

  useEffect(() => {
    if (visita) {
      setFormData(visita);
    } else {
      setFormData({
        residente_id: 0,
        nombre_visitante: '',
        documento_visitante: '',
        tipo_documento: 'CC',
        telefono_visitante: '',
        fecha_visita: getLocalDateString(new Date()),
        hora_entrada: getLocalTimeString(new Date()),
        estado: 'activa',
        observaciones: '',
        vehiculo_placa: '',
        vehiculo_modelo: '',
        vehiculo_color: '',
      });
    }
  }, [visita, open]);

  const handleChange = (field: keyof Visita, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleQRScan = (qrData: string) => {
    setQrError('');

    if (!qrData.trim()) {
      return;
    }

    const parsedData = parseCarnetQR(qrData);

    if (!parsedData) {
      setQrError('No se pudo leer el código QR. Verifique el formato.');
      return;
    }

    // Validar RUT
    if (!validateRUT(parsedData.run)) {
      setQrError('El RUT escaneado no es válido.');
      return;
    }

    // Actualizar campos del formulario
    setFormData(prev => ({
      ...prev,
      documento_visitante: parsedData.documento,
      tipo_documento: parsedData.tipo_documento,
    }));

    setQrScannerActive(false);
    setQrError('');
  };

  const handleQRInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const input = e.currentTarget;
      handleQRScan(input.value);
      input.value = '';
    }
  };

  const handleSubmit = () => {
    onSubmit(formData);
  };

  const getResidenteLabel = (residente: Residente) =>
    `${residente.nombre} ${residente.apellido_paterno}${residente.apellido_materno ? ` ${residente.apellido_materno}` : ''} - ${residente.numero_residencia || residente.direccion_residencia || 'Sin dirección'}`;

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
        {visita ? 'Detalles de Visita' : 'Nueva Visita Programada'}
      </DialogTitle>

      <DialogContent dividers data-testid="visita-form">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 1 }}>
          {/* Selección de Residente */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <HomeIcon />
              Residente
            </Typography>
            <Autocomplete
              options={residentes}
              getOptionLabel={getResidenteLabel}
              value={residentes.find(r => r.id === formData.residente_id) || null}
              onChange={(_, newValue) => {
                handleChange('residente_id', newValue?.id || 0);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Seleccionar Residente"
                  required
                  error={!formData.residente_id}
                  helperText={!formData.residente_id ? 'Debe seleccionar un residente' : ''}
                />
              )}
              disabled={loading}
            />
          </Box>

          <Divider />

          {/* Información del Visitante */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <PersonIcon />
              Información del Visitante
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Botón y campo de escaneo QR */}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                <Button
                  variant={qrScannerActive ? 'contained' : 'outlined'}
                  startIcon={<QrCodeScannerIcon />}
                  onClick={() => setQrScannerActive(!qrScannerActive)}
                  disabled={loading}
                  color={qrScannerActive ? 'primary' : 'inherit'}
                >
                  {qrScannerActive ? 'Escaneando...' : 'Escanear Carnet'}
                </Button>
                {qrScannerActive && (
                  <TextField
                    autoFocus
                    placeholder="Escanee el código QR del carnet aquí..."
                    onKeyPress={handleQRInputKeyPress}
                    disabled={loading}
                    sx={{ flex: 1, minWidth: 250 }}
                    helperText="Escanee el carnet y presione Enter"
                  />
                )}
              </Box>
              {qrError && (
                <Typography color="error" variant="body2" sx={{ mt: -1 }}>
                  {qrError}
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  label="Nombre Completo"
                  value={formData.nombre_visitante}
                  onChange={(e) => handleChange('nombre_visitante', e.target.value)}
                  required
                  fullWidth
                  disabled={loading}
                  sx={{ minWidth: 200 }}
                />
                <TextField
                  label="Documento"
                  value={formData.documento_visitante}
                  onChange={(e) => handleChange('documento_visitante', e.target.value)}
                  required
                  disabled={loading}
                  sx={{ minWidth: 150 }}
                />
                <FormControl sx={{ minWidth: 120 }}>
                  <InputLabel>Tipo Doc.</InputLabel>
                  <Select
                    value={formData.tipo_documento}
                    onChange={(e) => handleChange('tipo_documento', e.target.value)}
                    label="Tipo Doc."
                    disabled={loading}
                  >
                    <MenuItem value="CC">Cédula</MenuItem>
                    <MenuItem value="TI">Tarjeta Identidad</MenuItem>
                    <MenuItem value="PA">Pasaporte</MenuItem>
                    <MenuItem value="CE">Cédula Extranjería</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <TextField
                label="Teléfono"
                value={formData.telefono_visitante}
                onChange={(e) => handleChange('telefono_visitante', e.target.value)}
                disabled={loading}
                sx={{ maxWidth: 200 }}
              />
            </Box>
          </Box>

          <Divider />

          {/* Información de la Visita */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Información de la Visita
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  label="Fecha de Visita"
                  type="date"
                  value={formData.fecha_visita}
                  onChange={(e) => handleChange('fecha_visita', e.target.value)}
                  required
                  disabled={loading}
                  InputLabelProps={{ shrink: true }}
                  sx={{ minWidth: 150 }}
                />
                <TextField
                  label="Hora de Entrada"
                  type="time"
                  value={formData.hora_entrada}
                  onChange={(e) => handleChange('hora_entrada', e.target.value)}
                  disabled={loading}
                  InputLabelProps={{ shrink: true }}
                  sx={{ minWidth: 150 }}
                />
                <FormControl sx={{ minWidth: 120 }}>
                  <InputLabel>Estado</InputLabel>
                  <Select
                    value={formData.estado}
                    onChange={(e) => handleChange('estado', e.target.value)}
                    label="Estado"
                    disabled={loading}
                  >
                    <MenuItem value="activa">Activa</MenuItem>
                    <MenuItem value="completada">Completada</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </Box>

          <Divider />

          {/* Información del Vehículo */}
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Información del Vehículo (Opcional)
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  label="Placa"
                  value={formData.vehiculo_placa}
                  onChange={(e) => handleChange('vehiculo_placa', e.target.value)}
                  disabled={loading}
                  sx={{ minWidth: 120 }}
                />
                <TextField
                  label="Modelo"
                  value={formData.vehiculo_modelo}
                  onChange={(e) => handleChange('vehiculo_modelo', e.target.value)}
                  disabled={loading}
                  sx={{ minWidth: 150 }}
                />
                <TextField
                  label="Color"
                  value={formData.vehiculo_color}
                  onChange={(e) => handleChange('vehiculo_color', e.target.value)}
                  disabled={loading}
                  sx={{ minWidth: 120 }}
                />
              </Box>
            </Box>
          </Box>

          <Divider />

          {/* Observaciones */}
          <Box>
            <TextField
              label="Observaciones"
              value={formData.observaciones}
              onChange={(e) => handleChange('observaciones', e.target.value)}
              multiline
              rows={3}
              fullWidth
              disabled={loading}
            />
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          onClick={onCancel}
          disabled={loading}
          startIcon={<CancelIcon />}
          variant="outlined"
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={loading || !formData.residente_id || !formData.nombre_visitante || !formData.documento_visitante}
          startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
          variant="contained"
        >
          {loading ? 'Guardando...' : (visita ? 'Actualizar' : 'Crear')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default memo(VisitaForm);
