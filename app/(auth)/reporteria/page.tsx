'use client';
import { Assessment as AssessmentIcon, FilterList as FilterIcon, Refresh as RefreshIcon, PictureAsPdf as PdfIcon, TableChart as ExcelIcon, Timeline as TimelineIcon, TrendingUp as TrendingUpIcon, Book as BookIcon, RefreshIcon } from '@mui/icons-material';
import { Box, Card, Typography, Paper, Button, FormControl, Select, MenuItem, TextField, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Skeleton, Alert, IconButton, Tooltip, InputLabel } from '@mui/material';
import { useEffect, useMemo, useState, memo } from 'react';

// import { useAuth } from '@/app/context/AuthContext'; // Comentado: imports no utilizados

interface ReportData {
  id: string;
  tipo: string;
  titulo: string;
  fecha: string;
  datos: any;
  estado: 'completado' | 'procesando' | 'error';
}

interface ReportFilter {
  fechaInicio: string;
  fechaFin: string;
  tipoReporte: string;
  categoria: string;
}

// 🚀 OPTIMIZACIÓN: Memoizar ReportCard para evitar re-renderizados
const ReportCard = memo(function ReportCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  color, 
  bgColor,
  onClick 
}: {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  onClick?: () => void;
}) {
  return (
    <Card 
      sx={{ 
        p: 2.5, 
        height: '100%',
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        '&:hover': onClick ? {
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          transform: 'translateY(-2px)',
        } : {},
        transition: 'all 0.3s ease',
      }}
      onClick={onClick}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {title}
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
            {value}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: 2,
            bgcolor: bgColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: color,
          }}
        >
          {icon}
        </Box>
      </Box>
    </Card>
  );
});

