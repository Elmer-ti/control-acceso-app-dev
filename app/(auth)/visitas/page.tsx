'use client';
import { Search as SearchIcon, Book as BookIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Cancel as CancelIcon, Add as AddIcon, Edit as EditIcon, ExitToApp as ExitToAppIcon, Refresh as RefreshIcon, Visibility as VisibilityIcon, FirstPage as FirstPageIcon, LastPage as LastPageIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel, Alert, AlertTitle, Pagination } from '@mui/material';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { visitasService, Visita } from '@/app/services/visitas.service';
import { dashboardService } from '@/app/services/dashboard.service';
import TableSkeleton from '@/app/components/common/TableSkeleton';
import ObservacionesModal from '@/app/components/common/ObservacionesModal';
import { useSincronizacionVisitas, useSincronizacionEntradasalida } from '@/app/hooks/useSincronizacionVisitas';

function VisitasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedVisita, setSelectedVisita] = useState<Visita | null>(null);
  const [showObservacionesModal, setShowObservacionesModal] = useState(false);
  const [observacionesSeleccionadas, setObservacionesSeleccionadas] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [visitaToExit, setVisitaToExit] = useState<Visita | null>(null);
  const [showResetAlert, setShowResetAlert] = useState(false);
  const [residentes, setResidentes] = useState<any[]>([]);
  
  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  
  // Form data
  const [formData, setFormData] = useState({
    nombre_visitante: '',
    apellido_paterno: '',
    apellido_materno: '',
    documento_visitante: '',
    tipo_documento: 'RUN',
    departamento_visita: '',
    ingreso_vehiculo: false,
    estado: 'activa',
    observaciones: '',
    hora_entrada: '',
    hora_salida: '',
    residente_id: 1, // Valor por defecto temporal
  });

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadVisitas = useCallback(async (searchTerm = '', isAutoUpdate = false) => {
    if (!token) return;

    // 🚀 ACTUALIZACIÓN SILENCIOSA: Solo mostrar loading para actualizaciones manuales
    if (!isAutoUpdate) {
      setLoading(true);
    }
    
    try {
      // Cargar todos los datos sin paginación del servidor
      const response = await visitasService.getAll(token, 1, 1000, searchTerm);

      if (response.success && response.data) {
        setVisitas(Array.isArray(response.data) ? response.data : []);
      } else {
        setVisitas([]);
      }
    } catch (error) {
      // Solo mostrar errores para actualizaciones manuales
      if (!isAutoUpdate) {
        console.error('Error al cargar visitas:', error);
        showToast('Error al cargar visitas', 'error');
      }
      setVisitas([]);
    } finally {
      if (!isAutoUpdate) {
        setLoading(false);
      }
    }
  }, [token, showToast]); // Agregar showToast como dependencia

  // Función para cargar residentes
  const loadResidentes = useCallback(async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/residentes', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('🔍 Respuesta de residentes:', result);
        
        if (result.success && result.data && result.data.data) {
          setResidentes(result.data.data);
          console.log('✅ Residentes cargados:', result.data.data);
        } else {
          console.log('❌ No hay datos de residentes');
          setResidentes([]);
        }
      } else {
        console.error('Error en respuesta de residentes:', response.status);
        setResidentes([]);
      }
    } catch (error) {
      console.error('Error al cargar residentes:', error);
      setResidentes([]);
    }
  }, [token]);

  // 🚀 OPTIMIZACIÓN: Carga automática al montar el componente
  useEffect(() => {
    console.log('🔄 useEffect inicial - token:', !!token);
    if (token) {
      loadVisitas();
      loadResidentes();
    }
  }, [token]); // Solo token como dependencia

  // 🚀 Sincronización en tiempo real con Supabase Realtime
  const handleNewVisita = useCallback((visita: Visita) => {
    console.log('✅ Nueva visita recibida en tiempo real:', visita);
    setVisitas(prevVisitas => {
      // Evitar duplicados
      const exists = prevVisitas.some(v => v.id === visita.id);
      if (exists) return prevVisitas;
      
      // Agregar al inicio de la lista
      return [visita, ...prevVisitas];
    });
    showToast('Nueva visita sincronizada automáticamente', 'success');
  }, [showToast]);

  const handleVisitaUpdate = useCallback((visita: Visita) => {
    setVisitas(prevVisitas => 
      prevVisitas.map(v => v.id === visita.id ? visita : v)
    );
    showToast('Visita actualizada automáticamente', 'info');
  }, [showToast]);

  const handleVisitaDelete = useCallback((id: number) => {
    setVisitas(prevVisitas => prevVisitas.filter(v => v.id !== id));
    showToast('Visita eliminada', 'warning');
  }, [showToast]);

  // Configurar sincronización para visitas
  useSincronizacionVisitas({
    token,
    onNewVisita: handleNewVisita,
    onVisitaUpdate: handleVisitaUpdate,
    onVisitaDelete: handleVisitaDelete,
    onVisitasChange: () => {
      // Recargar datos cuando se detecten cambios
      loadVisitas(search, true);
    },
    pollingInterval: 3000 // 3 segundos - ULTRA AGRESIVO
  });

  // Configurar sincronización para entradasalida (para detectar nuevas entradas)
  const handleEntradasalidaChange = useCallback(() => {
    // Cuando hay cambios en entradasalida, recargar visitas después de un breve delay
    // para permitir que el trigger de la base de datos procese la sincronización
    setTimeout(() => {
      loadVisitas(search, true);
    }, 2000); // 2 segundos de delay
  }, [loadVisitas, search]);

  useSincronizacionEntradasalida({
    token,
    onEntradasalidaChange: handleEntradasalidaChange,
    pollingInterval: 3000 // 3 segundos - ULTRA AGRESIVO
  });

  // 🚀 Sincronización automática ULTRA AGRESIVA
  useEffect(() => {
    if (!token) return;
    
    // Polling cada 2 segundos para detectar cambios INMEDIATAMENTE
    const interval = setInterval(() => {
      loadVisitas(search, true);
    }, 2000); // 2 segundos - MUY AGRESIVO

    return () => {
      clearInterval(interval);
    };
  }, [token, search, loadVisitas]);

  // 🚀 OPTIMIZACIÓN: Búsqueda con debounce
  useEffect(() => {
    if (token && debouncedSearch !== undefined) {
      loadVisitas(debouncedSearch);
    }
  }, [debouncedSearch, token]); // Solo cuando cambia la búsqueda

  // Lógica de paginación local
  const totalVisitas = visitas.length;
  const totalPages = Math.ceil(totalVisitas / rowsPerPage);
  const indexOfFirstRow = (currentPage - 1) * rowsPerPage;
  const indexOfLastRow = Math.min(indexOfFirstRow + rowsPerPage, totalVisitas);
  const currentVisitas = visitas.slice(indexOfFirstRow, indexOfLastRow);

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

  const handleCreate = () => {
    setSelectedVisita(null);
    setFormData({
      nombre_visitante: '',
      apellido_paterno: '',
      apellido_materno: '',
      documento_visitante: '',
      tipo_documento: 'RUN',
      departamento_visita: '',
      ingreso_vehiculo: false,
      estado: 'activa',
      observaciones: '',
      hora_entrada: '',
      hora_salida: '',
      residente_id: 1, // Valor por defecto temporal
    });
    setShowForm(true);
  };


  const handleVerObservaciones = (observaciones: string) => {
    setObservacionesSeleccionadas(observaciones);
    setShowObservacionesModal(true);
  };

  const handleEdit = (visita: Visita) => {
    console.log('🔍 handleEdit - Visita recibida:', visita);
    console.log('🔍 handleEdit - Campos específicos:', {
      nombre_visitante: visita.nombre_visitante,
      documento_visitante: visita.documento_visitante,
      observaciones: visita.observaciones,
      esSincronizada: visita.observaciones === 'Sincronizado desde entradasalida'
    });
    
    setSelectedVisita(visita);
    setFormData({
      nombre_visitante: visita.nombre_visitante || '',
      apellido_paterno: (visita as any).apellido_paterno || '',
      apellido_materno: (visita as any).apellido_materno || '',
      documento_visitante: visita.documento_visitante || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      departamento_visita: (visita as any).departamento_visita || '',
      ingreso_vehiculo: (visita as any).ingreso_vehiculo || false,
      estado: visita.estado || 'programada',
      observaciones: visita.observaciones || '', // Mapear observaciones directamente como en entregas-servicios
      hora_entrada: visita.hora_entrada || '',
      hora_salida: visita.hora_salida || '',
      residente_id: visita.residente_id || 1, // Agregar residente_id faltante
    });
    
    console.log('🔍 handleEdit - FormData configurado:', {
      nombre_visitante: visita.nombre_visitante || '',
      documento_visitante: visita.documento_visitante || '',
      departamento_visita: (visita as any).departamento_visita || '',
      observaciones: visita.observaciones || ''
    });
    
    console.log('🔍 handleEdit - Todos los campos de la visita:', Object.keys(visita));
    console.log('🔍 handleEdit - Valores específicos:', {
      nombre_visitante: visita.nombre_visitante,
      documento_visitante: visita.documento_visitante,
      departamento_visita: (visita as any).departamento_visita,
      apellido_paterno: (visita as any).apellido_paterno,
      apellido_materno: (visita as any).apellido_materno,
      ingreso_vehiculo: (visita as any).ingreso_vehiculo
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
      // Mapear los datos del formulario a la estructura de Visita con lógica de reset
      const visitaData: any = {
        residente_id: formData.residente_id,
        nombre_visitante: formData.nombre_visitante,
        apellido_paterno: formData.apellido_paterno,
        apellido_materno: formData.apellido_materno,
        documento_visitante: formData.documento_visitante,
        tipo_documento: formData.tipo_documento,
        estado: formData.estado as "activa" | "completada" | "cancelada",
        observaciones: formData.observaciones,
        departamento_visita: formData.departamento_visita,
        ingreso_vehiculo: formData.ingreso_vehiculo,
        fecha_visita: new Date().toISOString().split('T')[0], // Fecha actual en zona horaria local
        // Manejar fechas según el tipo de operación
        ...(selectedVisita?.id ? {
          // EDICIÓN: Manejar fechas según el estado
          ...(formData.estado === 'activa' && selectedVisita.estado === 'completada' ? {
            // Si cambia de completada a activa, resetear hora de salida
            hora_salida: null
          } : {
            // Mantener hora de salida existente o usar la del formulario
            hora_salida: formData.hora_salida || null
          }),
          // Mantener hora de entrada existente
          hora_entrada: formData.hora_entrada || null
        } : {
          // NUEVA VISITA: usar hora actual si se marca como activa
          ...(formData.estado === 'activa' ? {
            hora_entrada: new Date().toTimeString().split(' ')[0].substring(0, 5)
          } : {})
        })
      };

      // Debug: mostrar datos que se van a enviar
      const isResettingHoraSalida = selectedVisita?.id && 
        formData.estado === 'activa' && 
        selectedVisita.estado === 'completada';
        
      console.log('🔍 Debug handleSubmit visitas:', {
        selectedVisita: selectedVisita,
        visitaData: visitaData,
        isUpdate: !!selectedVisita?.id,
        isResettingHoraSalida: isResettingHoraSalida,
        estadoAnterior: selectedVisita?.estado,
        estadoNuevo: formData.estado
      });
      
      if (isResettingHoraSalida) {
        console.log('🔄 Reseteando hora de salida en visita: completada → activa');
        console.log('🔍 Datos específicos del reset:', {
          hora_salida_anterior: selectedVisita?.hora_salida,
          hora_salida_nueva: null,
          estado_anterior: selectedVisita?.estado,
          estado_nuevo: formData.estado
        });
      }

      let response;
      if (selectedVisita?.id) {
        console.log('🔄 Actualizando visita:', selectedVisita.id, visitaData);
        response = await visitasService.update(selectedVisita.id, visitaData, token);
        console.log('📝 Respuesta de actualización:', response);
      } else {
        console.log('🆕 Creando nueva visita:', visitaData);
        response = await visitasService.create(visitaData, token);
        console.log('📝 Respuesta de creación:', response);
      }

      if (response.success) {
        console.log('✅ Visita actualizada exitosamente:', response.data);
        
        // Si se reseteó la hora de salida, actualizar el estado local inmediatamente
        if (isResettingHoraSalida && response.data) {
          console.log('🔄 Actualizando estado local después del reset');
          setVisitas(prevVisitas => 
            prevVisitas.map(visita => 
              visita.id === selectedVisita?.id 
                ? { ...visita, hora_salida: null, estado: 'activa' }
                : visita
            )
          );
        }
        
        setShowForm(false);
        setSelectedVisita(null);
        setShowResetAlert(false);
        loadVisitas(debouncedSearch); // Usar el término de búsqueda actual
        showToast(selectedVisita ? 'Visita actualizada exitosamente' : 'Visita creada exitosamente', 'success');
        
        // Invalidar caché del dashboard
        dashboardService.invalidateStatsCache();
      } else {
        console.error('❌ Error en la respuesta:', response);
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar visita:', error);
      showToast('Error al guardar la visita', 'error');
    }
  };

  const handleRegistrarSalida = (visita: Visita) => {
    setVisitaToExit(visita);
    setShowConfirmDialog(true);
  };

  const cancelRegistrarSalida = () => {
    setShowConfirmDialog(false);
    setVisitaToExit(null);
  };

  const confirmRegistrarSalida = async () => {
    if (!token || !visitaToExit?.id) {
      showToast('Error: No se pudo obtener la información de la visita', 'error');
      return;
    }

    try {
      const response = await visitasService.registrarSalida(visitaToExit.id, token);

      if (response.success) {
        setShowConfirmDialog(false);
        setVisitaToExit(null);
        loadVisitas(debouncedSearch); // Usar el término de búsqueda actual
        showToast('Salida registrada exitosamente', 'success');
        
        // Invalidar caché del dashboard
        dashboardService.invalidateStatsCache();
      } else {
        showToast('Error: ' + (response.error || 'No se pudo registrar la salida'), 'error');
      }
    } catch (error) {
      console.error('Error al registrar salida:', error);
      showToast('Error al registrar la salida', 'error');
    }
  };

  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: visitas.length,
    activas: visitas.filter(v => v.estado === 'activa').length,
    completadas: visitas.filter(v => v.estado === 'completada').length,
    canceladas: visitas.filter(v => v.estado === 'cancelada').length,
    manuales: visitas.filter(v => !v.observaciones?.includes('entradasalida')).length,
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
          <Tooltip title="Actualizar lista">
            <IconButton
              onClick={() => loadVisitas(debouncedSearch)}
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
        <TableSkeleton rows={8} columns={8} showHeader={true} />
      ) : (
      <TableContainer 
        component={Paper}
        data-testid="visitas-table"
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
            {currentVisitas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    No se encontraron visitas
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              currentVisitas.map((visita) => (
                <TableRow 
                  key={visita.id} 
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
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        fontWeight: 'medium',
                        lineHeight: 1.4
                      }}
                    >
                      {visita.nombre_visitante}
                    </Typography>
                    <Typography 
                      variant="caption" 
                      color="text.secondary"
                    >
                      {visita.apellido_paterno} {visita.apellido_materno || ''}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                        {visita.tipo_documento || 'RUN'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {visita.documento_visitante}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2"
                      sx={{ 
                        lineHeight: 1.4
                      }}
                    >
                      {visita.departamento_visita || 'Sin especificar'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2"
                      sx={{ 
                        lineHeight: 1.4
                      }}
                    >
                      {visita.vehiculo_placa || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2"
                      sx={{ 
                        lineHeight: 1.4
                      }}
                    >
                      {visita.fecha_visita}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2"
                      sx={{ 
                        lineHeight: 1.4
                      }}
                    >
                      {(visita as any).hora_entrada || 'No registrada'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography 
                      variant="body2"
                      sx={{ 
                        lineHeight: 1.4
                      }}
                    >
                      {(visita as any).hora_salida || 'No registrada'}
                    </Typography>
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
                      sx={{ 
                        fontSize: { xs: '0.65rem', sm: '0.75rem' },
                        height: { xs: 20, sm: 24 }
                      }}
                    />
                  </TableCell>
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 }, py: { xs: 1, sm: 2 } }}>
                    {visita.observaciones ? (
                      <Tooltip title="Ver observaciones">
                        <IconButton 
                          size="small" 
                          color="primary"
                          onClick={() => handleVerObservaciones(visita.observaciones)}
                          sx={{ 
                            '&:hover': {
                              backgroundColor: 'primary.light',
                              color: 'white'
                            },
                            minWidth: { xs: 24, sm: 32 },
                            minHeight: { xs: 24, sm: 32 }
                          }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Typography 
                        variant="caption" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }}
                      >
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
                      <Tooltip title="Editar">
                        <IconButton 
                          size="small" 
                          color="primary" 
                          onClick={() => handleEdit(visita)}
                          sx={{ minWidth: 32, minHeight: 32 }}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      
                      {/* Botón de salida que cambia según el estado */}
                      {(() => {
                        const estado = visita.estado?.toLowerCase() || '';
                        
                        if (estado === 'activa') {
                          return (
                            <Tooltip title="Registrar salida">
                              <IconButton 
                                size="small" 
                                color="success"
                                onClick={() => handleRegistrarSalida(visita)}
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
                                color="error"
                                disabled
                                sx={{ minWidth: 32, minHeight: 32 }}
                              >
                                <CancelIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          );
                        } else {
                          return (
                            <Tooltip title="Activa">
                              <IconButton 
                                size="small" 
                                color="info"
                                disabled
                                sx={{ 
                                  minWidth: { xs: 24, sm: 32 }, 
                                  minHeight: { xs: 24, sm: 32 },
                                  '& .MuiSvgIcon-root': {
                                    fontSize: { xs: '0.875rem', sm: '1rem' }
                                  }
                                }}
                              >
                                <BookIcon fontSize="small" />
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
              Mostrando {indexOfFirstRow + 1} - {indexOfLastRow} de {totalVisitas} visitas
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
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ 
          bgcolor: 'primary.main', 
          color: 'white', 
          fontWeight: 'bold',
          fontSize: { xs: '1rem', sm: '1.2rem' },
          p: { xs: 2, sm: 3 }
        }}>
          {selectedVisita ? 'Editar Visita' : 'Nueva Visita'}
          {selectedVisita?.observaciones === 'Sincronizado desde entradasalida' && (
            <Typography variant="caption" sx={{ display: 'block', mt: 1, opacity: 0.9 }}>
              ⚠️ Visita sincronizada - Todos los campos son editables
            </Typography>
          )}
        </DialogTitle>
        <DialogContent dividers>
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
            gap: { xs: 1.5, sm: 2 }, 
            pt: 2 
          }}>
            {/* Columna izquierda */}
            <TextField
              fullWidth
              label="Nombre *"
              value={formData.nombre_visitante}
              onChange={(e) => {
                console.log('🔍 Campo nombre cambiado:', e.target.value);
                setFormData({ ...formData, nombre_visitante: e.target.value });
              }}
              required
            />
            <TextField
              fullWidth
              label="Apellido Paterno"
              value={formData.apellido_paterno || ''}
              onChange={(e) => setFormData({ ...formData, apellido_paterno: e.target.value })}
            />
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
            
            {/* Columna derecha */}
            <TextField
              fullWidth
              label="Apellido Materno"
              value={formData.apellido_materno || ''}
              onChange={(e) => setFormData({ ...formData, apellido_materno: e.target.value })}
            />
            <TextField
              fullWidth
              label="Documento de Identidad *"
              value={formData.documento_visitante}
              onChange={(e) => {
                console.log('🔍 Campo documento cambiado:', e.target.value);
                setFormData({ ...formData, documento_visitante: e.target.value });
              }}
              required
            />
            <TextField
              fullWidth
              label="Departamento que visita *"
              value={formData.departamento_visita || ''}
              onChange={(e) => setFormData({ ...formData, departamento_visita: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Residente que recibe la visita *</InputLabel>
              <Select
                value={formData.residente_id}
                onChange={(e) => setFormData({ ...formData, residente_id: Number(e.target.value) })}
                label="Residente que recibe la visita *"
                required
              >
                {Array.isArray(residentes) && residentes.length > 0 ? (
                  residentes.map((residente) => (
                    <MenuItem key={residente.id} value={residente.id}>
                      {residente.nombre} {residente.apellido_paterno} {residente.apellido_materno || ''}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled>
                    {Array.isArray(residentes) && residentes.length === 0 ? 'No hay residentes disponibles' : 'Cargando residentes...'}
                  </MenuItem>
                )}
              </Select>
            </FormControl>
          </Box>

          {/* Checkbox para vehículo */}
          <Box sx={{ 
            mt: { xs: 1.5, sm: 2 }, 
            mb: { xs: 1.5, sm: 2 } 
          }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.ingreso_vehiculo || false}
                  onChange={(e) => setFormData({ ...formData, ingreso_vehiculo: e.target.checked })}
                />
              }
              label="Ingreso con vehículo"
            />
          </Box>

          {/* Campo de estado */}
          <FormControl fullWidth sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <InputLabel>Estado *</InputLabel>
            <Select
              value={formData.estado}
              onChange={(e) => {
                const nuevoEstado = e.target.value;
                const estadoAnterior = selectedVisita?.estado;
                
                // Si cambia de completada a activa, resetear hora de salida
                if (nuevoEstado === 'activa' && estadoAnterior === 'completada') {
                  setFormData({ 
                    ...formData, 
                    estado: nuevoEstado,
                    hora_salida: ''
                  });
                  setShowResetAlert(true);
                  console.log('🔄 Estado cambiado de completada a activa - reseteando hora de salida en visita');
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
          <Button 
            onClick={handleSubmit} 
            variant="contained"
            disabled={!formData.nombre_visitante || !formData.documento_visitante}
            sx={{ 
              minWidth: { xs: '100%', sm: 200 }, 
              bgcolor: 'grey.600', 
              '&:hover': { bgcolor: 'grey.700' },
              order: { xs: 1, sm: 2 }
            }}
          >
            {selectedVisita ? 'ACTUALIZAR VISITA' : 'REGISTRAR VISITA'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Modal de Observaciones */}
      <ObservacionesModal
        open={showObservacionesModal}
        onClose={() => setShowObservacionesModal(false)}
        observaciones={observacionesSeleccionadas}
        title="Observaciones de la Visita"
      />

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
            Esta acción marcará la visita como completada y registrará la hora de salida actual.
          </Alert>
          
          {visitaToExit && (
            <Box sx={{ 
              bgcolor: 'grey.50', 
              p: 2, 
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'grey.200'
            }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Detalles de la visita:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="body2">
                  <strong>Visitante:</strong> {visitaToExit.nombre_visitante}
                </Typography>
                <Typography variant="body2">
                  <strong>Estado actual:</strong> {visitaToExit.estado}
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
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(VisitasPage);
