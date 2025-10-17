'use client';

import React, { memo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Chip,
  useMediaQuery,
  useTheme,
  Card,
  CardContent,
  Avatar,
  Divider
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  ExitToApp as ExitToAppIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  DirectionsCar as DirectionsCarIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';

import { VisitaExterna } from '@/app/services/visitas-externas.service';

interface VisitasExternasTableProps {
  visitas: VisitaExterna[];
  onEdit: (visita: VisitaExterna) => void;
  onRegistrarSalida: (id: number) => void;
}

function VisitasExternasTable({ 
  visitas, 
  onEdit, 
  onRegistrarSalida 
}: VisitasExternasTableProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const getEstadoColor = (estado: string) => {
    const colors: Record<string, 'success' | 'default' | 'error' | 'warning'> = {
      activa: 'success',
      completada: 'default',
      cancelada: 'error',
    };
    return colors[estado] || 'default';
  };

  const getEstadoLabel = (estado: string) => {
    const labels: Record<string, string> = {
      activa: 'Activa',
      completada: 'Completada',
      cancelada: 'Cancelada',
    };
    return labels[estado] || estado;
  };

  // Vista móvil con cards
  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {visitas.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="h6" color="text.secondary">
                No se encontraron visitas externas
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Intenta ajustar los filtros o crear una nueva visita externa
              </Typography>
            </Box>
          </Card>
        ) : (
          visitas.map((visita) => (
            <Card key={visita.id} sx={{ overflow: 'visible' }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                {/* Header con nombre y estado */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                      <PersonIcon />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: '0.95rem' }}>
                        {visita.nombre_completo}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {visita.tipo_documento} {visita.documento}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={getEstadoLabel(visita.estado)}
                    color={getEstadoColor(visita.estado)}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                </Box>

                <Divider sx={{ my: 1.5 }} />

                {/* Información detallada */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {visita.empresa && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <BusinessIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {visita.empresa}
                      </Typography>
                    </Box>
                  )}

                  {visita.vehiculo_placa && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DirectionsCarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {visita.vehiculo_placa} {visita.vehiculo_modelo && `- ${visita.vehiculo_modelo}`}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      Entrada: {visita.fecha_entrada} {visita.hora_entrada && `- ${visita.hora_entrada}`}
                    </Typography>
                  </Box>

                  {visita.fecha_salida && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        Salida: {visita.fecha_salida} {visita.hora_salida && `- ${visita.hora_salida}`}
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Acciones */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
                  <Tooltip title="Ver detalles">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => onEdit(visita)}
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {visita.estado === 'activa' && visita.id && (
                    <Tooltip title="Registrar salida">
                      <IconButton
                        size="small"
                        color="success"
                        onClick={() => onRegistrarSalida(visita.id!)}
                      >
                        <ExitToAppIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </CardContent>
            </Card>
          ))
        )}
      </Box>
    );
  }

  // Vista desktop con tabla
  return (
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
          <TableRow>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Nombre Completo
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Documento
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Empresa
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Vehículo
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Fecha Ingreso
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Fecha Salida
            </TableCell>
            <TableCell sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Estado
            </TableCell>
            <TableCell align="center" sx={{ 
              fontSize: { xs: '0.75rem', sm: '0.875rem' },
              fontWeight: 600,
              py: { xs: 1, sm: 1.5 }
            }}>
              Acciones
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visitas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                  <Typography variant="h6" color="text.secondary">
                    No se encontraron visitas externas
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita externa
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            visitas.map((visita) => (
              <TableRow key={visita.id} hover>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                      <PersonIcon fontSize="small" />
                    </Avatar>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {visita.nombre_completo}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {visita.tipo_documento} {visita.documento}
                  </Typography>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {visita.empresa || '-'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  {visita.vehiculo_placa ? (
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {visita.vehiculo_placa}
                      </Typography>
                      {visita.vehiculo_modelo && (
                        <Typography variant="caption" color="text.secondary">
                          {visita.vehiculo_modelo}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">-</Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {visita.fecha_entrada}
                  </Typography>
                  {visita.hora_entrada && (
                    <Typography variant="caption" color="text.secondary">
                      {visita.hora_entrada}
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  {visita.fecha_salida ? (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        {visita.fecha_salida}
                      </Typography>
                      {visita.hora_salida && (
                        <Typography variant="caption" color="text.secondary">
                          {visita.hora_salida}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">-</Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Chip
                    label={getEstadoLabel(visita.estado)}
                    color={getEstadoColor(visita.estado)}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                </TableCell>
                <TableCell align="center" sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
                    <Tooltip title="Ver detalles">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => onEdit(visita)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {visita.estado === 'activa' && visita.id && (
                      <Tooltip title="Registrar salida">
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => onRegistrarSalida(visita.id!)}
                        >
                          <ExitToAppIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default memo(VisitasExternasTable);

