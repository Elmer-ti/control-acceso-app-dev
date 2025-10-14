'use client';

import { useState, useEffect, useMemo, memo } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import {
  Box,
  Card,
  Typography,
  Paper,
  Button,
  FormControl,
  Select,
  MenuItem,
  TextField,
  Switch,
  FormControlLabel,
  Alert,
  Skeleton,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Security as SecurityIcon,
  Notifications as NotificationsIcon,
  Storage as StorageIcon,
  Backup as BackupIcon,
  Restore as RestoreIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Add as AddIcon,
} from '@mui/icons-material';

interface ConfigSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  settings: ConfigSetting[];
}

interface ConfigSetting {
  id: string;
  label: string;
  description: string;
  type: 'text' | 'number' | 'boolean' | 'select';
  value: any;
  options?: { value: string; label: string }[];
  required?: boolean;
  min?: number;
  max?: number;
}

interface BackupItem {
  id: string;
  name: string;
  date: string;
  size: string;
  type: 'automatic' | 'manual';
}

// ConfigCard eliminado - ya no se usa

export default function ConfiguracionPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [configSections, setConfigSections] = useState<ConfigSection[]>([]);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [openBackupDialog, setOpenBackupDialog] = useState(false);
  const [openRestoreDialog, setOpenRestoreDialog] = useState(false);

  // configCards eliminado - ya no se usa

  const tabs = [
    { label: 'General', icon: <SettingsIcon /> },
    { label: 'Seguridad', icon: <SecurityIcon /> },
    { label: 'Notificaciones', icon: <NotificationsIcon /> },
    { label: 'Respaldo', icon: <BackupIcon /> },
  ];

  useEffect(() => {
    const loadConfig = async () => {
      if (!token) return;

      try {
        // Simular carga de configuración
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mock data para configuración
        const mockConfigSections: ConfigSection[] = [
          {
            id: 'general',
            title: 'Configuración General',
            description: 'Ajustes básicos del sistema',
            icon: <SettingsIcon />,
            settings: [
              {
                id: 'nombre_organizacion',
                label: 'Nombre de la Organización',
                description: 'Nombre que aparecerá en el sistema',
                type: 'text',
                value: 'Residencial Los Pinos',
                required: true
              },
              {
                id: 'timezone',
                label: 'Zona Horaria',
                description: 'Zona horaria del sistema',
                type: 'select',
                value: 'America/Mexico_City',
                options: [
                  { value: 'America/Mexico_City', label: 'México (GMT-6)' },
                  { value: 'America/New_York', label: 'Nueva York (GMT-5)' },
                  { value: 'Europe/Madrid', label: 'Madrid (GMT+1)' }
                ]
              },
              {
                id: 'idioma',
                label: 'Idioma',
                description: 'Idioma de la interfaz',
                type: 'select',
                value: 'es',
                options: [
                  { value: 'es', label: 'Español' },
                  { value: 'en', label: 'English' }
                ]
              }
            ]
          },
          {
            id: 'seguridad',
            title: 'Configuración de Seguridad',
            description: 'Parámetros de seguridad y autenticación',
            icon: <SecurityIcon />,
            settings: [
              {
                id: 'session_timeout',
                label: 'Tiempo de Sesión (minutos)',
                description: 'Tiempo de inactividad antes de cerrar sesión',
                type: 'number',
                value: 30,
                min: 5,
                max: 480
              },
              {
                id: 'password_policy',
                label: 'Política de Contraseñas',
                description: 'Requerir contraseñas complejas',
                type: 'boolean',
                value: true
              },
              {
                id: 'two_factor',
                label: 'Autenticación de Dos Factores',
                description: 'Habilitar 2FA para usuarios',
                type: 'boolean',
                value: false
              }
            ]
          },
          {
            id: 'notificaciones',
            title: 'Configuración de Notificaciones',
            description: 'Alertas y notificaciones del sistema',
            icon: <NotificationsIcon />,
            settings: [
              {
                id: 'email_notifications',
                label: 'Notificaciones por Email',
                description: 'Enviar notificaciones por correo electrónico',
                type: 'boolean',
                value: true
              },
              {
                id: 'email_smtp',
                label: 'Servidor SMTP',
                description: 'Servidor de correo para notificaciones',
                type: 'text',
                value: 'smtp.gmail.com'
              },
              {
                id: 'alert_visits',
                label: 'Alertas de Visitas',
                description: 'Notificar sobre visitas no autorizadas',
                type: 'boolean',
                value: true
              }
            ]
          }
        ];

        const mockBackups: BackupItem[] = [
          {
            id: '1',
            name: 'Respaldo Automático - Octubre 2025',
            date: '2025-10-11 02:00:00',
            size: '2.3 MB',
            type: 'automatic'
          },
          {
            id: '2',
            name: 'Respaldo Manual - Pre Migración',
            date: '2025-10-10 15:30:00',
            size: '2.1 MB',
            type: 'manual'
          },
          {
            id: '3',
            name: 'Respaldo Automático - Octubre 2025',
            date: '2025-10-09 02:00:00',
            size: '2.0 MB',
            type: 'automatic'
          }
        ];
        
        setConfigSections(mockConfigSections);
        setBackups(mockBackups);
      } catch (error) {
        console.error('Error al cargar configuración:', error);
      } finally {
        setLoading(false);
      }
    };

    loadConfig();
  }, [token]);

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleSettingChange = (sectionId: string, settingId: string, value: any) => {
    setConfigSections(prev => prev.map(section => 
      section.id === sectionId 
        ? {
            ...section,
            settings: section.settings.map(setting => 
              setting.id === settingId 
                ? { ...setting, value }
                : setting
            )
          }
        : section
    ));
  };

  const handleSaveSettings = () => {
    console.log('Guardando configuración:', configSections);
    // Aquí iría la lógica para guardar en la API
  };

  const handleCreateBackup = () => {
    console.log('Creando respaldo...');
    setOpenBackupDialog(false);
  };

  const handleRestoreBackup = (backupId: string) => {
    console.log('Restaurando respaldo:', backupId);
    setOpenRestoreDialog(false);
  };

  const renderGeneralSettings = () => {
    const section = configSections.find(s => s.id === 'general');
    if (!section) return null;

    return (
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, 
        gap: { xs: 2, sm: 3 } 
      }}>
        {section.settings.map((setting) => (
          <Card key={setting.id} sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography 
              variant="h6" 
              sx={{ 
                mb: 1,
                fontSize: { xs: '1rem', sm: '1.25rem' }
              }}
            >
              {setting.label}
            </Typography>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                mb: 2,
                fontSize: { xs: '0.75rem', sm: '0.875rem' }
              }}
            >
              {setting.description}
            </Typography>
            
            {setting.type === 'text' && (
              <TextField
                fullWidth
                value={setting.value}
                onChange={(e) => handleSettingChange('general', setting.id, e.target.value)}
                size="small"
              />
            )}
            
            {setting.type === 'select' && (
              <FormControl fullWidth size="small">
                <Select
                  value={setting.value}
                  onChange={(e) => handleSettingChange('general', setting.id, e.target.value)}
                >
                  {setting.options?.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Card>
        ))}
      </Box>
    );
  };

  const renderSecuritySettings = () => {
    const section = configSections.find(s => s.id === 'seguridad');
    if (!section) return null;

    return (
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, 
        gap: { xs: 2, sm: 3 } 
      }}>
        {section.settings.map((setting) => (
          <Card key={setting.id} sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography 
              variant="h6" 
              sx={{ 
                mb: 1,
                fontSize: { xs: '1rem', sm: '1.25rem' }
              }}
            >
              {setting.label}
            </Typography>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                mb: 2,
                fontSize: { xs: '0.75rem', sm: '0.875rem' }
              }}
            >
              {setting.description}
            </Typography>
            
            {setting.type === 'boolean' && (
              <FormControlLabel
                control={
                  <Switch
                    checked={setting.value}
                    onChange={(e) => handleSettingChange('seguridad', setting.id, e.target.checked)}
                  />
                }
                label={setting.value ? 'Habilitado' : 'Deshabilitado'}
              />
            )}
            
            {setting.type === 'number' && (
              <TextField
                fullWidth
                type="number"
                value={setting.value}
                onChange={(e) => handleSettingChange('seguridad', setting.id, parseInt(e.target.value))}
                size="small"
                inputProps={{ min: setting.min, max: setting.max }}
              />
            )}
          </Card>
        ))}
      </Box>
    );
  };

  const renderNotificationSettings = () => {
    const section = configSections.find(s => s.id === 'notificaciones');
    if (!section) return null;

    return (
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, 
        gap: { xs: 2, sm: 3 } 
      }}>
        {section.settings.map((setting) => (
          <Card key={setting.id} sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography 
              variant="h6" 
              sx={{ 
                mb: 1,
                fontSize: { xs: '1rem', sm: '1.25rem' }
              }}
            >
              {setting.label}
            </Typography>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                mb: 2,
                fontSize: { xs: '0.75rem', sm: '0.875rem' }
              }}
            >
              {setting.description}
            </Typography>
            
            {setting.type === 'boolean' && (
              <FormControlLabel
                control={
                  <Switch
                    checked={setting.value}
                    onChange={(e) => handleSettingChange('notificaciones', setting.id, e.target.checked)}
                  />
                }
                label={setting.value ? 'Habilitado' : 'Deshabilitado'}
              />
            )}
            
            {setting.type === 'text' && (
              <TextField
                fullWidth
                value={setting.value}
                onChange={(e) => handleSettingChange('notificaciones', setting.id, e.target.value)}
                size="small"
              />
            )}
          </Card>
        ))}
      </Box>
    );
  };

  const renderBackupSettings = () => {
    return (
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">
            Gestión de Respaldos
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpenBackupDialog(true)}
          >
            Crear Respaldo
          </Button>
        </Box>

        {loading ? (
          <Box>
            {[1, 2, 3].map((i) => (
              <Card key={i} sx={{ p: 3, mb: 2 }}>
                <Skeleton variant="rectangular" height={60} />
              </Card>
            ))}
          </Box>
        ) : (
          <List>
            {backups.map((backup) => (
              <ListItem key={backup.id} sx={{ bgcolor: 'background.paper', mb: 1, borderRadius: 1 }}>
                <ListItemIcon>
                  <StorageIcon color="primary" />
                </ListItemIcon>
                <ListItemText
                  primary={backup.name}
                  secondary={`${backup.date} • ${backup.size}`}
                />
                <Chip 
                  label={backup.type === 'automatic' ? 'Automático' : 'Manual'}
                  color={backup.type === 'automatic' ? 'primary' : 'secondary'}
                  size="small"
                  sx={{ mr: 2 }}
                />
                <ListItemSecondaryAction>
                  <Tooltip title="Restaurar">
                    <IconButton 
                      size="small"
                      onClick={() => setOpenRestoreDialog(true)}
                    >
                      <RestoreIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Descargar">
                    <IconButton size="small">
                      <BackupIcon />
                    </IconButton>
                  </Tooltip>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 1, sm: 2 } }}>

      {/* Cards de Configuración - ELIMINADAS */}

      {/* Tabs de Configuración */}
      <Paper sx={{ borderRadius: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs 
            value={activeTab} 
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': {
                minWidth: { xs: 'auto', sm: 120 },
                fontSize: { xs: '0.75rem', sm: '0.875rem' }
              }
            }}
          >
            {tabs.map((tab, index) => (
              <Tab
                key={index}
                icon={tab.icon}
                label={tab.label}
                iconPosition="start"
              />
            ))}
          </Tabs>
        </Box>

        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          {activeTab === 0 && renderGeneralSettings()}
          {activeTab === 1 && renderSecuritySettings()}
          {activeTab === 2 && renderNotificationSettings()}
          {activeTab === 3 && renderBackupSettings()}
        </Box>

        {/* Botones de Acción */}
        <Box sx={{ 
          p: { xs: 2, sm: 3 }, 
          borderTop: 1, 
          borderColor: 'divider', 
          display: 'flex', 
          gap: { xs: 1, sm: 2 },
          flexDirection: { xs: 'column', sm: 'row' }
        }}>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSaveSettings}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            Guardar Cambios
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => window.location.reload()}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            Restablecer
          </Button>
        </Box>
      </Paper>

      {/* Dialog para Crear Respaldo */}
      <Dialog 
        open={openBackupDialog} 
        onClose={() => setOpenBackupDialog(false)}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            m: { xs: 2, sm: 3 }
          }
        }}
      >
        <DialogTitle sx={{ 
          fontSize: { xs: '1.1rem', sm: '1.25rem' },
          p: { xs: 2, sm: 3 }
        }}>
          Crear Respaldo
        </DialogTitle>
        <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mb: 2,
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            Se creará un respaldo completo de la base de datos y archivos del sistema.
          </Typography>
          <Alert severity="info" sx={{ mb: 2 }}>
            El proceso puede tomar varios minutos dependiendo del tamaño de los datos.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ 
          p: { xs: 2, sm: 3 },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 1, sm: 2 }
        }}>
          <Button 
            onClick={() => setOpenBackupDialog(false)}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 2, sm: 1 }
            }}
          >
            Cancelar
          </Button>
          <Button 
            variant="contained" 
            onClick={handleCreateBackup}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 1, sm: 2 }
            }}
          >
            Crear Respaldo
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog para Restaurar Respaldo */}
      <Dialog 
        open={openRestoreDialog} 
        onClose={() => setOpenRestoreDialog(false)}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            m: { xs: 2, sm: 3 }
          }
        }}
      >
        <DialogTitle sx={{ 
          fontSize: { xs: '1.1rem', sm: '1.25rem' },
          p: { xs: 2, sm: 3 }
        }}>
          Restaurar Respaldo
        </DialogTitle>
        <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mb: 2,
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            Esta acción reemplazará todos los datos actuales con los del respaldo seleccionado.
          </Typography>
          <Alert severity="warning" sx={{ mb: 2 }}>
            <strong>Advertencia:</strong> Esta acción no se puede deshacer. Se recomienda crear un respaldo actual antes de proceder.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ 
          p: { xs: 2, sm: 3 },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 1, sm: 2 }
        }}>
          <Button 
            onClick={() => setOpenRestoreDialog(false)}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 2, sm: 1 }
            }}
          >
            Cancelar
          </Button>
          <Button 
            variant="contained" 
            color="warning" 
            onClick={() => handleRestoreBackup('1')}
            sx={{ 
              width: { xs: '100%', sm: 'auto' },
              order: { xs: 1, sm: 2 }
            }}
          >
            Restaurar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}