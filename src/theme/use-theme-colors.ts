import { useCSSVariable } from 'uniwind';

/**
 * Lee los tokens de color del global.css como strings en runtime (reactivo al tema).
 * Úsalo para colores que NO pueden ir en className: tints de navegación,
 * strokes de SVG, gradientes, props de color de librerías nativas.
 * Nomenclatura Material Design 3.
 *
 * `useCSSVariable` está tipado como `string | number | undefined`; nuestros tokens de
 * color son siempre strings en runtime, así que casteamos aquí (un solo sitio) para
 * que los consumidores reciban `ColorValue` válido sin castear en cada call site.
 */
export function useThemeColors() {
  return {
    // Superficies
    background: useCSSVariable('--color-background') as string,
    surface: useCSSVariable('--color-surface') as string,
    surfaceContainer: useCSSVariable('--color-surface-container') as string,
    surfaceContainerHigh: useCSSVariable('--color-surface-container-high') as string,
    // Bordes y divisores
    border: useCSSVariable('--color-border') as string,
    borderVariant: useCSSVariable('--color-border-variant') as string,
    divider: useCSSVariable('--color-divider') as string,
    dividerVariant: useCSSVariable('--color-divider-variant') as string,
    // Texto
    onSurface: useCSSVariable('--color-on-surface') as string,
    onSurfaceMuted: useCSSVariable('--color-on-surface-muted') as string,
    onSurfaceFaint: useCSSVariable('--color-on-surface-faint') as string,
    onSurfaceDim: useCSSVariable('--color-on-surface-dim') as string,
    // Marca
    primary: useCSSVariable('--color-primary') as string,
    primaryStrong: useCSSVariable('--color-primary-strong') as string,
    onPrimary: useCSSVariable('--color-on-primary') as string,
    primaryContainer: useCSSVariable('--color-primary-container') as string,
    primaryGlow: useCSSVariable('--color-primary-glow') as string,
    // Estados
    error: useCSSVariable('--color-error') as string,
    errorContainer: useCSSVariable('--color-error-container') as string,
    warning: useCSSVariable('--color-warning') as string,
    warningContainer: useCSSVariable('--color-warning-container') as string,
    info: useCSSVariable('--color-info') as string,
    infoContainer: useCSSVariable('--color-info-container') as string,
    success: useCSSVariable('--color-success') as string,
    successContainer: useCSSVariable('--color-success-container') as string,
    // Prototype extras sin rol MD3: stops del gradiente dorado y relleno del cristal.
    goldLight: useCSSVariable('--color-gold-light') as string,
    goldDeep: useCSSVariable('--color-gold-deep') as string,
    bar: useCSSVariable('--color-bar') as string,
  };
}