export default function ReporteriaPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<ReportData[]>([]);
  const [filters, setFilters] = useState<ReportFilter>({
    fechaInicio: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    fechaFin: new Date().toISOString().split('T')[0],
    tipoReporte: 'todos',
    categoria: 'todos'
  });

  // 🚀 OPTIMIZACIÓN: Memoizar estadísticas de reportes
  const reportStats = useMemo(() => [
    {
      title: "Reportes Generados",
      value: reports.length,
      subtitle: "Este mes",
      icon: <AssessmentIcon sx={{ fontSize: 32 }} />,
      color: "#1976d2",
      bgColor: "rgba(25, 118, 210, 0.1)"
    },
    {
      title: "Accesos Registrados",
      value: "1,247",
      subtitle: "Últimos 7 días",
      icon: <TimelineIcon sx={{ fontSize: 32 }} />,
      color: "#4caf50",
      bgColor: "rgba(76, 175, 80, 0.1)"
    },
    {
      title: "Visitas Procesadas",
      value: "89",
      subtitle: "Hoy",
      icon: <BookIcon sx={{ fontSize: 32 }} />,
      color: "#ff9800",
      bgColor: "rgba(255, 152, 0, 0.1)"
    },
    {
      title: "Tendencia",
      value: "+12%",
      subtitle: "vs mes anterior",
      icon: <TrendingUpIcon sx={{ fontSize: 32 }} />,
      color: "#9c27b0",
      bgColor: "rgba(156, 39, 176, 0.1)"
    }
  ], [reports.length]);

  // 🚀 OPTIMIZACIÓN: Memoizar tipos de reportes
  const tiposReporte = useMemo(() => [
    { value: 'todos', label: 'Todos los reportes' },
    { value: 'accesos', label: 'Reporte de Accesos' },
    { value: 'visitas', label: 'Reporte de Visitas' },
    { value: 'usuarios', label: 'Reporte de Usuarios' },
    { value: 'residentes', label: 'Reporte de Residentes' },
    { value: 'auditoria', label: 'Reporte de Auditoría' },
  ], []);

  const categorias = useMemo(() => [
    { value: 'todos', label: 'Todas las categorías' },
    { value: 'diario', label: 'Reportes Diarios' },
    { value: 'semanal', label: 'Reportes Semanales' },
    { value: 'mensual', label: 'Reportes Mensuales' },
    { value: 'personalizado', label: 'Reportes Personalizados' },
  ], []);

  useEffect(() => {
    const loadReports = async () => {
      if (!token) return;

      try {
        // Simular carga de reportes
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mock data para reportes
        const mockReports: ReportData[] = [
          {
            id: '1',
            tipo: 'accesos',
            titulo: 'Reporte de Accesos - Última Semana',
            fecha: new Date().toISOString(),
            datos: { total: 156, exitosos: 142, fallidos: 14 },
            estado: 'completado'
          },
          {
            id: '2',
            tipo: 'visitas',
            titulo: 'Reporte de Visitas - Octubre 2025',
            fecha: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            datos: { total: 89, activas: 12, completadas: 77 },
            estado: 'completado'
          },
          {
            id: '3',
            tipo: 'usuarios',
            titulo: 'Reporte de Usuarios Activos',
            fecha: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            datos: { total: 45, activos: 42, inactivos: 3 },
            estado: 'completado'
          }
        ];
        
        setReports(mockReports);
      } catch (error) {
        console.error('Error al cargar reportes:', error);
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, [token]);

  const handleFilterChange = (field: keyof ReportFilter, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleGenerateReport = () => {
    // Lógica para generar nuevo reporte
    console.log('Generando reporte con filtros:', filters);
  };

  const handleDownloadReport = (reportId: string, format: 'pdf' | 'excel') => {
    console.log(`Descargando reporte ${reportId} en formato ${format}`);
  };

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'completado': return 'success';
      case 'procesando': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getEstadoLabel = (estado: string) => {
    switch (estado) {
      case 'completado': return 'Completado';
      case 'procesando': return 'Procesando';
      case 'error': return 'Error';
      default: return 'Desconocido';
    }
  };

  return (
    <Box>

      {/* Estadísticas de Reportes */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        {loading ? (
          <>
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} sx={{ p: 2.5, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton variant="text" width="60%" height={20} />
                    <Skeleton variant="text" width="40%" height={40} sx={{ mt: 1 }} />
                  </Box>
                  <Skeleton variant="circular" width={56} height={56} />
                </Box>
              </Card>
            ))}
          </>
        ) : (
          reportStats.map((stat, index) => (
            <ReportCard
              key={index}
              title={stat.title}
              value={stat.value}
              subtitle={stat.subtitle}
              icon={stat.icon}
              color={stat.color}
              bgColor={stat.bgColor}
            />
          ))
        )}
      </Box>

      {/* Filtros y Generación de Reportes */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <FilterIcon sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Filtros y Generación
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 3, mb: 3 }}>
          <TextField
            label="Fecha Inicio"
            type="date"
            value={filters.fechaInicio}
            onChange={(e) => handleFilterChange('fechaInicio', e.target.value)}
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="Fecha Fin"
            type="date"
            value={filters.fechaFin}
            onChange={(e) => handleFilterChange('fechaFin', e.target.value)}
            size="small"
            fullWidth
            InputLabelProps={{ shrink: true }}
          />
          <FormControl fullWidth size="small">
            <Select
              value={filters.tipoReporte}
              onChange={(e) => handleFilterChange('tipoReporte', e.target.value)}
            >
              {tiposReporte.map((tipo) => (
                <MenuItem key={tipo.value} value={tipo.value}>
                  {tipo.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth size="small">
            <Select
              value={filters.categoria}
              onChange={(e) => handleFilterChange('categoria', e.target.value)}
            >
              {categorias.map((cat) => (
                <MenuItem key={cat.value} value={cat.value}>
                  {cat.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            startIcon={<AssessmentIcon />}
            onClick={handleGenerateReport}
            sx={{ minWidth: 180 }}
          >
            Generar Reporte
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => window.location.reload()}
          >
            Actualizar
          </Button>
        </Box>
      </Paper>

      {/* Lista de Reportes */}
      <Paper sx={{ borderRadius: 2 }}>
        <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Reportes Generados
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ p: 3 }}>
            {[1, 2, 3].map((i) => (
              <Box key={i} sx={{ mb: 2 }}>
                <Skeleton variant="rectangular" height={60} />
              </Box>
            ))}
          </Box>
        ) : reports.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="info">
              No hay reportes generados. Usa los filtros para generar un nuevo reporte.
            </Alert>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Título</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell align="center">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {report.titulo}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={report.tipo.toUpperCase()} 
                        size="small" 
                        color="primary" 
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      {new Date(report.fecha).toLocaleDateString('es-ES')}
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={getEstadoLabel(report.estado)}
                        color={getEstadoColor(report.estado) as any}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Tooltip title="Descargar PDF">
                          <IconButton 
                            size="small"
                            onClick={() => handleDownloadReport(report.id, 'pdf')}
                          >
                            <PdfIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Descargar Excel">
                          <IconButton 
                            size="small"
                            onClick={() => handleDownloadReport(report.id, 'excel')}
                          >
                            <ExcelIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}