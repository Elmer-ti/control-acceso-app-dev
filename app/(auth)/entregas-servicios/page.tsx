'use client';
import { Search as SearchIcon, MeetingRoom as MeetingRoomIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Cancel as CancelIcon, Add as AddIcon, ExitToApp as ExitToAppIcon, Refresh as RefreshIcon, Edit as EditIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, CircularProgress, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Select, MenuItem, FormControl, InputLabel, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { entregasServiciosService, EntregaServicio } from '@/app/services/entregas-servicios.service';

export default function EntregasServiciosPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [entregas, setEntregas] = useState<EntregaServicio[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedEntrega, setSelectedEntrega] = useState<EntregaServicio | null>(null);
  const [search, setSearch] = useState('');
  
  // Form fields
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    tipo_documento: 'RUN',
    documento: '',
    empresa: '',
    ubicacion_destino: '',
    email: '',
    telefono: '',
    placa: '',
    motivo_entrega: '',
    observaciones: '',
    requiere_autorizacion: false,
    tipo_autorizacion: '',
    nombre_autoriza: '',
    ingreso_vehiculo: false,
    tipo_entrega: '',
    requiere_equipamiento: false,
    estado: 'activa',
  });
  
  const [stats, setStats] = useState({
    total: 0,
    activas: 0,
    completadas: 0,
    canceladas: 0,
  });

  useEffect(() => {
    loadEntregas();
  }, [token, search]);

  const loadEntregas = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await entregasServiciosService.getAll(token, 1, 100, search);
      
      if (response.success && response.data?.data) {
        setEntregas(response.data.data);
        
        const total = response.data.data.length;
        const activas = response.data.data.filter((v: EntregaServicio) => v.estado === 'activa').length;
        const completadas = response.data.data.filter((v: EntregaServicio) => v.estado === 'completada').length;
        const canceladas = response.data.data.filter((v: EntregaServicio) => v.estado === 'cancelada').length;
        
        setStats({ total, activas, completadas, canceladas });
      }
    } catch (error) {
      console.error('Error al cargar entregas y servicios:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedEntrega(null);
    setFormData({
      nombre: '',
      apellido: '',
      tipo_documento: 'RUN',
      documento: '',
      empresa: '',
      ubicacion_destino: '',
      email: '',
      telefono: '',
      placa: '',
      motivo_entrega: '',
      observaciones: '',
      requiere_autorizacion: false,
      tipo_autorizacion: '',
      nombre_autoriza: '',
      ingreso_vehiculo: false,
      tipo_entrega: '',
      requiere_equipamiento: false,
      estado: 'activa',
    });
    setShowForm(true);
  };

  const handleEdit = (entrega: EntregaServicio) => {
    setSelectedEntrega(entrega);
    setFormData({
      nombre: entrega.nombre_completo?.split(' ')[0] || '',
      apellido: entrega.nombre_completo?.split(' ').slice(1).join(' ') || '',
      tipo_documento: entrega.tipo_documento || 'RUN',
      documento: entrega.documento || '',
      empresa: entrega.empresa || '',
      ubicacion_destino: entrega.destino_torre || '',
      email: entrega.email || '',
      telefono: entrega.telefono || '',
      placa: entrega.vehiculo_placa || '',
      motivo_entrega: entrega.motivo_entrega || '',
      observaciones: entrega.observaciones || '',
      requiere_autorizacion: entrega.requiere_autorizacion || false,
      tipo_autorizacion: entrega.tipo_autorizacion || '',
      nombre_autoriza: entrega.nombre_autoriza || '',
      ingreso_vehiculo: entrega.ingreso_vehiculo || false,
      tipo_entrega: entrega.tipo_entrega || '',
      requiere_equipamiento: entrega.requiere_equipamiento || false,
      estado: entrega.estado || 'activa',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    try {
      // Preparar datos para envío
      const entregaData = {
        nombre_completo: `${formData.nombre} ${formData.apellido}`.trim(),
        tipo_documento: formData.tipo_documento,
        documento: formData.documento,
        empresa: formData.empresa,
        ubicacion_destino: formData.ubicacion_destino,
        email: formData.email,
        telefono: formData.telefono,
        vehiculo_placa: formData.placa,
        motivo_entrega: formData.motivo_entrega,
        observaciones: formData.observaciones,
        requiere_autorizacion: formData.requiere_autorizacion,
        tipo_autorizacion: formData.tipo_autorizacion,
        nombre_autoriza: formData.nombre_autoriza,
        ingreso_vehiculo: formData.ingreso_vehiculo,
        tipo_entrega: formData.tipo_entrega,
        requiere_equipamiento: formData.requiere_equipamiento,
        fecha_entrada: new Date().toISOString().split('T')[0], // Fecha actual
        hora_entrada: new Date().toTimeString().split(' ')[0], // Hora actual
        estado: formData.estado // Estado del formulario
      };

      let response;
      if (selectedEntrega?.id) {
        response = await entregasServiciosService.update(selectedEntrega.id, entregaData as any, token);
      } else {
        response = await entregasServiciosService.create(entregaData as any, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedEntrega(null);
        loadEntregas();
        showToast(selectedEntrega ? 'Entrega/servicio actualizado exitosamente' : 'Entrega/servicio registrado exitosamente', 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar entrega/servicio:', error);
      showToast('Error al guardar la entrega/servicio', 'error');
    }
  };

  const handleRegistrarSalida = async (id: number) => {
    if (!token) return;

    if (confirm('¿Desea registrar la salida de esta entrega/servicio?')) {
      try {
        const response = await entregasServiciosService.registrarSalida(id, token);
        
        if (response.success) {
          loadEntregas();
          showToast('Salida registrada exitosamente', 'success');
        } else {
          showToast('Error: ' + response.error, 'error');
        }
      } catch (error) {
        console.error('Error al registrar salida:', error);
        showToast('Error al registrar la salida', 'error');
      }
    }
  };

  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>

      {/* Stats Cards */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, 
        gap: { xs: 1.5, sm: 2 }, 
        mb: { xs: 2, sm: 2.5 } 
      }}>
        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Total de Entregas y Servicios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5,
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(25, 118, 210, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <MeetingRoomIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Entregas y Servicios Activos
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'success.main' }}>
                {stats.activas}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(76, 175, 80, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircleIcon sx={{ fontSize: 32, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Entregas y Servicios Completados
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'warning.main' }}>
                {stats.completadas}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(255, 152, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LoginIcon sx={{ fontSize: 32, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Entregas y Servicios Cancelados
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'error.main' }}>
                {stats.canceladas}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(244, 67, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CancelIcon sx={{ fontSize: 32, color: 'error.main' }} />
            </Box>
          </Box>
        </Card>
      </Box>

      {/* Search and Actions */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ 
          display: 'flex', 
          gap: { xs: 1, sm: 2 }, 
          flexWrap: 'wrap', 
          alignItems: 'center',
          flexDirection: { xs: 'column', sm: 'row' }
        }}>
          <TextField
            placeholder="Buscar por nombre, documento o empresa..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ 
              flexGrow: 1, 
              minWidth: { xs: '100%', sm: 300 },
              width: { xs: '100%', sm: 'auto' }
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{ 
              whiteSpace: 'nowrap',
              width: { xs: '100%', sm: 'auto' },
              minWidth: { xs: '100%', sm: 'auto' }
            }}
          >
            NUEVA ENTREGA/SERVICIO
          </Button>
          <Tooltip title="Actualizar datos">
            <IconButton 
              onClick={loadEntregas}
              color="primary"
              sx={{ 
                bgcolor: 'primary.light',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.main',
                }
              }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>

      {/* Table */}
      <TableContainer 
        component={Paper}
        sx={{ 
          overflowX: 'auto',
          '& .MuiTable-root': {
            minWidth: { xs: 800, sm: 'auto' }
          }
        }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre Completo</TableCell>
              <TableCell>Tipo y Número de Documento</TableCell>
              <TableCell>Empresa</TableCell>
              <TableCell>Vehículo</TableCell>
              <TableCell>Fecha Entrada</TableCell>
              <TableCell>Fecha Salida</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Observaciones</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                  <CircularProgress />
                  <Typography variant="body2" sx={{ mt: 1 }}>Cargando entregas...</Typography>
                </TableCell>
              </TableRow>
            ) : entregas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    No se encontraron entregas y servicios
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva entrega/servicio
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              entregas.map((entrega) => (
                <TableRow key={entrega.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {entrega.nombre_completo}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{entrega.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {entrega.documento}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {entrega.empresa || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {entrega.vehiculo_placa ? (
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          {entrega.vehiculo_placa}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {entrega.vehiculo_modelo}
                        </Typography>
                      </Box>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{entrega.fecha_entrada}</Typography>
                    {entrega.hora_entrada && (
                      <Typography variant="caption" color="text.secondary">
                        {entrega.hora_entrada}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {entrega.fecha_salida ? (
                      <Box>
                        <Typography variant="body2">{entrega.fecha_salida}</Typography>
                        {entrega.hora_salida && (
                          <Typography variant="caption" color="text.secondary">
                            {entrega.hora_salida}
                          </Typography>
                        )}
                      </Box>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={entrega.estado}
                      size="small"
                      color={
                        entrega.estado === 'activa' ? 'success' :
                        entrega.estado === 'completada' ? 'default' : 'error'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {entrega.observaciones || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar">
                      <IconButton size="small" color="primary" onClick={() => handleEdit(entrega)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {entrega.estado === 'activa' && entrega.id && (
                      <Tooltip title="Registrar salida">
                        <IconButton 
                          size="small" 
                          color="success"
                          onClick={() => handleRegistrarSalida(entrega.id!)}
                        >
                          <ExitToAppIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Filas por página: 10 &nbsp;&nbsp; 0-0 de {stats.total}
        </Typography>
      </Box>

      {/* Form Modal */}
      <Dialog 
        open={showForm} 
        onClose={() => setShowForm(false)} 
        maxWidth="lg" 
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            m: { xs: 1, sm: 2 }
          }
        }}
      >
        <DialogTitle sx={{ 
          bgcolor: 'primary.main', 
          color: 'white', 
          textAlign: 'center', 
          py: { xs: 1.5, sm: 2 },
          fontSize: { xs: '1rem', sm: '1.25rem' }
        }}>
          {selectedEntrega ? 'Detalles de Entrega/Servicio' : 'Nueva Entrega/Servicio'}
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, 
            gap: { xs: 2, sm: 3 }, 
            pt: { xs: 1, sm: 2 } 
          }}>
            {/* Columna Izquierda */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                fullWidth
                label="Nombre *"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                required
              />
              <FormControl fullWidth>
                <InputLabel>Tipo de Documento *</InputLabel>
                <Select
                  value={formData.tipo_documento}
                  onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                  label="Tipo de Documento *"
                >
                  <MenuItem value="RUN">RUN</MenuItem>
                  <MenuItem value="DNI">DNI</MenuItem>
                  <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                  <MenuItem value="Otro">Otro</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Empresa *"
                value={formData.empresa}
                onChange={(e) => setFormData({ ...formData, empresa: e.target.value })}
                required
              />
              <TextField
                fullWidth
                label="Ubicación de Destino *"
                value={formData.ubicacion_destino}
                onChange={(e) => setFormData({ ...formData, ubicacion_destino: e.target.value })}
                required
              />
              <TextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
              <TextField
                fullWidth
                label="Placa"
                value={formData.placa}
                onChange={(e) => setFormData({ ...formData, placa: e.target.value })}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="checkbox"
                  checked={formData.requiere_autorizacion}
                  onChange={(e) => setFormData({ ...formData, requiere_autorizacion: e.target.checked })}
                />
                <Typography variant="body2">Requiere autorización</Typography>
              </Box>
              <FormControl fullWidth>
                <InputLabel>Tipo de autorización</InputLabel>
                <Select
                  value={formData.tipo_autorizacion}
                  onChange={(e) => setFormData({ ...formData, tipo_autorizacion: e.target.value })}
                  label="Tipo de autorización"
                  disabled={!formData.requiere_autorizacion}
                >
                  <MenuItem value="Escrita">Escrita</MenuItem>
                  <MenuItem value="Verbal">Verbal</MenuItem>
                  <MenuItem value="Digital">Digital</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Observaciones"
                value={formData.observaciones}
                onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                multiline
                rows={3}
              />
            </Box>

            {/* Columna Derecha */}
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                fullWidth
                label="Apellido *"
                value={formData.apellido}
                onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                required
              />
              <TextField
                fullWidth
                label="Documento de Identidad *"
                value={formData.documento}
                onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
                required
              />
              <TextField
                fullWidth
                label="Motivo de la Visita *"
                value={formData.motivo_entrega}
                onChange={(e) => setFormData({ ...formData, motivo_entrega: e.target.value })}
                required
              />
              <TextField
                fullWidth
                label="Teléfono"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              />
              <FormControl fullWidth>
                <InputLabel>Estado *</InputLabel>
                <Select
                  value={formData.estado}
                  onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                  label="Estado *"
                >
                  <MenuItem value="activa">Activa</MenuItem>
                  <MenuItem value="completada">Completada</MenuItem>
                  <MenuItem value="cancelada">Cancelada</MenuItem>
                </Select>
              </FormControl>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="checkbox"
                  checked={formData.ingreso_vehiculo}
                  onChange={(e) => setFormData({ ...formData, ingreso_vehiculo: e.target.checked })}
                />
                <Typography variant="body2">Ingreso con vehículo</Typography>
              </Box>
              <FormControl fullWidth>
                <InputLabel>Tipo de Visita</InputLabel>
                <Select
                  value={formData.tipo_entrega}
                  onChange={(e) => setFormData({ ...formData, tipo_entrega: e.target.value })}
                  label="Tipo de Visita"
                >
                  <MenuItem value="Personal">Personal</MenuItem>
                  <MenuItem value="Trabajo">Trabajo</MenuItem>
                  <MenuItem value="Servicio">Servicio</MenuItem>
                  <MenuItem value="Otro">Otro</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Nombre de quien autoriza"
                value={formData.nombre_autoriza}
                onChange={(e) => setFormData({ ...formData, nombre_autoriza: e.target.value })}
              />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <input
                  type="checkbox"
                  checked={formData.requiere_equipamiento}
                  onChange={(e) => setFormData({ ...formData, requiere_equipamiento: e.target.checked })}
                />
                <Typography variant="body2">Requiere equipamiento</Typography>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ 
          p: { xs: 2, sm: 3 }, 
          gap: { xs: 1, sm: 2 },
          flexDirection: { xs: 'column', sm: 'row' }
        }}>
          <Button 
            onClick={() => setShowForm(false)} 
            variant="outlined"
            sx={{ 
              minWidth: { xs: '100%', sm: 120 },
              order: { xs: 2, sm: 1 }
            }}
          >
            CANCELAR
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained"
            disabled={!formData.nombre || !formData.apellido || !formData.documento || !formData.empresa || !formData.ubicacion_destino || !formData.motivo_entrega}
            sx={{ 
              minWidth: { xs: '100%', sm: 200 }, 
              bgcolor: 'grey.600', 
              '&:hover': { bgcolor: 'grey.700' },
              order: { xs: 1, sm: 2 }
            }}
          >
            REGISTRAR ENTREGA/SERVICIO
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
