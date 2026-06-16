import { useCSSVariable } from 'uniwind';

/**
 * Lee los tokens de color del global.css como strings en runtime (reactivo al tema).
 * Úsalo para colores que NO pueden ir en className: tints de navegación,
 * strokes de SVG, gradientes, props de color de librerías nativas.
 * Nomenclatura Material Design 3.
 *
 * PERF: una sola llamada `useCSSVariable(array)` = UNA suscripción al listener de
 * Uniwind (en vez de 28 — una por color). Esto es lo que el React Compiler NO puede
 * hacer por nosotros: no fusiona llamadas a hooks ni reduce suscripciones al store.
 * La identidad del objeto devuelto la estabiliza el compiler (memoiza el literal sobre
 * `v`, que solo cambia al togglear el tema), así que no hace falta `useMemo` aquí.
 *
 * `NAMES` es una constante de módulo (identidad estable) para que el guard `arrayEquals`
 * de Uniwind nunca re-dispare el effect de cambio de nombre.
 */
const NAMES = [
  '--color-background',
  '--color-surface',
  '--color-surface-container',
  '--color-surface-container-high',
  '--color-border',
  '--color-border-variant',
  '--color-divider',
  '--color-divider-variant',
  '--color-on-surface',
  '--color-on-surface-muted',
  '--color-on-surface-faint',
  '--color-on-surface-dim',
  '--color-primary',
  '--color-primary-strong',
  '--color-on-primary',
  '--color-primary-container',
  '--color-primary-glow',
  '--color-error',
  '--color-error-container',
  '--color-warning',
  '--color-warning-container',
  '--color-info',
  '--color-info-container',
  '--color-success',
  '--color-success-container',
  '--color-gold-light',
  '--color-gold-deep',
  '--color-bar',
] as const;

export function useThemeColors() {
  const v = useCSSVariable(NAMES as unknown as string[]) as string[];
  // El índice debe seguir EXACTAMENTE el orden de NAMES.
  return {
    // Superficies
    background: v[0],
    surface: v[1],
    surfaceContainer: v[2],
    surfaceContainerHigh: v[3],
    // Bordes y divisores
    border: v[4],
    borderVariant: v[5],
    divider: v[6],
    dividerVariant: v[7],
    // Texto
    onSurface: v[8],
    onSurfaceMuted: v[9],
    onSurfaceFaint: v[10],
    onSurfaceDim: v[11],
    // Marca
    primary: v[12],
    primaryStrong: v[13],
    onPrimary: v[14],
    primaryContainer: v[15],
    primaryGlow: v[16],
    // Estados
    error: v[17],
    errorContainer: v[18],
    warning: v[19],
    warningContainer: v[20],
    info: v[21],
    infoContainer: v[22],
    success: v[23],
    successContainer: v[24],
    // Prototype extras sin rol MD3: stops del gradiente dorado y relleno del cristal.
    goldLight: v[25],
    goldDeep: v[26],
    bar: v[27],
  };
}
