# 📱 Sidebar Completamente Responsivo - ControlAcceso V2

## 🎯 Características Implementadas

### ✅ DESKTOP (≥1024px)
- **Sidebar siempre visible** en el lateral izquierdo
- **Ancho fijo** de 280px
- **Sin overlay** - permanece abierto por defecto
- **Animaciones suaves** al interactuar con elementos

### ✅ MOBILE (<1024px)
- **Sidebar oculto por defecto**
- **Botón hamburguesa** flotante para abrir
- **Drawer/overlay** que se desliza desde la izquierda
- **Backdrop oscuro** clickeable para cerrar
- **Cierra automáticamente** al seleccionar un ítem
- **Bloquea scroll del body** cuando está abierto
- **Animaciones slide-in/slide-out** suaves

## 🏗️ Arquitectura de Componentes

### 📁 Estructura de Archivos
```
app/
├── lib/hooks/
│   ├── useMediaQuery.ts          # Detección de breakpoints
│   ├── useSidebar.ts             # Estado global del sidebar
│   ├── useLockBodyScroll.ts      # Bloqueo de scroll
│   ├── useOnClickOutside.ts      # Click fuera del elemento
│   └── useKeyPress.ts            # Detección de teclas
├── components/layout/
│   ├── Sidebar.tsx               # Componente principal
│   ├── SidebarItem.tsx           # Ítem del menú optimizado
│   ├── HamburgerButton.tsx      # Botón hamburguesa animado
│   └── SidebarBackdrop.tsx       # Overlay/backdrop
└── (auth)/layout.tsx             # Layout principal integrado
```

## 🎨 Componentes Principales

### 1. **Sidebar.tsx** - Componente Principal
```typescript
interface SidebarProps {
  mobileOpen?: boolean;
  onMobileToggle?: () => void;
  user?: {
    nombre?: string;
    perfil?: { nombre?: string };
  };
}
```

**Características:**
- ✅ Estado persistente en localStorage
- ✅ Cierre automático en mobile al cambiar de pantalla
- ✅ Bloqueo de scroll del body
- ✅ Cierre con tecla Escape
- ✅ Cierre al hacer click fuera
- ✅ Footer con información del usuario
- ✅ Animaciones suaves

### 2. **SidebarItem.tsx** - Ítems del Menú
```typescript
interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  href: string;
  badge?: number;
  tooltip?: string;
  onClick?: () => void;
  isActive?: boolean;
}
```

**Características:**
- ✅ Indicador visual de ítem activo
- ✅ Badges de notificaciones
- ✅ Tooltips opcionales
- ✅ Animaciones de hover
- ✅ Transiciones suaves
- ✅ Navegación optimizada

### 3. **HamburgerButton.tsx** - Botón Toggle
```typescript
interface HamburgerButtonProps {
  isOpen: boolean;
  onToggle: () => void;
  position?: 'fixed' | 'absolute' | 'relative';
  size?: 'small' | 'medium' | 'large';
  showTooltip?: boolean;
  className?: string;
}
```

**Características:**
- ✅ Animación hamburguesa → X
- ✅ Posicionamiento flexible
- ✅ Tamaños configurables
- ✅ Tooltips opcionales
- ✅ Efectos hover/active

### 4. **SidebarBackdrop.tsx** - Overlay
```typescript
interface SidebarBackdropProps {
  open: boolean;
  onClose: () => void;
  zIndex?: number;
  blur?: boolean;
  opacity?: number;
}
```

**Características:**
- ✅ Fade in/out suave
- ✅ Blur opcional
- ✅ Click para cerrar
- ✅ Z-index configurable
- ✅ Transiciones CSS

## 🎛️ Hooks Personalizados

### **useSidebar()** - Estado Global
```typescript
const { isOpen, isMobile, toggle, open, close } = useSidebar();
```
- ✅ Persistencia en localStorage
- ✅ Lógica responsiva automática
- ✅ Estado sincronizado

### **useMediaQuery()** - Detección de Breakpoints
```typescript
const isMobile = useMediaQuery('(max-width: 767px)');
const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)');
const isDesktop = useMediaQuery('(min-width: 1024px)');
```

### **useLockBodyScroll()** - Bloqueo de Scroll
```typescript
useLockBodyScroll(isMobile && isOpen);
```

### **useOnClickOutside()** - Click Fuera
```typescript
useOnClickOutside(sidebarRef, () => {
  if (isMobile && isOpen) {
    close();
  }
});
```

### **useKeyPress()** - Detección de Teclas
```typescript
useKeyPress('Escape', () => {
  if (isMobile && isOpen) {
    close();
  }
});
```

## 🎨 Estilos y Animaciones

### **CSS Classes Disponibles**
```css
.sidebar-slide-in          /* Entrada desde izquierda */
.sidebar-slide-out         /* Salida hacia izquierda */
.sidebar-fade-in           /* Fade con escala */
.sidebar-pulse             /* Pulso continuo */
.sidebar-bounce            /* Rebote */
.sidebar-item              /* Transiciones suaves */
.hamburger-button          /* Animaciones del botón */
.backdrop-fade-in          /* Fade del backdrop */
.sidebar-glass             /* Efecto glassmorphism */
.sidebar-menu-item         /* Animaciones escalonadas */
```

