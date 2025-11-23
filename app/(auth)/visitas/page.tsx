'use client';
import { Search as SearchIcon, Book as BookIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Add as AddIcon, Edit as EditIcon, ExitToApp as ExitToAppIcon, Visibility as VisibilityIcon, FirstPage as FirstPageIcon, LastPage as LastPageIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon, QrCodeScanner as QrCodeScannerIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel, Alert, AlertTitle, Pagination, Avatar } from '@mui/material';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { visitasService, Visita } from '@/app/services/visitas.service';
import { dashboardService } from '@/app/services/dashboard.service';
import { getLocalDateString, getLocalTimeString } from '@/app/utils/date.utils';
import TableSkeleton from '@/app/components/common/TableSkeleton';
import ObservacionesModal from '@/app/components/common/ObservacionesModal';
import { useSincronizacionVisitas, useSincronizacionEntradasalida } from '@/app/hooks/useSincronizacionVisitas';
import { parseCarnetQR, validateRUT as validateChileanRUT } from '@/app/utils/qr-scanner.utils';

// Función helper para formatear hora de manera consistente
const formatHora = (hora: string | null | undefined): string => {
  if (!hora) return 'No registrada';

  try {
    // Si es un string
    if (typeof hora === 'string') {
      // Si es formato ISO (incluye T o Z)
      if (hora.includes('T') || hora.includes('Z') || hora.length > 8) {
        const date = new Date(hora);
        if (!isNaN(date.getTime())) {
          // Mostrar con segundos: HH:MM:SS
          return date.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
        }
      }
      // Si es formato HH:MM:SS o HH:MM
      if (hora.includes(':')) {
        const parts = hora.split(':');
        // Si tiene 3 partes (HH:MM:SS), retornar completo
        if (parts.length >= 3) {
          return `${parts[0]}:${parts[1]}:${parts[2]}`;
        }
        // Si solo tiene 2 partes (HH:MM), agregar :00
        if (parts.length === 2) {
          return `${parts[0]}:${parts[1]}:00`;
        }
        return hora;
      }
    }
    return hora;
  } catch (error) {
    console.error('Error formateando hora:', error);
    return 'Error';
  }
};

function VisitasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [allVisitas, setAllVisitas] = useState<Visita[]>([]); // Para las estadísticas
  const [totalVisitasReal, setTotalVisitasReal] = useState<number>(0); // Total real desde el servidor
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
  const [rutsResidentes, setRutsResidentes] = useState<string[]>([]);
  const [rutError, setRutError] = useState<string>('');
  const [qrScannerActive, setQrScannerActive] = useState(false);
  const [qrError, setQrError] = useState<string>('');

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
    vehiculo_placa: '',
    vehiculo_modelo: '',
    vehiculo_color: '',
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
        // El response.data puede ser un array o un objeto con paginación
        let data: Visita[] = [];
        let totalCount = 0;

        if (Array.isArray(response.data)) {
          // Si es un array directo (formato antiguo)
          data = response.data;
          totalCount = data.length;
        } else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
          // Si es un objeto con paginación (formato nuevo)
          const paginatedData = response.data as any;
          data = Array.isArray(paginatedData.data) ? paginatedData.data : [];
          totalCount = paginatedData.total || paginatedData.pagination?.total || data.length;
        } else {
          data = [];
          totalCount = 0;
        }

        // 🔍 DEBUG: Ver formato de hora_entrada con más detalle
        if (data.length > 0) {
          console.group('🕐 DEBUG: Formato de datos de visitas');
          console.log('Visitas cargadas:', data.length);
          console.log('Total real en BD:', totalCount);
          console.log('Primera visita completa:', data[0]);
          console.log('hora_entrada:', {
            valor: data[0].hora_entrada,
            tipo: typeof data[0].hora_entrada,
            longitud: data[0].hora_entrada?.length,
            formateado: formatHora(data[0].hora_entrada)
          });
          console.log('hora_salida:', {
            valor: data[0].hora_salida,
            tipo: typeof data[0].hora_salida,
            formateado: formatHora(data[0].hora_salida)
          });
          console.groupEnd();
        }

        setVisitas(data);

        // Guardar el total real para la paginación (usar el conteo del servidor, no el length)
        setTotalVisitasReal(totalCount);
        console.log(`📊 Total visitas en BD: ${totalCount}, Visitas cargadas: ${data.length}`);

        // Actualizar allVisitas si no hay búsqueda activa (se cargan todas)
        if (!searchTerm) {
          setAllVisitas(data);
        }
      } else {
        setVisitas([]);
        setTotalVisitasReal(0);
      }
    } catch (error) {
      // Solo mostrar errores para actualizaciones manuales
      if (!isAutoUpdate) {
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

        if (result.success && result.data && result.data.data) {
          setResidentes(result.data.data);
          // Extraer RUTs de residentes para validación
          const ruts = result.data.data.map((residente: any) => residente.documento).filter(Boolean);
          setRutsResidentes(ruts);
        } else {
          setResidentes([]);
          setRutsResidentes([]);
        }
      } else {
        setResidentes([]);
        setRutsResidentes([]);
      }
    } catch (error) {
      setResidentes([]);
      setRutsResidentes([]);
    }
  }, [token]);

  // Función para validar RUT en tiempo real
  const validateRut = (rut: string) => {
    if (rut && rutsResidentes.includes(rut)) {
      setRutError('Este RUT pertenece a un residente registrado');
      return false;
    } else {
      setRutError('');
      return true;
    }
  };

  // Función para manejar el escaneo de QR del carnet
  const handleQRScan = (qrData: string) => {
    setQrError('');

    // Validar que qrData existe y no está vacío
    if (!qrData || typeof qrData !== 'string' || !qrData.trim()) {
      return;
    }

    console.log('QR escaneado:', qrData);
    const parsedData = parseCarnetQR(qrData);
    console.log('Datos parseados:', parsedData);

    if (!parsedData) {
      setQrError('No se pudo leer el código QR. Verifique el formato.');
      return;
    }

    // Validar RUT chileno
    if (!validateChileanRUT(parsedData.run)) {
      setQrError('El RUT escaneado no es válido.');
      return;
    }

    // Actualizar campos del formulario
    setFormData(prev => ({
      ...prev,
      documento_visitante: parsedData.documento,
      tipo_documento: parsedData.tipo_documento,
    }));

    // Validar si es residente
    validateRut(parsedData.documento);

    setQrScannerActive(false);
    setQrError('');
  };




  // 🚀 OPTIMIZACIÓN: Carga automática al montar el componente
  useEffect(() => {
    if (token) {
      loadVisitas();
      loadResidentes();
    }
  }, [token]); // Solo token como dependencia

  // 🚀 Sincronización en tiempo real con Supabase Realtime
  const handleNewVisita = useCallback((visita: Visita) => {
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
    pollingInterval: 10000 // 10 segundos - Reducido para evitar sobrecarga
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
    pollingInterval: 15000 // 15 segundos - Reducido para evitar sobrecarga
  });

  // 🔧 Polling moderado como FALLBACK (si Realtime falla)
  useEffect(() => {
    if (!token) return;

    // Polling cada 30 segundos como fallback confiable
    const interval = setInterval(() => {
      loadVisitas(search, true); // Actualización silenciosa
    }, 30000); // 30 segundos - Moderado

    return () => {
      clearInterval(interval);
    };
  }, [token, search, loadVisitas]);

  // 🚀 OPTIMIZACIÓN: Búsqueda con debounce
  useEffect(() => {
    if (token && debouncedSearch !== undefined) {
      // Si hay búsqueda, filtrar. Si no, mostrar todas desde allVisitas
      if (debouncedSearch !== '') {
        loadVisitas(debouncedSearch);
      } else {
        // Restaurar todas las visitas cuando se borra la búsqueda
        if (allVisitas.length > 0) {
          setVisitas(allVisitas);
        }
      }
    }
  }, [debouncedSearch, allVisitas.length, loadVisitas]);

  // Lógica de paginación local
  // ✅ CORRECCIÓN: Usar el total real del servidor para el texto, pero limitar slice a visitas cargadas
  // Esto es importante porque podemos tener más visitas en BD que las cargadas (límite 1000)
  const totalVisitas = totalVisitasReal > 0 ? totalVisitasReal : visitas.length;
  const totalPages = Math.ceil(totalVisitas / rowsPerPage);
  const indexOfFirstRow = (currentPage - 1) * rowsPerPage;
  // Para el texto de paginación, usar el total real
  const indexOfLastRowForDisplay = Math.min(indexOfFirstRow + rowsPerPage, totalVisitas);
  // Para el slice, limitar a las visitas realmente cargadas en memoria
  const indexOfLastRowForSlice = Math.min(indexOfFirstRow + rowsPerPage, visitas.length);
  // Solo mostrar las visitas que están cargadas en memoria
  const currentVisitas = visitas.slice(indexOfFirstRow, indexOfLastRowForSlice);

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
    setRutError(''); // Limpiar error de RUT
    setFormData({
      nombre_visitante: '',
      apellido_paterno: '',
      apellido_materno: '',
      documento_visitante: '',
      tipo_documento: 'RUN',
      departamento_visita: '',
      ingreso_vehiculo: false,
      vehiculo_placa: '',
      vehiculo_modelo: '',
      vehiculo_color: '',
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
    setSelectedVisita(visita);
    setRutError(''); // Limpiar error de RUT
    setFormData({
      nombre_visitante: visita.nombre_visitante || '',
      apellido_paterno: (visita as any).apellido_paterno || '',
      apellido_materno: (visita as any).apellido_materno || '',
      documento_visitante: visita.documento_visitante || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      departamento_visita: (visita as any).departamento_visita || '',
      ingreso_vehiculo: (visita as any).ingreso_vehiculo || false,
      vehiculo_placa: visita.vehiculo_placa || '',
      vehiculo_modelo: visita.vehiculo_modelo || '',
      vehiculo_color: visita.vehiculo_color || '',
      estado: visita.estado || 'activa',
      observaciones: visita.observaciones || '', // Mapear observaciones directamente como en entregas-servicios
      hora_entrada: visita.hora_entrada || '',
      hora_salida: visita.hora_salida || '',
      residente_id: visita.residente_id || 1, // Agregar residente_id faltante
    });

    setShowForm(true);
  };

  const handleSubmit = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    // Prevenir comportamiento por defecto si es un evento
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    console.log('🔄 [handleSubmit] Iniciando actualización de visita...');
    console.log('   Token disponible:', !!token);
    console.log('   Visita seleccionada:', selectedVisita);
    console.log('   FormData:', formData);

    if (!token) {
      console.error('❌ [handleSubmit] No hay token disponible');
      showToast('Error: No estás autenticado', 'error');
      return;
    }

    if (selectedVisita?.id) {
      // Validar que hay una visita seleccionada para editar
      if (!selectedVisita.id) {
        console.error('❌ [handleSubmit] No hay visita seleccionada para editar');
        showToast('Error: No se ha seleccionado una visita para actualizar', 'error');
        return;
      }
    }

    // Validaciones: solo campos realmente requeridos en la BD
    console.log('🔍 [handleSubmit] Validando campos...');
    const camposFaltantes: string[] = [];
    if (!formData.nombre_visitante || formData.nombre_visitante.trim() === '') camposFaltantes.push('Nombre');
    if (!formData.documento_visitante || formData.documento_visitante.trim() === '') camposFaltantes.push('Documento de Identidad');
    if (!formData.residente_id || formData.residente_id === 0) camposFaltantes.push('Residente');

    console.log('   Campos faltantes:', camposFaltantes);
    if (camposFaltantes.length > 0) {
      console.error('❌ [handleSubmit] Campos obligatorios faltantes:', camposFaltantes);
      showToast(`Por favor completa los siguientes campos obligatorios: ${camposFaltantes.join(', ')}`, 'error');
      return;
    }

    // Validación de campos de vehículo si está marcado el checkbox
    console.log('🔍 [handleSubmit] Validando campos de vehículo...');
    if (formData.ingreso_vehiculo) {
      const camposFaltantes = [];
      if (!formData.vehiculo_placa) camposFaltantes.push('placa del vehículo');
      if (!formData.vehiculo_modelo) camposFaltantes.push('modelo del vehículo');
      if (!formData.vehiculo_color) camposFaltantes.push('color del vehículo');

      if (camposFaltantes.length > 0) {
        console.error('❌ [handleSubmit] Campos de vehículo faltantes:', camposFaltantes);
        showToast(`Por favor completa los campos de vehículo: ${camposFaltantes.join(', ')}`, 'error');
        return;
      }
    }

    // Validación de RUT de residente - Solo para nuevas visitas, no para ediciones
    // (Las visitas sincronizadas desde entradasalida pueden tener RUTs de residentes)
    if (!selectedVisita?.id) {
      console.log('🔍 [handleSubmit] Validando RUT de residente (solo para nuevas visitas)...');
      console.log('   RUTs de residentes:', rutsResidentes);
      console.log('   Documento visitante:', formData.documento_visitante);
      if (rutsResidentes.includes(formData.documento_visitante)) {
        console.error('❌ [handleSubmit] El RUT pertenece a un residente');
        showToast('Este RUT pertenece a un residente registrado. Los residentes no pueden registrarse como visitas.', 'error');
        return;
      }
    } else {
      console.log('✅ [handleSubmit] Editando visita existente - Validación de RUT omitida');
    }

    console.log('✅ [handleSubmit] Todas las validaciones pasadas, iniciando actualización...');
    try {
      console.log('💾 [handleSubmit] Preparando datos para enviar...');

      // Preparar datos para enviar: limpiar campos vacíos y asegurar formato correcto
      const datosParaEnviar: any = {
        residente_id: Number(formData.residente_id),
        nombre_visitante: formData.nombre_visitante.trim(),
        documento_visitante: formData.documento_visitante.trim(),
        tipo_documento: formData.tipo_documento || 'RUN',
        estado: formData.estado as "activa" | "completada",
        ingreso_vehiculo: Boolean(formData.ingreso_vehiculo),
      };

      // Convertir strings vacíos a null para campos opcionales
      const camposOpcionales = [
        'apellido_paterno', 'apellido_materno', 'departamento_visita', 'observaciones',
        'vehiculo_placa', 'vehiculo_modelo', 'vehiculo_color', 'hora_entrada', 'hora_salida'
      ];

      for (const campo of camposOpcionales) {
        if (formData[campo as keyof typeof formData] === '') {
          datosParaEnviar[campo] = null;
        } else if (formData[campo as keyof typeof formData]) {
          const valor = formData[campo as keyof typeof formData];
          datosParaEnviar[campo] = typeof valor === 'string' ? valor.trim() : valor;
        }
      }

      // Manejar campos de vehículo específicamente
      if (!formData.ingreso_vehiculo) {
        datosParaEnviar.vehiculo_placa = null;
        datosParaEnviar.vehiculo_modelo = null;
        datosParaEnviar.vehiculo_color = null;
      }

      // Manejar fechas según el tipo de operación
      if (selectedVisita?.id) {
        // EDICIÓN: Mantener fecha_visita original
        datosParaEnviar.fecha_visita = selectedVisita.fecha_visita || getLocalDateString(new Date());

        // Manejar horas según el estado
        if (formData.estado === 'activa' && selectedVisita.estado === 'completada') {
          // Si cambia de completada a activa, resetear hora de salida
          datosParaEnviar.hora_salida = null;
        } else {
          // Mantener hora de salida existente o usar la del formulario
          if (formData.hora_salida?.trim()) {
            datosParaEnviar.hora_salida = formData.hora_salida.trim();
          } else if (selectedVisita.hora_salida) {
            datosParaEnviar.hora_salida = selectedVisita.hora_salida;
          } else {
            datosParaEnviar.hora_salida = null;
          }
        }

        // Mantener hora de entrada existente o usar la del formulario
        if (formData.hora_entrada?.trim()) {
          datosParaEnviar.hora_entrada = formData.hora_entrada.trim();
        } else if (selectedVisita.hora_entrada) {
          datosParaEnviar.hora_entrada = selectedVisita.hora_entrada;
        } else {
          datosParaEnviar.hora_entrada = null;
        }
      } else {
        // NUEVA VISITA: usar fecha y hora actual
        datosParaEnviar.fecha_visita = getLocalDateString(new Date());
        if (formData.estado === 'activa') {
          datosParaEnviar.hora_entrada = getLocalTimeString(new Date());
        }
      }

      const isResettingHoraSalida = selectedVisita?.id &&
        formData.estado === 'activa' &&
        selectedVisita.estado === 'completada';

      console.log('📤 [handleSubmit] Datos procesados para enviar:', JSON.stringify(datosParaEnviar, null, 2));
      console.log('   Es edición:', !!selectedVisita?.id);
      console.log('   ID de visita:', selectedVisita?.id);

      setLoading(true); // Mostrar loading durante la operación

      let response;
      if (selectedVisita?.id) {
        response = await visitasService.update(selectedVisita.id, datosParaEnviar, token);
      } else {
        response = await visitasService.create(datosParaEnviar, token);
      }

      console.log('📥 [handleSubmit] Respuesta del servidor:', response);
      console.log('   Success:', response.success);
      console.log('   Error:', response.error);
      console.log('   Message:', response.message);
      console.log('   Data:', response.data);

      if (response.success) {
        console.log('✅ [handleSubmit] Actualización exitosa');
        // Si se reseteó la hora de salida, actualizar el estado local inmediatamente
        if (isResettingHoraSalida && response.data) {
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
        await loadVisitas(debouncedSearch || ''); // Recargar la lista desde el servidor
        showToast(selectedVisita ? 'Visita actualizada exitosamente' : 'Visita creada exitosamente', 'success');

        // Invalidar caché del dashboard
        dashboardService.invalidateStatsCache();
      } else {
        const errorMsg = response.error || response.message || 'Error desconocido al actualizar';
        console.error('❌ [handleSubmit] Error en la respuesta:', errorMsg);
        console.error('   Respuesta completa:', response);
        showToast('Error: ' + errorMsg, 'error');
      }
    } catch (error: any) {
      console.error('❌ [handleSubmit] Error al actualizar visita:', error);
      console.error('   Tipo:', typeof error);
      console.error('   Mensaje:', error?.message);
      console.error('   Stack:', error?.stack);
      console.error('   Error completo:', JSON.stringify(error, null, 2));
      const errorMsg = error?.error || error?.message || 'Error al actualizar la visita';
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
      console.log('🏁 [handleSubmit] Finalizando actualización');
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
      showToast('Error al registrar la salida', 'error');
    }
  };

  // 🚀 Optimización: useMemo para stats con validación de coherencia
  const stats = useMemo(() => {
    const total = allVisitas.length;
    const activas = allVisitas.filter(v => v.estado === 'activa').length;
    const completadas = allVisitas.filter(v => v.estado === 'completada').length;
    const manuales = allVisitas.filter(v => !v.observaciones?.includes('entradasalida')).length;

    // Verificar coherencia: total debe ser igual a la suma de estados
    const sumaEstados = activas + completadas;
    const esCoherente = total === sumaEstados;
    const otrasEstados = total - sumaEstados; // Visitas con estados diferentes

    // Detectar visitas con estados desconocidos
    const estadosUnicos = [...new Set(allVisitas.map(v => v.estado))];
    const estadosConocidos = ['activa', 'completada'];
    const estadosDesconocidos = estadosUnicos.filter(e => !estadosConocidos.includes(e));

    return {
      total,
      activas,
      completadas,
      manuales,
      esCoherente,
      sumaEstados,
      otrasEstados,
      estadosDesconocidos,
    };
  }, [allVisitas]);

  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>

      {/* Stats Cards */}
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(3, 1fr)'
        },
        gap: { xs: 1, sm: 1.5, md: 2 },
        mb: { xs: 1.5, sm: 2 },
        px: { xs: 0.5, sm: 0 },
      }}>
        <Card sx={{
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2
          }}>
            <Box sx={{ flex: 1 }}>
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
                  fontSize: { xs: '1.5rem', sm: '2rem' }
                }}
              >
                {stats.total}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: { xs: '0.65rem', sm: '0.75rem' },
                  display: 'block',
                  mt: 0.5
                }}
              >
                Activas: {stats.activas} • Completadas: {stats.completadas}
              </Typography>
            </Box>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'rgba(25, 118, 210, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <BookIcon sx={{ fontSize: 24, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2
          }}>
            <Box sx={{ flex: 1 }}>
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
              {stats.total > 0 && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontSize: { xs: '0.65rem', sm: '0.75rem' },
                    display: 'block'
                  }}
                >
                  {Math.round((stats.activas / stats.total) * 100)}% del total
                </Typography>
              )}
            </Box>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'rgba(76, 175, 80, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <CheckCircleIcon sx={{ fontSize: 24, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2
          }}>
            <Box sx={{ flex: 1 }}>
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
              {stats.total > 0 && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontSize: { xs: '0.65rem', sm: '0.75rem' },
                    display: 'block'
                  }}
                >
                  {Math.round((stats.completadas / stats.total) * 100)}% del total
                </Typography>
              )}
            </Box>
            <Box sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'rgba(255, 152, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <LoginIcon sx={{ fontSize: 24, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

      </Box>

      {/* Alerta de coherencia de datos */}
      {!stats.esCoherente && (
        <Alert
          severity="warning"
          sx={{
            mb: 2,
            mx: { xs: 0.5, sm: 0 },
            '& .MuiAlert-icon': {
              fontSize: { xs: '1rem', sm: '1.25rem' }
            }
          }}
        >
          <AlertTitle sx={{ fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            Inconsistencia Detectada en los Datos
          </AlertTitle>
          El total de visitas ({stats.total}) no coincide con la suma de estados ({stats.sumaEstados}).
          {stats.otrasEstados > 0 && (
            <Box sx={{ mt: 0.5, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              <strong>Visitas con otros estados:</strong> {stats.otrasEstados}
            </Box>
          )}
          {stats.estadosDesconocidos.length > 0 && (
            <Box sx={{ mt: 0.5, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              <strong>Estados desconocidos detectados:</strong> {stats.estadosDesconocidos.join(', ')}
            </Box>
          )}
        </Alert>
      )}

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
            Nueva Visita
          </Button>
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
                <TableCell>Vehículo</TableCell>
                <TableCell>Fecha Ingreso</TableCell>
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
                      <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2
                      }}>
                        <Avatar sx={{
                          bgcolor: 'primary.main',
                          width: 40,
                          height: 40
                        }}>
                          {visita.nombre_visitante?.charAt(0) || ''}{visita.apellido_paterno?.charAt(0) || ''}
                        </Avatar>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 'medium',
                              lineHeight: 1.4
                            }}
                          >
                            {visita.nombre_visitante} {visita.apellido_paterno} {visita.apellido_materno || ''}
                          </Typography>
                        </Box>
                      </Box>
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
                      {visita.vehiculo_placa ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                            {visita.vehiculo_placa}
                          </Typography>
                          {visita.vehiculo_modelo && (
                            <Typography variant="caption" color="text.secondary">
                              {visita.vehiculo_modelo}
                            </Typography>
                          )}
                          {visita.vehiculo_color && (
                            <Typography variant="caption" color="text.secondary">
                              {visita.vehiculo_color}
                            </Typography>
                          )}
                        </Box>
                      ) : (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            lineHeight: 1.4,
                            fontStyle: 'italic'
                          }}
                        >
                          Sin vehículo
                        </Typography>
                      )}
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
                        {formatHora(visita.hora_entrada)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        sx={{
                          lineHeight: 1.4
                        }}
                      >
                        {formatHora(visita.hora_salida)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={visita.estado}
                        size="small"
                        color={
                          visita.estado === 'activa' ? 'success' :
                            visita.estado === 'completada' ? 'default' : 'info'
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
                                <span>
                                  <IconButton
                                    size="small"
                                    color="default"
                                    disabled
                                    sx={{ minWidth: 32, minHeight: 32 }}
                                  >
                                    <CheckCircleIcon fontSize="small" />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            );
                          } else {
                            return (
                              <Tooltip title="Activa">
                                <span>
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
                                </span>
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
              Mostrando {indexOfFirstRow + 1} - {indexOfLastRowForDisplay} de {totalVisitas} visitas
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
              <span>
                <IconButton
                  onClick={handleFirstPage}
                  disabled={currentPage === 1 || loading}
                  size="small"
                >
                  <FirstPageIcon />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Página anterior">
              <span>
                <IconButton
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1 || loading}
                  size="small"
                >
                  <ChevronLeftIcon />
                </IconButton>
              </span>
            </Tooltip>

            <Typography variant="body2" sx={{ mx: 2, minWidth: 100, textAlign: 'center' }}>
              Página {currentPage} de {totalPages}
            </Typography>

            <Tooltip title="Página siguiente">
              <span>
                <IconButton
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages || loading}
                  size="small"
                >
                  <ChevronRightIcon />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Última página">
              <span>
                <IconButton
                  onClick={handleLastPage}
                  disabled={currentPage === totalPages || loading}
                  size="small"
                >
                  <LastPageIcon />
                </IconButton>
              </span>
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

          {/* Botón de Escaneo QR */}
          <Box sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant={qrScannerActive ? 'contained' : 'outlined'}
                startIcon={<QrCodeScannerIcon />}
                onClick={() => setQrScannerActive(!qrScannerActive)}
                color={qrScannerActive ? 'primary' : 'inherit'}
                sx={{ minWidth: { xs: '100%', sm: 200 } }}
              >
                {qrScannerActive ? 'Cancelar Escaneo' : 'Escanear Carnet'}
              </Button>

              {qrScannerActive && (
                <Box sx={{ display: 'flex', gap: 1, flex: 1, width: { xs: '100%', sm: 'auto' } }}>
                  <TextField
                    autoFocus
                    placeholder="Escanee o escriba el código..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault(); // Prevenir submit del formulario
                        const input = e.currentTarget as HTMLInputElement;
                        handleQRScan(input.value);
                        // No limpiamos el valor aquí por si hay error, para que el usuario vea qué pasó
                      }
                    }}
                    sx={{ flex: 1 }}
                    helperText="Presione Enter o el botón ✅ al terminar"
                    size="small"
                    id="qr-input-field"
                  />
                  <Tooltip title="Procesar código escaneado">
                    <IconButton
                      color="primary"
                      onClick={() => {
                        const input = document.getElementById('qr-input-field') as HTMLInputElement;
                        if (input) handleQRScan(input.value);
                      }}
                      sx={{
                        bgcolor: 'primary.main',
                        color: 'white',
                        '&:hover': { bgcolor: 'primary.dark' },
                        height: 40,
                        width: 40
                      }}
                    >
                      <CheckCircleIcon />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>
            {qrError && (
              <Alert severity="error" onClose={() => setQrError('')} sx={{ py: 0.5 }}>
                {qrError}
              </Alert>
            )}
          </Box>

          <Box sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
            gap: { xs: 1.5, sm: 2 },
            pt: 2
          }}>
            {/* Fila 1: Información de identificación */}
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
              label="Documento de Identidad *"
              value={formData.documento_visitante}
              onChange={(e) => {
                setFormData({ ...formData, documento_visitante: e.target.value });
                validateRut(e.target.value);
              }}
              required
              error={!!rutError}
              helperText={rutError || ''}
            />

            {/* Fila 2: Nombre completo */}
            <TextField
              fullWidth
              label="Nombre *"
              value={formData.nombre_visitante}
              onChange={(e) => {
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

            {/* Fila 3: Información de la visita */}
            <TextField
              fullWidth
              label="Apellido Materno"
              value={formData.apellido_materno || ''}
              onChange={(e) => setFormData({ ...formData, apellido_materno: e.target.value })}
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

            {/* Fila 4: Departamento */}
            <TextField
              fullWidth
              label="Departamento que visita"
              value={formData.departamento_visita || ''}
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
                  checked={formData.ingreso_vehiculo || false}
                  onChange={(e) => setFormData({ ...formData, ingreso_vehiculo: e.target.checked })}
                />
              }
              label="Ingreso con vehículo"
            />
          </Box>

          {/* Campos de vehículo - Solo se muestran si ingreso_vehiculo es true */}
          {formData.ingreso_vehiculo && (
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: { xs: 1.5, sm: 2 },
              mt: { xs: 1, sm: 1.5 },
              mb: { xs: 1.5, sm: 2 },
              p: { xs: 1.5, sm: 2 },
              bgcolor: 'grey.50',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'grey.200'
            }}>
              <TextField
                fullWidth
                label="Placa del Vehículo *"
                value={formData.vehiculo_placa}
                onChange={(e) => setFormData({ ...formData, vehiculo_placa: e.target.value })}
                placeholder="Ej: ABC123"
                required
                error={!formData.vehiculo_placa}
                helperText={!formData.vehiculo_placa ? 'Campo obligatorio' : ''}
              />
              <TextField
                fullWidth
                label="Modelo del Vehículo *"
                value={formData.vehiculo_modelo}
                onChange={(e) => setFormData({ ...formData, vehiculo_modelo: e.target.value })}
                placeholder="Ej: Toyota Corolla"
                required
                error={!formData.vehiculo_modelo}
                helperText={!formData.vehiculo_modelo ? 'Campo obligatorio' : ''}
              />
              <TextField
                fullWidth
                label="Color del Vehículo *"
                value={formData.vehiculo_color}
                onChange={(e) => setFormData({ ...formData, vehiculo_color: e.target.value })}
                placeholder="Ej: Blanco"
                required
                error={!formData.vehiculo_color}
                helperText={!formData.vehiculo_color ? 'Campo obligatorio' : ''}
              />
            </Box>
          )}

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
                } else {
                  setFormData({ ...formData, estado: nuevoEstado });
                  setShowResetAlert(false);
                }
              }}
              label="Estado *"
            >
              <MenuItem value="activa">Activa</MenuItem>
              <MenuItem value="completada">Completada</MenuItem>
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
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={
              !formData.nombre_visitante?.trim() ||
              !formData.documento_visitante?.trim() ||
              !!rutError ||
              (formData.ingreso_vehiculo && (!formData.vehiculo_placa?.trim() || !formData.vehiculo_modelo?.trim() || !formData.vehiculo_color?.trim()))
            }
            sx={{
              minWidth: { xs: '100%', sm: 200 },
              bgcolor: 'grey.600',
              '&:hover': { bgcolor: 'grey.700' },
              order: { xs: 1, sm: 2 }
            }}
          >
            {selectedVisita ? 'Actualizar Visita' : 'Registrar Visita'}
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
