'use client';
import { Search as SearchIcon, MeetingRoom as MeetingRoomIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Cancel as CancelIcon, Add as AddIcon, ExitToApp as ExitToAppIcon, Refresh as RefreshIcon, Edit as EditIcon, Visibility as VisibilityIcon, FirstPage as FirstPageIcon, LastPage as LastPageIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, CircularProgress, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Select, MenuItem, FormControl, InputLabel, Dialog, DialogTitle, DialogContent, DialogActions, Alert, AlertTitle, Pagination } from '@mui/material';
import { useEffect, useState, useCallback, useMemo, memo } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { entregasServiciosService, EntregaServicio } from '@/app/services/entregas-servicios.service';
import { dashboardService } from '@/app/services/dashboard.service';
import ObservacionesModal from '@/app/components/common/ObservacionesModal';
import TableSkeleton from '@/app/components/common/TableSkeleton';

function EntregasServiciosPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [entregas, setEntregas] = useState<EntregaServicio[]>([]);
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [showForm, setShowForm] = useState(false);
  const [selectedEntrega, setSelectedEntrega] = useState<EntregaServicio | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [entregaToExit, setEntregaToExit] = useState<EntregaServicio | null>(null);
  const [showObservacionesModal, setShowObservacionesModal] = useState(false);
  const [observacionesSeleccionadas, setObservacionesSeleccionadas] = useState('');
  const [showResetAlert, setShowResetAlert] = useState(false);
  
  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  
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
    fecha_salida: '',
    hora_salida: '',
  });
  
  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: entregas.length,
    activas: entregas.filter(e => e.estado === 'activa').length,
    completadas: entregas.filter(e => e.estado === 'completada').length,
    canceladas: entregas.filter(e => e.estado === 'cancelada').length,
  }), [entregas]);

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadEntregas = useCallback(async (searchTerm = '') => {
    if (!token) return;

    try {
      setLoading(true);
      console.log('🔍 Cargando entregas y servicios...', { token: !!token, search: searchTerm });
      
      // Cargar todos los datos sin paginación del servidor
      const response = await entregasServiciosService.getAll(token, 1, 1000, searchTerm);
      
      console.log('📊 Respuesta de entregas:', response);
      if (response.success && response.data?.data) {
        console.log('✅ Datos de entregas recibidos:', response.data.data);
        setEntregas(Array.isArray(response.data.data) ? response.data.data : []);
      } else {
        console.log('❌ Error en respuesta de entregas:', response.error);
        setEntregas([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
      }
    } catch (error) {
      console.error('❌ Error al cargar entregas y servicios:', error);
      showToast('Error al cargar entregas y servicios', 'error');
      setEntregas([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  // 🚀 OPTIMIZACIÓN: Carga automática al montar el componente
  useEffect(() => {
    console.log('🔄 useEffect inicial - token:', !!token);
    if (token) {
      loadEntregas();
    }
  }, [token]); // Solo token como dependencia

  // 🚀 OPTIMIZACIÓN: Búsqueda con debounce
  useEffect(() => {
    console.log('🔄 useEffect búsqueda - token:', !!token, 'debouncedSearch:', debouncedSearch);
    if (token && debouncedSearch !== undefined) {
      loadEntregas(debouncedSearch);
    }
  }, [debouncedSearch, token]); // Solo cuando cambia la búsqueda

  const handleVerObservaciones = (observaciones: string) => {
    setObservacionesSeleccionadas(observaciones);
    setShowObservacionesModal(true);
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
      fecha_salida: '',
      hora_salida: '',
    });
    setShowForm(true);
  };

  const handleEdit = (entrega: EntregaServicio) => {
    setSelectedEntrega(entrega);
    
    // Dividir nombre completo de manera más robusta
    const nombreCompleto = entrega.nombre_completo || '';
    const partesNombre = nombreCompleto.trim().split(' ');
    const nombre = partesNombre[0] || '';
    const apellido = partesNombre.slice(1).join(' ') || '';
    
    const newFormData = {
      nombre: nombre,
      apellido: apellido,
      tipo_documento: entrega.tipo_documento || 'RUN',
      documento: entrega.documento || '',
      empresa: entrega.empresa || '',
      ubicacion_destino: entrega.ubicacion_destino || entrega.destino_torre || '',
      email: entrega.email || '',
      telefono: entrega.telefono || '',
      placa: entrega.vehiculo_placa || '',
      motivo_entrega: entrega.motivo_visita || entrega.motivo_entrega || '', // Usar motivo_visita como principal
      observaciones: entrega.observaciones || '',
      requiere_autorizacion: entrega.requiere_autorizacion || false,
      tipo_autorizacion: entrega.tipo_autorizacion || '',
      nombre_autoriza: entrega.nombre_autoriza || entrega.autorizado_por || '',
      ingreso_vehiculo: entrega.ingreso_vehiculo || false,
      tipo_entrega: entrega.tipo_visita || entrega.tipo_entrega || '', // Usar tipo_visita como principal
      requiere_equipamiento: entrega.requiere_equipamiento || false,
      estado: entrega.estado || 'activa',
      fecha_salida: entrega.fecha_salida || '',
      hora_salida: entrega.hora_salida || '',
    };
    
    // Debug: verificar campos requeridos
    console.log('🔍 Debug handleEdit:', {
      entrega: entrega,
      formData: newFormData,
      camposRequeridos: {
        nombre: newFormData.nombre,
        apellido: newFormData.apellido,
        documento: newFormData.documento,
        empresa: newFormData.empresa,
        ubicacion_destino: newFormData.ubicacion_destino,
        motivo_entrega: newFormData.motivo_entrega
      }
    });
    
    setFormData(newFormData);
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validar campos requeridos
    const camposFaltantes = [];
    if (!formData.nombre) camposFaltantes.push('nombre');
    if (!formData.apellido) camposFaltantes.push('apellido');
    if (!formData.documento) camposFaltantes.push('documento');
    if (!formData.empresa) camposFaltantes.push('empresa');
    if (!formData.ubicacion_destino) camposFaltantes.push('ubicacion_destino');
    if (!formData.motivo_entrega) camposFaltantes.push('motivo_entrega');
    
    if (camposFaltantes.length > 0) {
      showToast(`Faltan campos requeridos: ${camposFaltantes.join(', ')}`, 'error');
      return;
    }

    try {
      // Preparar datos para envío - Mapeo correcto según estructura de BD
      const entregaData = {
        nombre_completo: `${formData.nombre} ${formData.apellido}`.trim(),
        tipo_documento: formData.tipo_documento,
        documento: formData.documento,
        empresa: formData.empresa,
        ubicacion_destino: formData.ubicacion_destino,
        destino_torre: formData.ubicacion_destino, // Mapeo para destino_torre
        destino_apartamento: '', // Campo adicional de la BD
        email: formData.email,
        telefono: formData.telefono,
        vehiculo_placa: formData.placa,
        vehiculo_modelo: '', // Campo adicional de la BD
        vehiculo_color: '', // Campo adicional de la BD
        motivo_visita: formData.motivo_entrega, // Campo correcto en la BD
        tipo_visita: formData.tipo_entrega, // Campo correcto en la BD
        observaciones: formData.observaciones,
        requiere_autorizacion: formData.requiere_autorizacion,
        tipo_autorizacion: formData.tipo_autorizacion,
        nombre_autoriza: formData.nombre_autoriza,
        autorizado_por: formData.nombre_autoriza, // Campo adicional de la BD
        ingreso_vehiculo: formData.ingreso_vehiculo,
        requiere_equipamiento: formData.requiere_equipamiento,
        estado: formData.estado,
        // Manejar fechas según el tipo de operación
        ...(selectedEntrega?.id ? {
          // EDICIÓN: Manejar fechas según el estado
          ...(formData.estado === 'activa' && selectedEntrega.estado === 'completada' ? {
            // Si cambia de completada a activa, resetear hora de salida
            fecha_salida: null,
            hora_salida: null
          } : {
            // Mantener fechas de salida existentes o usar las del formulario
            fecha_salida: formData.fecha_salida || null,
            hora_salida: formData.hora_salida || null
          })
        } : {
          // NUEVA ENTREGA: usar fecha/hora actual en zona horaria local
          fecha_entrada: new Date().toISOString().split('T')[0], // YYYY-MM-DD en zona horaria local
          hora_entrada: new Date().toTimeString().split(' ')[0].substring(0, 5) // HH:MM en zona horaria local
        })
      };

      // Debug: mostrar datos que se van a enviar
      const isResettingHoraSalida = selectedEntrega?.id && 
        formData.estado === 'activa' && 
        selectedEntrega.estado === 'completada';
        
      console.log('🔍 Debug handleSubmit:', {
        selectedEntrega: selectedEntrega,
        entregaData: entregaData,
        isUpdate: !!selectedEntrega?.id,
        isResettingHoraSalida: isResettingHoraSalida,
        estadoAnterior: selectedEntrega?.estado,
        estadoNuevo: formData.estado
      });
      
      if (isResettingHoraSalida) {
        console.log('🔄 Reseteando hora de salida: completada → activa');
      }

      let response;
      if (selectedEntrega?.id) {
        console.log('📝 Actualizando entrega ID:', selectedEntrega.id);
        response = await entregasServiciosService.update(selectedEntrega.id, entregaData as any, token);
      } else {
        console.log('➕ Creando nueva entrega');
        response = await entregasServiciosService.create(entregaData as any, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedEntrega(null);
        setShowResetAlert(false);
        loadEntregas(debouncedSearch); // Usar el término de búsqueda actual
        showToast(selectedEntrega ? 'Entrega/servicio actualizado exitosamente' : 'Entrega/servicio registrado exitosamente', 'success');
        
        // Invalidar caché del dashboard
        dashboardService.invalidateStatsCache();
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar entrega/servicio:', error);
      showToast('Error al guardar la entrega/servicio', 'error');
    }
  };

  const handleRegistrarSalida = (entrega: EntregaServicio) => {
    setEntregaToExit(entrega);
    setShowConfirmDialog(true);
  };

  const confirmRegistrarSalida = async () => {
    if (!token || !entregaToExit?.id) return;

    try {
      const response = await entregasServiciosService.registrarSalida(entregaToExit.id, token);
      
      if (response.success) {
        setShowConfirmDialog(false);
        setEntregaToExit(null);
        loadEntregas(debouncedSearch); // Usar el término de búsqueda actual
        showToast('Salida registrada exitosamente', 'success');
        
        // Invalidar caché del dashboard
        dashboardService.invalidateStatsCache();
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al registrar salida:', error);
      showToast('Error al registrar la salida', 'error');
    }
  };

  const cancelRegistrarSalida = () => {
    setShowConfirmDialog(false);
    setEntregaToExit(null);
  };

  // Lógica de paginación local
  const totalEntregas = entregas.length;
  const totalPages = Math.ceil(totalEntregas / rowsPerPage);
  const indexOfFirstRow = (currentPage - 1) * rowsPerPage;
  const indexOfLastRow = Math.min(indexOfFirstRow + rowsPerPage, totalEntregas);
  const currentEntregas = entregas.slice(indexOfFirstRow, indexOfLastRow);

  // Funciones para manejar paginación
  const handleChangePage = (_event: unknown, newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleChangeRowsPerPage = (event: any) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset a la primera página
  };

  const handleFirstPage = () => {
    setCurrentPage(1);
  };

  const handleLastPage = () => {
    setCurrentPage(totalPages);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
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
          <Tooltip title="Actualizar lista">
            <IconButton
              onClick={() => loadEntregas(debouncedSearch)}
              disabled={loading}
              sx={{ 
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
                '&:disabled': {
                  bgcolor: 'action.disabled',
                  color: 'action.disabled',
                }
              }}
            >
              <RefreshIcon sx={{ 
                animation: loading ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' }
                }
              }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={8} columns={10} showHeader={true} />
      ) : (
      <TableContainer 
        component={Paper}
        data-testid="entregas-table"
        sx={{ 
          overflowX: 'auto',
          // 📱 OPTIMIZACIONES MOBILE
          touchAction: 'pan-x', // Permitir scroll horizontal en mobile
          WebkitOverflowScrolling: 'touch', // Scroll suave en iOS
          '& .MuiTable-root': {
            minWidth: { xs: 800, sm: 'auto' }
          },
          // Mejorar scroll en mobile
          '&::-webkit-scrollbar': {
            height: { xs: 6, sm: 8 },
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0,0,0,0.1)',
            borderRadius: 3,
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.3)',
            borderRadius: 3,
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.5)',
            },
          },
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow sx={{ 
              bgcolor: 'grey.50',
              '& .MuiTableCell-head': {
                bgcolor: 'grey.50',
                fontWeight: 'bold',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                color: 'text.primary',
                borderBottom: '2px solid',
                borderBottomColor: 'grey.300',
                py: { xs: 1, sm: 2 },
                px: { xs: 1, sm: 2 }
              }
            }}>
              <TableCell>Nombre Completo</TableCell>
              <TableCell>Tipo y Número de Documento</TableCell>
              <TableCell>Empresa</TableCell>
              <TableCell>Vehículo</TableCell>
              <TableCell>Fecha Entrega</TableCell>
              <TableCell>Hora Entrada</TableCell>
              <TableCell>Hora Salida</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Observaciones</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {currentEntregas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    No se encontraron entregas y servicios
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva entrega/servicio
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              currentEntregas.map((entrega) => (
                <TableRow 
                  key={entrega.id} 
                  hover
                  sx={{
                    '& .MuiTableCell-root': {
                      py: 2,
                      px: 2,
                      borderBottom: '1px solid',
                      borderBottomColor: 'grey.200'
                    }
                  }}
                >
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium', lineHeight: 1.4 }}>
                      {entrega.nombre_completo}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        {entrega.tipo_documento}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {entrega.documento}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                      {entrega.empresa || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {entrega.vehiculo_placa ? (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          {entrega.vehiculo_placa}
                        </Typography>
                        {entrega.vehiculo_modelo && (
                          <Typography variant="caption" color="text.secondary">
                            {entrega.vehiculo_modelo}
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">-</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{entrega.fecha_entrada}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {entrega.hora_entrada || 'No registrada'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {entrega.hora_salida || 'No registrada'}
                    </Typography>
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
                  <TableCell align="center">
                    {entrega.observaciones ? (
                      <Tooltip title="Ver observaciones">
                        <IconButton 
                          size="small" 
                          color="primary"
                          onClick={() => handleVerObservaciones(entrega.observaciones)}
                          sx={{ 
                            '&:hover': {
                              backgroundColor: 'primary.light',
                              color: 'white'
                            }
                          }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        -
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: 100, maxWidth: 120 }}>
                    <Box sx={{ 
                      display: 'flex', 
                      justifyContent: 'center', 
                      alignItems: 'center',
                      gap: 1,
                      minHeight: 40,
                      width: '100%'
                    }}>
                      {/* Botón Editar - Siempre visible */}
                      <Tooltip title="Editar">
                        <IconButton 
                          size="small" 
                          color="primary" 
                          onClick={() => handleEdit(entrega)}
                          sx={{ minWidth: 32, minHeight: 32 }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      
                      {/* Segundo botón - SIEMPRE VISIBLE */}
                      {(() => {
                        const estado = entrega.estado?.toLowerCase() || '';
                        
                        if (estado === 'activa') {
                          return (
                        <Tooltip title="Registrar salida">
                          <IconButton 
                            size="small" 
                            color="success"
                            onClick={() => handleRegistrarSalida(entrega)}
                            sx={{ minWidth: 32, minHeight: 32 }}
                          >
                            <ExitToAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                          );
                        } else if (estado === 'completada') {
                          return (
                            <Tooltip title="Completada">
                              <IconButton 
                                size="small" 
                                color="default"
                                disabled
                                sx={{ minWidth: 32, minHeight: 32 }}
                              >
                                <CheckCircleIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          );
                        } else if (estado === 'cancelada') {
                          return (
                            <Tooltip title="Cancelada">
                              <IconButton 
                                size="small" 
                                color="default"
                                disabled
                                sx={{ minWidth: 32, minHeight: 32 }}
                              >
                                <CancelIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          );
                        } else {
                          // Estado desconocido o null - mostrar botón de salida por defecto
                          return (
                            <Tooltip title="Registrar salida">
                              <IconButton 
                                size="small" 
                                color="warning"
                                onClick={() => handleRegistrarSalida(entrega)}
                                sx={{ minWidth: 32, minHeight: 32 }}
                              >
                                <ExitToAppIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          );
                        }
                      })()}
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      {/* Paginación */}
      <Paper sx={{ mt: 2, p: 2 }}>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2
        }}>
          {/* Información de paginación */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Mostrando {indexOfFirstRow + 1} - {indexOfLastRow} de {totalEntregas} entregas
            </Typography>
            <FormControl size="small" sx={{ minWidth: 80 }}>
              <InputLabel>Filas</InputLabel>
              <Select
                value={rowsPerPage.toString()}
                onChange={handleChangeRowsPerPage}
                label="Filas"
              >
                <MenuItem value={5}>5</MenuItem>
                <MenuItem value={10}>10</MenuItem>
                <MenuItem value={25}>25</MenuItem>
                <MenuItem value={50}>50</MenuItem>
                <MenuItem value={100}>100</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Controles de paginación */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title="Primera página">
              <IconButton
                onClick={handleFirstPage}
                disabled={currentPage === 1 || loading}
                size="small"
              >
                <FirstPageIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Página anterior">
              <IconButton
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || loading}
                size="small"
              >
                <ChevronLeftIcon />
              </IconButton>
            </Tooltip>

            <Typography variant="body2" sx={{ mx: 2, minWidth: 100, textAlign: 'center' }}>
              Página {currentPage} de {totalPages}
            </Typography>

            <Tooltip title="Página siguiente">
              <IconButton
                onClick={handleNextPage}
                disabled={currentPage === totalPages || loading}
                size="small"
              >
                <ChevronRightIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Última página">
              <IconButton
                onClick={handleLastPage}
                disabled={currentPage === totalPages || loading}
                size="small"
              >
                <LastPageIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Paginación numérica */}
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Pagination
              count={totalPages}
              page={currentPage}
              onChange={handleChangePage}
              color="primary"
              size="small"
              showFirstButton
              showLastButton
              disabled={loading}
            />
          </Box>
        )}
      </Paper>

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
          {selectedEntrega ? 'Editar Entrega/Servicio' : 'Nueva Entrega/Servicio'}
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 2, sm: 3 } }}>
          {/* Alert para reset de hora de salida */}
          {showResetAlert && (
            <Alert severity="info" sx={{ mb: 2 }}>
              <AlertTitle>Hora de salida reseteada</AlertTitle>
              Al cambiar el estado de "Completada" a "Activa", la hora de salida se ha reseteado automáticamente.
            </Alert>
          )}
          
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
                  onChange={(e) => {
                    const nuevoEstado = e.target.value;
                    const estadoAnterior = selectedEntrega?.estado;
                    
                    // Si cambia de completada a activa, resetear hora de salida
                    if (nuevoEstado === 'activa' && estadoAnterior === 'completada') {
                      setFormData({ 
                        ...formData, 
                        estado: nuevoEstado,
                        fecha_salida: '',
                        hora_salida: ''
                      });
                      setShowResetAlert(true);
                      console.log('🔄 Estado cambiado de completada a activa - reseteando hora de salida');
                    } else {
                      setFormData({ ...formData, estado: nuevoEstado });
                      setShowResetAlert(false);
                    }
                  }}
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
            onClick={() => {
              setShowForm(false);
              setShowResetAlert(false);
            }} 
            variant="outlined"
            sx={{ 
              minWidth: { xs: '100%', sm: 120 },
              order: { xs: 2, sm: 1 }
            }}
          >
            CANCELAR
          </Button>
          {(() => {
            const isDisabled = !formData.nombre?.trim() || 
              !formData.apellido?.trim() || 
              !formData.documento?.trim() || 
              !formData.empresa?.trim() || 
              !formData.ubicacion_destino?.trim() || 
              !formData.motivo_entrega?.trim();
            
            // Debug: mostrar estado del botón
            console.log('🔍 Debug botón actualizar:', {
              formData: formData,
              isDisabled: isDisabled,
              campos: {
                nombre: formData.nombre?.trim(),
                apellido: formData.apellido?.trim(),
                documento: formData.documento?.trim(),
                empresa: formData.empresa?.trim(),
                ubicacion_destino: formData.ubicacion_destino?.trim(),
                motivo_entrega: formData.motivo_entrega?.trim()
              }
            });
            
            return (
              <Button 
                onClick={handleSubmit} 
                variant="contained"
                disabled={isDisabled}
                sx={{ 
                  minWidth: { xs: '100%', sm: 200 }, 
                  bgcolor: 'grey.600', 
                  '&:hover': { bgcolor: 'grey.700' },
                  order: { xs: 1, sm: 2 }
                }}
              >
                {selectedEntrega ? 'ACTUALIZAR ENTREGA/SERVICIO' : 'REGISTRAR ENTREGA/SERVICIO'}
              </Button>
            );
          })()}
        </DialogActions>
      </Dialog>

      {/* Modal de Confirmación para Registrar Salida */}
      <Dialog 
        open={showConfirmDialog} 
        onClose={cancelRegistrarSalida}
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
          bgcolor: 'warning.main', 
          color: 'white', 
          textAlign: 'center', 
          py: 2,
          fontSize: '1.25rem',
          fontWeight: 'bold'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
            <ExitToAppIcon />
            Confirmar Registro de Salida
          </Box>
        </DialogTitle>
        
        <DialogContent sx={{ p: 3 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            <AlertTitle>¿Está seguro de registrar la salida?</AlertTitle>
            Esta acción marcará la entrega/servicio como completada y registrará la hora de salida actual.
          </Alert>
          
          {entregaToExit && (
            <Box sx={{ 
              bgcolor: 'grey.50', 
              p: 2, 
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'grey.200'
            }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Detalles de la entrega/servicio:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="body2">
                  <strong>Nombre:</strong> {entregaToExit.nombre_completo}
                </Typography>
                <Typography variant="body2">
                  <strong>Empresa:</strong> {entregaToExit.empresa || 'No especificada'}
                </Typography>
                <Typography variant="body2">
                  <strong>Estado actual:</strong> {entregaToExit.estado}
                </Typography>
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
            onClick={cancelRegistrarSalida}
            variant="outlined"
            color="inherit"
            sx={{ 
              minWidth: 120,
              borderColor: 'grey.400',
              color: 'text.secondary'
            }}
          >
            Cancelar
          </Button>
          <Button 
            onClick={confirmRegistrarSalida}
            variant="contained"
            color="success"
            sx={{ 
              minWidth: 120,
              bgcolor: 'success.main',
              '&:hover': {
                bgcolor: 'success.dark'
              }
            }}
            startIcon={<ExitToAppIcon />}
          >
            Registrar Salida
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modal de Observaciones */}
      <ObservacionesModal
        open={showObservacionesModal}
        onClose={() => setShowObservacionesModal(false)}
        observaciones={observacionesSeleccionadas}
        title="Observaciones de la Entrega/Servicio"
      />
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(EntregasServiciosPage);
