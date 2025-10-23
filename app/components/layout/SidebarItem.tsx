'use client';
import { ListItem, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { memo, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  href: string;
  onClick?: () => void;
  isActive?: boolean;
}

/**
 * Componente optimizado para ítems del sidebar
 * Incluye animaciones, badges, tooltips y navegación
 */
function SidebarItem({ 
  icon, 
  label, 
  href, 
  onClick,
  isActive = false 
}: SidebarItemProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isCurrentActive = isActive || pathname === href;

  const handleClick = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    
    // Navegar primero
    router.push(href);
    
    // Luego ejecutar onClick si existe
    if (onClick) {
      setTimeout(() => {
        onClick();
      }, 50);
    }
  }, [href, router, onClick]);

  return (
    <ListItem disablePadding>
      <ListItemButton
        onClick={handleClick}
        sx={{
          borderRadius: 1,
          py: 1.5,
          px: 2,
          mb: 0.5,
          bgcolor: isCurrentActive ? 'primary.main' : 'transparent',
          color: isCurrentActive ? 'white' : 'text.primary',
          minHeight: 48,
          touchAction: 'manipulation',
          
          // Animaciones de hover
          '&:hover': {
            bgcolor: isCurrentActive ? 'primary.dark' : 'action.hover',
            transform: 'translateX(4px)',
            boxShadow: isCurrentActive ? 2 : 1,
          },
          
          // Transiciones suaves
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        <ListItemIcon 
          sx={{ 
            color: isCurrentActive ? 'white' : 'text.secondary',
            minWidth: 40,
            '& .MuiSvgIcon-root': {
              fontSize: '1.25rem',
            }
          }}
        >
          {icon}
        </ListItemIcon>
        
        <ListItemText 
          primary={label}
          primaryTypographyProps={{
            fontWeight: isCurrentActive ? 600 : 500,
            fontSize: '0.95rem',
          }}
        />
      </ListItemButton>
    </ListItem>
  );
}

export default memo(SidebarItem);
