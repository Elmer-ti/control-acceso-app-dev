'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { visitasService, Visita } from '@/app/services/visitas.service';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  Book as BookIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Login as LoginIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';

export default function VisitasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedVisita, setSelectedVisita] = useState<Visita | null>(null);
  const [estadoFilter, setEstadoFilter] = useState('');
  
  // Form data
  const [formData, setFormData] = useState({
    residente_id: 1,
    nombre_visitante: '',
    documento_visitante: '',
    tipo_documento: 'RUN',
    telefono_visitante: '',
    vehiculo_placa: '',
    vehiculo_modelo: '',
    fecha_visita: new Date().toISOString().split('T')[0],
    hora_entrada: '',
    hora_salida: '',
    observaciones: '',
  });

  useEffect(() => {
    loadVisitas();
  }, [token, search, estadoFilter]);

  const loadVisitas = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await visitasService.getAll(token, 1, 50, search, estadoFilter);

      if (response.success && response.data?.data) {
        setVisitas(response.data.data);
      }
    } catch (error) {
      console.error('Error al cargar visitas:', error);
      showToast('Error al cargar visitas', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedVisita(null);
    setFormData({
      residente_id: 1,
      nombre_visitante: '',
      documento_visitante: '',
      tipo_documento: 'RUN',
      telefono_visitante: '',
      vehiculo_placa: '',
      vehiculo_modelo: '',
      fecha_visita: new Date().toISOString().split('T')[0],
      hora_entrada: '',
      hora_salida: '',
      observaciones: '',
    });
    setShowForm(true);
  };

  const handleEdit = (visita: Visita) => {
    setSelectedVisita(visita);
    setFormData({
      residente_id: visita.residente_id || 1,
      nombre_visitante: visita.nombre_visitante || '',
      documento_visitante: visita.documento_visitante || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      telefono_visitante: visita.telefono_visitante || '',
      vehiculo_placa: visita.vehiculo_placa || '',
      vehiculo_modelo: visita.vehiculo_modelo || '',
      fecha_visita: visita.fecha_visita || '',
      hora_entrada: visita.hora_entrada || '',
      hora_salida: visita.hora_salida || '',
      observaciones: visita.observaciones || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validaciones
    if (!formData.nombre_visitante || !formData.documento_visitante) {
      showToast('Por favor completa todos los campos obligatorios', 'error');
      return;
    }

    try {
      let response;
      if (selectedVisita?.id) {
        response = await visitasService.update(selectedVisita.id, formData as Visita, token);
      } else {
        response = await visitasService.create(formData as Visita, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedVisita(null);
        loadVisitas();
        showToast(selectedVisita ? 'Visita actualizada exitosamente' : 'Visita creada exitosamente', 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar visita:', error);
      showToast('Error al guardar la visita', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;

    if (confirm('¿Estás seguro de que deseas cancelar esta visita?')) {
      try {
        const response = await visitasService.delete(id, token);

        if (response.success) {
          loadVisitas();
          showToast('Visita cancelada exitosamente', 'success');
        } else {
          showToast('Error: ' + response.error, 'error');
        }
      } catch (error) {
        console.error('Error al cancelar visita:', error);
        showToast('Error al cancelar la visita', 'error');
      }
    }
  };

  const stats = {
    total: visitas.length,
    activas: visitas.filter(v => v.estado === 'activa').length,
    completadas: visitas.filter(v => v.estado === 'completada').length,
    canceladas: visitas.filter(v => v.estado === 'cancelada').length,
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <BookIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Libro de Visitas
        </Typography>
      </Box>

          {/* Stats Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Total de Visitas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(25, 118, 210, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <BookIcon sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Visitas Activas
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
                Visitas Completadas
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
                Visitas Canceladas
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
            placeholder="Buscar por nombre, documento o departamento..."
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
              <MenuItem value="programada">Programadas</MenuItem>
              <MenuItem value="activa">Activas</MenuItem>
              <MenuItem value="completada">Completadas</MenuItem>
              <MenuItem value="cancelada">Canceladas</MenuItem>
            </Select>
          </FormControl>
          <TextField
            type="date"
            size="small"
            label="Fecha"
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 180 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{ whiteSpace: 'nowrap' }}
          >
            NUEVA VISITA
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
              <TableCell>Residente</TableCell>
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
                    No se encontraron visitas
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visitas.map((visita) => (
                <TableRow key={visita.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {visita.nombre_visitante}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{visita.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.documento_visitante}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {visita.residente ? `${visita.residente.nombre} ${visita.residente.apellido}` : '-'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.residente?.torre ? `Torre ${visita.residente.torre} - ` : ''}
                      {visita.residente?.apartamento || ''}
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
                    <Typography variant="body2">{visita.fecha_visita}</Typography>
                    {visita.hora_entrada && (
                      <Typography variant="caption" color="text.secondary">
                        {visita.hora_entrada}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {visita.hora_salida ? (
                      <Typography variant="body2">{visita.hora_salida}</Typography>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={visita.estado}
                      size="small"
                      color={
                        visita.estado === 'activa' ? 'success' :
                        visita.estado === 'completada' ? 'default' :
                        visita.estado === 'cancelada' ? 'error' : 'info'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {visita.observaciones || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar">
                      <IconButton size="small" color="primary" onClick={() => handleEdit(visita)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Cancelar">
                      <IconButton 
                        size="small" 
                        color="error"
                        onClick={() => handleDelete(visita.id!)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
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
          {selectedVisita ? 'Editar Visita' : 'Nueva Visita'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Nombre del Visitante"
              value={formData.nombre_visitante}
              onChange={(e) => setFormData({ ...formData, nombre_visitante: e.target.value })}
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
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Número de Documento"
              value={formData.documento_visitante}
              onChange={(e) => setFormData({ ...formData, documento_visitante: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Teléfono"
              value={formData.telefono_visitante}
              onChange={(e) => setFormData({ ...formData, telefono_visitante: e.target.value })}
            />
            <FormControl fullWidth required>
              <InputLabel>Residente</InputLabel>
              <Select
                value={formData.residente_id}
                onChange={(e) => setFormData({ ...formData, residente_id: Number(e.target.value) })}
                label="Residente"
              >
                <MenuItem value={1}>Seleccionar residente...</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Fecha de Visita"
              type="date"
              value={formData.fecha_visita}
              onChange={(e) => setFormData({ ...formData, fecha_visita: e.target.value })}
              InputLabelProps={{ shrink: true }}
              required
            />
            <TextField
              fullWidth
              label="Hora Entrada"
              type="time"
              value={formData.hora_entrada}
              onChange={(e) => setFormData({ ...formData, hora_entrada: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              fullWidth
              label="Hora Salida"
              type="time"
              value={formData.hora_salida}
              onChange={(e) => setFormData({ ...formData, hora_salida: e.target.value })}
              InputLabelProps={{ shrink: true }}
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
              label="Observaciones"
              value={formData.observaciones}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              sx={{ gridColumn: 'span 2' }}
              multiline
              rows={2}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedVisita ? 'Actualizar' : 'Crear Visita'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