### **Keyframes Disponibles**
- `slideInLeft` - Deslizar desde izquierda
- `slideOutLeft` - Deslizar hacia izquierda
- `fadeInScale` - Fade con escala
- `fadeIn` - Fade simple
- `pulse` - Pulso
- `bounce` - Rebote
- `shimmer` - Efecto brillo

## 📱 Breakpoints y Responsive

### **Mobile First Approach**
```css
/* Mobile: < 768px */
@media (max-width: 767px) {
  .sidebar-item:hover {
    transform: none; /* Sin transform en mobile */
  }
}

/* Desktop: ≥ 1024px */
@media (min-width: 1024px) {
  .sidebar {
    position: fixed;
    width: 280px;
  }
}
```

### **Accesibilidad**
```css
/* Reducir animaciones para usuarios sensibles */
@media (prefers-reduced-motion: reduce) {
  .sidebar-slide-in,
  .sidebar-fade-in {
    animation: none !important;
  }
}
```

## 🚀 Uso e Integración

### **Layout Principal**
```tsx
export default function AuthLayout({ children }) {
  const { user } = useAuth();
  const { isOpen, toggle, close } = useSidebar();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {/* Desktop Sidebar */}
      <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
        <Sidebar user={user} />
      </Box>
      
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={isMobile && isOpen}
        onClose={toggle}
      >
        <Sidebar user={user} />
      </Drawer>

      {/* Backdrop */}
      <SidebarBackdrop
        open={isMobile && isOpen}
        onClose={toggle}
      />

      {/* Hamburger Button */}
      {isMobile && !isOpen && (
        <HamburgerButton
          isOpen={isOpen}
          onToggle={toggle}
        />
      )}

      {/* Main Content */}
      <Box component="main">
        <Navbar />
        {children}
      </Box>
    </Box>
  );
}
```

## 🎯 Características Avanzadas

### **1. Persistencia de Estado**
- El estado del sidebar se guarda en localStorage
- Se restaura automáticamente al recargar la página
- Lógica inteligente: abierto en desktop, cerrado en mobile

### **2. Gestión de Scroll**
- Bloquea el scroll del body en mobile cuando está abierto
- Restaura la posición de scroll al cerrar
- Scroll suave dentro del sidebar

### **3. Accesibilidad Completa**
- Navegación por teclado (Tab, Enter, Escape)
- ARIA labels apropiados
- Focus trap cuando está abierto
- Soporte para lectores de pantalla

### **4. Performance Optimizada**
- Memoización de componentes
- Lazy loading de animaciones
- Cleanup automático de event listeners
- Transiciones CSS optimizadas

### **5. Touch Gestures (Opcional)**
- Swipe para abrir/cerrar (futuro)
- Touch-friendly button sizes
- Optimizaciones para iOS/Android

## 🔧 Configuración y Personalización

### **Tamaños del Sidebar**
```typescript
const drawerWidth = 280; // Ancho fijo en desktop
```

### **Breakpoints**
```typescript
const isMobile = useMediaQuery('(max-width: 1023px)');
const isDesktop = useMediaQuery('(min-width: 1024px)');
```

### **Animaciones**
```typescript
const transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
```

### **Z-Index Hierarchy**
```typescript
const zIndex = {
  sidebar: 1300,
  backdrop: 1200,
  hamburger: 1300,
};
```

## 🐛 Troubleshooting

### **Problemas Comunes**

1. **Sidebar no se cierra en mobile**
   - Verificar que `useOnClickOutside` esté configurado
   - Comprobar que `useKeyPress` esté funcionando

2. **Animaciones no funcionan**
   - Verificar que no haya `prefers-reduced-motion: reduce`
   - Comprobar que las clases CSS estén aplicadas

3. **Scroll del body no se bloquea**
   - Verificar que `useLockBodyScroll` esté activo
   - Comprobar que el hook se ejecute en mobile

4. **Estado no persiste**
   - Verificar que localStorage esté disponible
   - Comprobar que `useSidebar` esté funcionando

### **Debug Tips**
```typescript
// Verificar estado del sidebar
console.log('Sidebar state:', { isOpen, isMobile });

// Verificar breakpoints
console.log('Breakpoints:', { 
  mobile: useMediaQuery('(max-width: 767px)'),
  tablet: useMediaQuery('(min-width: 768px) and (max-width: 1023px)'),
  desktop: useMediaQuery('(min-width: 1024px)')
});
```

## 🎉 Resultado Final

✅ **Sidebar completamente responsivo**
✅ **Funcionalidad mobile perfecta**
✅ **Animaciones suaves y profesionales**
✅ **Accesibilidad completa**
✅ **Performance optimizada**
✅ **Código limpio y mantenible**
✅ **TypeScript con tipos completos**
✅ **CSS modular y escalable**

El sidebar ahora funciona perfectamente en todos los dispositivos con una experiencia de usuario excepcional! 🚀
