
# 🚀 Guía Rápida - Sistema Responsivo ControlAcceso V2

## Breakpoints
- mobile: 320px    (móvil estándar)
- tablet: 768px    (sm en Tailwind)
- desktop: 1024px  (md en Tailwind)
- widescreen: 1440px (lg en Tailwind)
- ultrawide: 1920px  (xl en Tailwind)

## Componentes Disponibles

### ResponsiveContainer
```tsx
<ResponsiveContainer maxWidth="xl" padding="lg" spacing="md">
  <Contenido />
</ResponsiveContainer>
```

### ResponsiveGrid
```tsx
<ResponsiveGrid cols={4} gap="md">
  {items.map(item => <Card key={item.id}>{item.content}</Card>)}
</ResponsiveGrid>
```

### OptimizedTable
```tsx
<OptimizedTable
  data={datos}
  columns={[
    { key: 'nombre', label: 'Nombre', priority: 'high' },
    { key: 'estado', label: 'Estado', priority: 'medium' }
  ]}
/>
```

## Mejores Prácticas
1. Usar componentes responsivos en lugar de estilos hardcodeados
2. Definir prioridades en columnas de tablas (high/medium/low)
3. Usar constantes RESPONSIVE_TEXT y RESPONSIVE_SPACING
4. Probar en diferentes dispositivos usando /responsive-test

## Comandos Útiles
- npm run dev     # Desarrollo
- npm run build   # Build de producción
- npm run lint    # Verificar errores de linting

---
¡Sistema responsivo listo para producción! 🚀
