'use client';

import React, { memo } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography, Box, IconButton, Tooltip, Chip, useMediaQuery, useTheme, Card } from '@mui/material';
import { CardContent } from '@mui/material';
import { Avatar } from '@mui/material';
import { Divider } from '@mui/material';

import { Visibility as VisibilityIcon, ExitToApp as ExitToAppIcon, Person as PersonIcon, Home as HomeIcon, DirectionsCar as DirectionsCarIcon, Schedule as ScheduleIcon, Phone as PhoneIcon } from '@mui/icons-material';
import { Visita } from '@/app/services/visitas.service';
interface VisitasTableProps {
  visitas: Visita[];
  onEdit: (visita: Visita) => void;
  onRegistrarSalida: (id: number) => void;
}

function VisitasTable({ 
  visitas, 
  onEdit, 
  onRegistrarSalida 
}: VisitasTableProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const getEstadoLabel = (estado: string) => {
    const labels: { [key: string]: string } = {
      'programada': 'Programada',
      'activa': 'Activa',
      'completada': 'Completada',
      'cancelada': 'Cancelada'
    };
    return labels[estado] || estado;
  };

  const getEstadoColor = (estado: string) => {
    const colors: { [key: string]: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' } = {
      'programada': 'info',
      'activa': 'warning',
      'completada': 'success',
      'cancelada': 'error'
    };
    return colors[estado] || 'default';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return 'No registrada';
    return timeString;
  };

  // Vista móvil
  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {visitas.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="h6" color="text.secondary">
                No se encontraron visitas
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Intenta ajustar los filtros o crear una nueva visita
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
                        {visita.nombre_visitante}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {visita.tipo_documento} {visita.documento_visitante}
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
                  {/* Residente */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <HomeIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      <strong>Residente:</strong> {visita.residente?.nombre} {visita.residente?.apellido_paterno}
                      {visita.residente?.apellido_materno && ` ${visita.residente.apellido_materno}`}
                    </Typography>
                  </Box>
                  
                  {/* Dirección */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <HomeIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      <strong>Dirección:</strong> {visita.residente?.numero_residencia || visita.residente?.direccion_residencia || 'Sin dirección'}
                    </Typography>
                  </Box>

                  {/* Fecha y hora */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      <strong>Fecha:</strong> {formatDate(visita.fecha_visita)}
                    </Typography>
                  </Box>

                  {visita.hora_entrada && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        <strong>Entrada:</strong> {formatTime(visita.hora_entrada)}
                      </Typography>
                    </Box>
                  )}

                  {visita.hora_salida && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ExitToAppIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        <strong>Salida:</strong> {formatTime(visita.hora_salida)}
                      </Typography>
                    </Box>
                  )}

                  {/* Teléfono */}
                  {visita.telefono_visitante && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PhoneIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        <strong>Teléfono:</strong> {visita.telefono_visitante}
                      </Typography>
                    </Box>
                  )}

                  {/* Vehículo */}
                  {visita.vehiculo_placa && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DirectionsCarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        <strong>Vehículo:</strong> {visita.vehiculo_placa}
                        {visita.vehiculo_modelo && ` - ${visita.vehiculo_modelo}`}
                        {visita.vehiculo_color && ` (${visita.vehiculo_color})`}
                      </Typography>
                    </Box>
                  )}

                  {/* Observaciones */}
                  {visita.observaciones && (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Observaciones:</strong> {visita.observaciones}
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Acciones */}
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2 }}>
                  <Tooltip title="Ver detalles">
                    <IconButton
                      size="small"
                      onClick={() => onEdit(visita)}
                      sx={{ color: 'primary.main' }}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </Tooltip>
                  
                  {visita.estado === 'activa' && (
                    <Tooltip title="Registrar salida">
                      <IconButton
                        size="small"
                        onClick={() => onRegistrarSalida(visita.id!)}
                        sx={{ color: 'success.main' }}
                      >
                        <ExitToAppIcon />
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

  // Vista desktop
  return (
    <TableContainer component={Paper} sx={{ maxHeight: 600 }}>
      <Table stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Visitante</TableCell>
            <TableCell>Residente</TableCell>
            <TableCell>Fecha</TableCell>
            <TableCell>Hora Entrada</TableCell>
            <TableCell>Hora Salida</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell>Vehículo</TableCell>
            <TableCell align="center">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visitas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                  <Typography variant="h6" color="text.secondary">
                    No se encontraron visitas
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            visitas.map((visita) => (
              <TableRow key={visita.id} hover>
                <TableCell>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {visita.nombre_visitante}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.tipo_documento} {visita.documento_visitante}
                    </Typography>
                    {visita.telefono_visitante && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        📞 {visita.telefono_visitante}
                      </Typography>
                    )}
                  </Box>
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2">
                      {visita.residente?.nombre} {visita.residente?.apellido_paterno}
                      {visita.residente?.apellido_materno && ` ${visita.residente.apellido_materno}`}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.residente?.numero_residencia || visita.residente?.direccion_residencia || 'Sin dirección'}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(visita.fecha_visita)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatTime(visita.hora_entrada)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatTime(visita.hora_salida)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={getEstadoLabel(visita.estado)}
                    color={getEstadoColor(visita.estado)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {visita.vehiculo_placa ? (
                    <Box>
                      <Typography variant="body2">
                        {visita.vehiculo_placa}
                      </Typography>
                      {visita.vehiculo_modelo && (
                        <Typography variant="caption" color="text.secondary">
                          {visita.vehiculo_modelo}
                          {visita.vehiculo_color && ` (${visita.vehiculo_color})`}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Sin vehículo
                    </Typography>
                  )}
                </TableCell>
                <TableCell align="center">
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Ver detalles">
                      <IconButton
                        size="small"
                        onClick={() => onEdit(visita)}
                        sx={{ color: 'primary.main' }}
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    
                    {visita.estado === 'activa' && (
                      <Tooltip title="Registrar salida">
                        <IconButton
                          size="small"
                          onClick={() => onRegistrarSalida(visita.id!)}
                          sx={{ color: 'success.main' }}
                        >
                          <ExitToAppIcon />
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

export default memo(VisitasTable);
