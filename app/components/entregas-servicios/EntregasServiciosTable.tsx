'use client';

import React, { memo } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography, Box, IconButton, Tooltip, Chip, useMediaQuery, useTheme, Card } from '@mui/material';
import { CardContent, Avatar, Divider } from '@mui/material';

import { Visibility as VisibilityIcon, ExitToApp as ExitToAppIcon, Person as PersonIcon, Business as BusinessIcon, DirectionsCar as DirectionsCarIcon, Schedule as ScheduleIcon } from '@mui/icons-material';
import { EntregaServicio } from '@/app/services/entregas-servicios.service';
interface EntregasServiciosTableProps {
  entregas: EntregaServicio[];
  onEdit: (entrega: EntregaServicio) => void;
  onRegistrarSalida: (id: number) => void;
}

function EntregasServiciosTable({ 
  entregas: _entregas, // TODO: Implementar renderizado de datos
  onEdit, 
  onRegistrarSalida 
}: EntregasServiciosTableProps) {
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
        {_entregas.length === 0 ? (
          <Card sx={{ p: 4, textAlign: 'center' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="h6" color="text.secondary">
                No se encontraron entregas y servicios
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Intenta ajustar los filtros o crear una nueva entrega externa
              </Typography>
            </Box>
          </Card>
        ) : (
          _entregas.map((entrega) => (
            <Card key={entrega.id} sx={{ overflow: 'visible' }}>
              <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                {/* Header con nombre y estado */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                      <PersonIcon />
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, fontSize: '0.95rem' }}>
                        {entrega.nombre_completo}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {entrega.tipo_documento} {entrega.documento}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={getEstadoLabel(entrega.estado)}
                    color={getEstadoColor(entrega.estado)}
                    size="small"
                    sx={{ fontSize: '0.75rem' }}
                  />
                </Box>

                <Divider sx={{ my: 1.5 }} />

                {/* Información detallada */}
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {entrega.empresa && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <BusinessIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {entrega.empresa}
                      </Typography>
                    </Box>
                  )}

                  {entrega.vehiculo_placa && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DirectionsCarIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {entrega.vehiculo_placa} {entrega.vehiculo_modelo && `- ${entrega.vehiculo_modelo}`}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="body2" color="text.secondary">
                      Entrada: {entrega.fecha_entrada} {entrega.hora_entrada && `- ${entrega.hora_entrada}`}
                    </Typography>
                  </Box>

                  {entrega.fecha_salida && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        Salida: {entrega.fecha_salida} {entrega.hora_salida && `- ${entrega.hora_salida}`}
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
                      onClick={() => onEdit(entrega)}
                    >
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {entrega.estado === 'activa' && entrega.id && (
                    <Tooltip title="Registrar salida">
                      <IconButton
                        size="small"
                        color="success"
                        onClick={() => onRegistrarSalida(entrega.id!)}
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
          {_entregas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <PersonIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
                  <Typography variant="h6" color="text.secondary">
                    No se encontraron entregas y servicios
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva entrega externa
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            _entregas.map((entrega) => (
              <TableRow key={entrega.id} hover>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                      <PersonIcon fontSize="small" />
                    </Avatar>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {entrega.nombre_completo}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {entrega.tipo_documento} {entrega.documento}
                  </Typography>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {entrega.empresa || '-'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  {entrega.vehiculo_placa ? (
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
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
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Typography variant="body2" color="text.secondary">
                    {entrega.fecha_entrada}
                  </Typography>
                  {entrega.hora_entrada && (
                    <Typography variant="caption" color="text.secondary">
                      {entrega.hora_entrada}
                    </Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  {entrega.fecha_salida ? (
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        {entrega.fecha_salida}
                      </Typography>
                      {entrega.hora_salida && (
                        <Typography variant="caption" color="text.secondary">
                          {entrega.hora_salida}
                        </Typography>
                      )}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">-</Typography>
                  )}
                </TableCell>
                <TableCell sx={{ py: { xs: 1, sm: 1.5 } }}>
                  <Chip
                    label={getEstadoLabel(entrega.estado)}
                    color={getEstadoColor(entrega.estado)}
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
                        onClick={() => onEdit(entrega)}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {entrega.estado === 'activa' && entrega.id && (
                      <Tooltip title="Registrar salida">
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => onRegistrarSalida(entrega.id!)}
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

export default memo(EntregasServiciosTable);

