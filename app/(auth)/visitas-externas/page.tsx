'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { visitasExternasService, VisitaExterna } from '@/app/services/visitas-externas.service';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  MeetingRoom as MeetingRoomIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Visibility as VisibilityIcon,
  ExitToApp as ExitToAppIcon,
  Refresh as RefreshIcon,
  Login as LoginIcon,
} from '@mui/icons-material';

export default function VisitasExternasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<VisitaExterna[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedVisita, setSelectedVisita] = useState<VisitaExterna | null>(null);
  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('');
  
  // Form fields
  const [formData, setFormData] = useState({
    nombre_completo: '',
    tipo_documento: 'RUN',
    documento: '',
    empresa: '',
    vehiculo_placa: '',
    vehiculo_modelo: '',
    motivo_visita: '',
    observaciones: '',
  });
  
  const [stats, setStats] = useState({
    total: 0,
    activas: 0,
    completadas: 0,
    canceladas: 0,
  });

  useEffect(() => {
    loadVisitas();
  }, [token, search, estadoFilter]);

  const loadVisitas = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await visitasExternasService.getAll(token, 1, 100, search, estadoFilter);
      
      if (response.success && response.data?.data) {
        setVisitas(response.data.data);
        
        const total = response.data.data.length;
        const activas = response.data.data.filter((v: VisitaExterna) => v.estado === 'activa').length;
        const completadas = response.data.data.filter((v: VisitaExterna) => v.estado === 'completada').length;
        const canceladas = response.data.data.filter((v: VisitaExterna) => v.estado === 'cancelada').length;
        
        setStats({ total, activas, completadas, canceladas });
      }
    } catch (error) {
      console.error('Error al cargar visitas externas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedVisita(null);
    setFormData({
      nombre_completo: '',
      tipo_documento: 'RUN',
      documento: '',
      empresa: '',
      vehiculo_placa: '',
      vehiculo_modelo: '',
      motivo_visita: '',
      observaciones: '',
    });
    setShowForm(true);
  };

  const handleEdit = (visita: VisitaExterna) => {
    setSelectedVisita(visita);
    setFormData({
      nombre_completo: visita.nombre_completo || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      documento: visita.documento || '',
      empresa: visita.empresa || '',
      vehiculo_placa: visita.vehiculo_placa || '',
      vehiculo_modelo: visita.vehiculo_modelo || '',
      motivo_visita: visita.motivo_visita || '',
      observaciones: visita.observaciones || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    try {
      let response;
      if (selectedVisita?.id) {
        response = await visitasExternasService.update(selectedVisita.id, formData as VisitaExterna, token);
      } else {
        response = await visitasExternasService.create(formData as VisitaExterna, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedVisita(null);
        loadVisitas();
        showToast(selectedVisita ? 'Visita actualizada exitosamente' : 'Visita registrada exitosamente', 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar visita:', error);
      showToast('Error al guardar la visita', 'error');
    }
  };

  const handleRegistrarSalida = async (id: number) => {
    if (!token) return;

    if (confirm('¿Desea registrar la salida de esta visita externa?')) {
      try {
        const response = await visitasExternasService.registrarSalida(id, token);
        
        if (response.success) {
          loadVisitas();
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
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <MeetingRoomIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Visitas Externas
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Total de Visitas Externas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(25, 118, 210, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MeetingRoomIcon sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Visitas Externas Activas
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
                Visitas Externas Completadas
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
                Visitas Externas Canceladas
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

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
          <SearchIcon sx={{ mr: 1 }} /> Filtros y Búsqueda
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Buscar por nombre, documento o empresa..."
            variant="outlined"
            size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1, minWidth: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Estado</InputLabel>
            <Select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
              label="Estado"
            >
              <MenuItem value="">Todos los Estados</MenuItem>
              <MenuItem value="activa">Activas</MenuItem>
              <MenuItem value="completada">Completadas</MenuItem>
              <MenuItem value="cancelada">Canceladas</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{ whiteSpace: 'nowrap' }}
          >
            NUEVA VISITA EXTERNA
          </Button>
          <IconButton color="primary" onClick={loadVisitas}>
            <RefreshIcon />
          </IconButton>
        </Box>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre Completo</TableCell>
              <TableCell>Tipo y Número de Documento</TableCell>
              <TableCell>Empresa</TableCell>
              <TableCell>Vehículo</TableCell>
              <TableCell>Fecha Ingreso</TableCell>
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
                </TableCell>
              </TableRow>
            ) : visitas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    No se encontraron visitas externas
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita externa
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visitas.map((visita) => (
                <TableRow key={visita.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {visita.nombre_completo}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{visita.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.documento}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {visita.empresa || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {visita.vehiculo_placa ? (
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          {visita.vehiculo_placa}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {visita.vehiculo_modelo}
                        </Typography>
                      </Box>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{visita.fecha_entrada}</Typography>
                    {visita.hora_entrada && (
                      <Typography variant="caption" color="text.secondary">
                        {visita.hora_entrada}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {visita.fecha_salida ? (
                      <Box>
                        <Typography variant="body2">{visita.fecha_salida}</Typography>
                        {visita.hora_salida && (
                          <Typography variant="caption" color="text.secondary">
                            {visita.hora_salida}
                          </Typography>
                        )}
                      </Box>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={visita.estado}
                      size="small"
                      color={
                        visita.estado === 'activa' ? 'success' :
                        visita.estado === 'completada' ? 'default' : 'error'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {visita.observaciones || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Ver detalles">
                      <IconButton size="small" color="primary" onClick={() => handleEdit(visita)}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {visita.estado === 'activa' && visita.id && (
                      <Tooltip title="Registrar salida">
                        <IconButton 
                          size="small" 
                          color="success"
                          onClick={() => handleRegistrarSalida(visita.id!)}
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
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedVisita ? 'Detalles de Visita Externa' : 'Nueva Visita Externa'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Nombre Completo"
              value={formData.nombre_completo}
              onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Documento</InputLabel>
              <Select
                value={formData.tipo_documento}
                onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                label="Tipo de Documento"
              >
                <MenuItem value="RUN">RUN</MenuItem>
                <MenuItem value="DNI">DNI</MenuItem>
                <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                <MenuItem value="Otro">Otro</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Número de Documento"
              value={formData.documento}
              onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Empresa"
              value={formData.empresa}
              onChange={(e) => setFormData({ ...formData, empresa: e.target.value })}
            />
            <TextField
              fullWidth
              label="Placa del Vehículo"
              value={formData.vehiculo_placa}
              onChange={(e) => setFormData({ ...formData, vehiculo_placa: e.target.value })}
            />
            <TextField
              fullWidth
              label="Modelo del Vehículo"
              value={formData.vehiculo_modelo}
              onChange={(e) => setFormData({ ...formData, vehiculo_modelo: e.target.value })}
            />
            <TextField
              fullWidth
              label="Motivo de la Visita"
              value={formData.motivo_visita}
              onChange={(e) => setFormData({ ...formData, motivo_visita: e.target.value })}
              sx={{ gridColumn: 'span 2' }}
              multiline
              rows={2}
            />
            <TextField
              fullWidth
              label="Observaciones"
              value={formData.observaciones}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              sx={{ gridColumn: 'span 2' }}
              multiline
              rows={3}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedVisita ? 'Actualizar' : 'Registrar Visita'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
