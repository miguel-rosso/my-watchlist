import { useCSSVariable } from 'uniwind';

/**
 * Reads the global.css color tokens as runtime strings (reactive to the theme).
 * Use it for colors that CANNOT go in className: navigation tints, SVG strokes,
 * gradients, color props of native libraries.
 * Material Design 3 naming.
 *
 * PERF: a single `useCSSVariable(array)` call = ONE subscription to Uniwind's
 * listener (instead of 28 — one per color). This is what the React Compiler CANNOT
 * do for us: it neither merges hook calls nor reduces store subscriptions.
 * The compiler stabilizes the returned object's identity (it memoizes the literal on
 * `v`, which only changes when the theme is toggled), so no `useMemo` is needed here.
 *
 * `NAMES` is a module constant (stable identity) so Uniwind's `arrayEquals` guard
 * never re-fires the name-change effect.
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
  // The index must follow EXACTLY the order of NAMES.
  return {
    // Surfaces
    background: v[0],
    surface: v[1],
    surfaceContainer: v[2],
    surfaceContainerHigh: v[3],
    // Borders & dividers
    border: v[4],
    borderVariant: v[5],
    divider: v[6],
    dividerVariant: v[7],
    // Text
    onSurface: v[8],
    onSurfaceMuted: v[9],
    onSurfaceFaint: v[10],
    onSurfaceDim: v[11],
    // Brand
    primary: v[12],
    primaryStrong: v[13],
    onPrimary: v[14],
    primaryContainer: v[15],
    primaryGlow: v[16],
    // States
    error: v[17],
    errorContainer: v[18],
    warning: v[19],
    warningContainer: v[20],
    info: v[21],
    infoContainer: v[22],
    success: v[23],
    successContainer: v[24],
    // Prototype extras with no MD3 role: gold gradient stops + glass fill.
    goldLight: v[25],
    goldDeep: v[26],
    bar: v[27],
  };
}
