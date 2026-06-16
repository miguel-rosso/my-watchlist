import { useCSSVariable } from 'uniwind';

/**
 * Lee los tokens de color del global.css como strings en runtime (reactivo al tema).
 * Úsalo para colores que NO pueden ir en className: tints de navegación,
 * strokes de SVG, gradientes, props de color de librerías nativas.
 * Nomenclatura Material Design 3.
 */
export function useThemeColors() {
  return {
    // Superficies
    background: useCSSVariable('--color-background'),
    surface: useCSSVariable('--color-surface'),
    surfaceContainer: useCSSVariable('--color-surface-container'),
    surfaceContainerHigh: useCSSVariable('--color-surface-container-high'),
    // Bordes y divisores
    border: useCSSVariable('--color-border'),
    borderVariant: useCSSVariable('--color-border-variant'),
    divider: useCSSVariable('--color-divider'),
    dividerVariant: useCSSVariable('--color-divider-variant'),
    // Texto
    onSurface: useCSSVariable('--color-on-surface'),
    onSurfaceMuted: useCSSVariable('--color-on-surface-muted'),
    onSurfaceFaint: useCSSVariable('--color-on-surface-faint'),
    onSurfaceDim: useCSSVariable('--color-on-surface-dim'),
    // Marca
    primary: useCSSVariable('--color-primary'),
    primaryStrong: useCSSVariable('--color-primary-strong'),
    onPrimary: useCSSVariable('--color-on-primary'),
    primaryContainer: useCSSVariable('--color-primary-container'),
    primaryGlow: useCSSVariable('--color-primary-glow'),
    // Estados
    error: useCSSVariable('--color-error'),
    errorContainer: useCSSVariable('--color-error-container'),
    warning: useCSSVariable('--color-warning'),
    warningContainer: useCSSVariable('--color-warning-container'),
    info: useCSSVariable('--color-info'),
    infoContainer: useCSSVariable('--color-info-container'),
    success: useCSSVariable('--color-success'),
    successContainer: useCSSVariable('--color-success-container'),
    // Prototype extras sin rol MD3: stops del gradiente dorado y relleno del cristal.
    goldLight: useCSSVariable('--color-gold-light'),
    goldDeep: useCSSVariable('--color-gold-deep'),
    bar: useCSSVariable('--color-bar'),
  };
}
