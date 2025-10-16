'use client';
import { Search as SearchIcon, Book as BookIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Cancel as CancelIcon, Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, SearchIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel } from '@mui/material';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';

// import { useAuth } from '@/app/context/AuthContext'; // Comentado: imports no utilizados
// import { useToast } from '@/app/components/common/Toast'; // Comentado: imports no utilizados
// import { useDebounce } from '@/app/lib/hooks/useDebounce'; // Comentado: imports no utilizados
// import { visitasService, Visita } from '@/app/services/visitas.service'; // Comentado: imports no utilizados
import TableSkeleton from '@/app/components/common/TableSkeleton';
import LoadDataButton from '@/app/components/common/LoadDataButton';

function VisitasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedVisita, setSelectedVisita] = useState<Visita | null>(null);
  const [initialLoad, setInitialLoad] = useState(false); // 🚀 OPTIMIZACIÓN: Control de carga inicial
  
  // Form data
  const [formData, setFormData] = useState({
    nombre: '',
    apellidos: '',
    documento_identidad: '',
    tipo_documento: 'RUN',
    departamento_visita: '',
    ingreso_vehiculo: false,
    observaciones: '',
  });

  // 🚀 OPTIMIZACIÓN: Lazy loading – no cargar automáticamente; ofrecer botón explícito
  useEffect(() => {
    if (token && initialLoad) {
      loadVisitas();
    }
  }, [token, initialLoad]);

  // 🚀 OPTIMIZACIÓN: Cargar bajo demanda cuando hay búsqueda y ya se inició explícitamente
  useEffect(() => {
    if (initialLoad) {
      loadVisitas();
    }
  }, [debouncedSearch]);

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadVisitas = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      // 🚀 OPTIMIZACIÓN: Cargar solo 10 registros inicialmente
      const response = await visitasService.getAll(token, 1, 10, debouncedSearch);

      if (response.success && response.data?.data) {
        setVisitas(response.data.data);
      } else {
        setVisitas([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
      }
    } catch (error) {
      console.error('Error al cargar visitas:', error);
      showToast('Error al cargar visitas', 'error');
      setVisitas([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
    } finally {
      setLoading(false);
    }
  }, [token, debouncedSearch, showToast]);

  const handleCreate = () => {
    setSelectedVisita(null);
    setFormData({
      nombre: '',
      apellidos: '',
      documento_identidad: '',
      tipo_documento: 'RUN',
      departamento_visita: '',
      ingreso_vehiculo: false,
      observaciones: '',
    });
    setShowForm(true);
  };

  const handleEdit = (visita: Visita) => {
    setSelectedVisita(visita);
    setFormData({
      nombre: (visita as any).nombre || '',
      apellidos: (visita as any).apellidos || '',
      documento_identidad: (visita as any).documento_identidad || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      departamento_visita: (visita as any).departamento_visita || '',
      ingreso_vehiculo: (visita as any).ingreso_vehiculo || false,
      observaciones: (visita as any).observaciones || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validaciones
    if (!formData.nombre || !formData.documento_identidad || !formData.departamento_visita) {
      showToast('Por favor completa todos los campos obligatorios', 'error');
      return;
    }

    try {
      let response;
      if (selectedVisita?.id) {
        response = await visitasService.update(selectedVisita.id, formData as any, token);
      } else {
        response = await visitasService.create(formData as any, token);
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

  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: visitas.length,
    activas: visitas.filter(v => v.estado === 'activa').length,
    completadas: visitas.filter(v => v.estado === 'completada').length,
    canceladas: visitas.filter(v => v.estado === 'cancelada').length,
  }), [visitas]);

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
                Total de Visitas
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
              <BookIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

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
                Visitas Activas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'success.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.activas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(76, 175, 80, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <CheckCircleIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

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
                Visitas Completadas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'warning.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.completadas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(255, 152, 0, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <LoginIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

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
                Visitas Canceladas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'error.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.canceladas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(244, 67, 54, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <CancelIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'error.main' }} />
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
            placeholder="Buscar por nombre, documento o departamento..."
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
            NUEVA VISITA
          </Button>
        </Box>
      </Paper>

      {/* Table */}
      {/* 🚀 Optimización: Gateo de carga inicial con LoadDataButton */}
      {!initialLoad ? (
        <LoadDataButton
          onLoad={() => setInitialLoad(true)}
          loading={loading}
          hasData={visitas.length > 0}
          dataCount={visitas.length}
          title="Cargar Visitas"
        />
      ) : loading ? (
        <TableSkeleton rows={8} columns={9} showHeader={true} />
      ) : (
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
            {visitas.length === 0 ? (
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
                      {(visita as any).nombre_visitante}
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
                      {(visita as any).observaciones || '-'}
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
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Filas por página: 10 &nbsp;&nbsp; 0-0 de {stats.total}
        </Typography>
      </Box>

      {/* Form Modal */}
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ 
          bgcolor: 'primary.main', 
          color: 'white', 
          fontWeight: 'bold',
          fontSize: { xs: '1rem', sm: '1.2rem' },
          p: { xs: 2, sm: 3 }
        }}>
          {selectedVisita ? 'Editar Visita' : 'Nueva Visita'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, 
            gap: { xs: 1.5, sm: 2 }, 
            pt: 2 
          }}>
            {/* Columna izquierda */}
            <TextField
              fullWidth
              label="Nombre *"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Apellidos"
              value={formData.apellidos}
              onChange={(e) => setFormData({ ...formData, apellidos: e.target.value })}
            />
            <TextField
              fullWidth
              label="Documento de Identidad *"
              value={formData.documento_identidad}
              onChange={(e) => setFormData({ ...formData, documento_identidad: e.target.value })}
              required
            />
            
            {/* Columna derecha */}
            <FormControl fullWidth>
              <InputLabel>Tipo de Documento *</InputLabel>
              <Select
                value={formData.tipo_documento}
                onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                label="Tipo de Documento *"
                required
              >
                <MenuItem value="RUN">RUN</MenuItem>
                <MenuItem value="DNI">DNI</MenuItem>
                <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                <MenuItem value="Otro">Otro</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Departamento que visita *"
              value={formData.departamento_visita}
              onChange={(e) => setFormData({ ...formData, departamento_visita: e.target.value })}
              required
            />
          </Box>

          {/* Checkbox para vehículo */}
          <Box sx={{ 
            mt: { xs: 1.5, sm: 2 }, 
            mb: { xs: 1.5, sm: 2 } 
          }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.ingreso_vehiculo}
                  onChange={(e) => setFormData({ ...formData, ingreso_vehiculo: e.target.checked })}
                />
              }
              label="Ingreso con vehículo"
            />
          </Box>

          {/* Campo de observaciones */}
          <TextField
            fullWidth
            label="Observaciones"
            value={formData.observaciones}
            onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
            multiline
            rows={4}
            sx={{ mt: { xs: 1.5, sm: 2 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>CANCELAR</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedVisita ? 'ACTUALIZAR' : 'REGISTRAR VISITA'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(VisitasPage);
