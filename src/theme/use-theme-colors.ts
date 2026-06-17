import { useCSSVariable } from 'uniwind';

/**
 * Reads global.css color tokens as runtime strings (reactive to the theme; MD3 naming). For colors
 * that can't go in className: navigation tints, SVG strokes, gradients, native-library color props.
 *
 * PERF: one `useCSSVariable(array)` call = ONE Uniwind subscription (not 28). The React Compiler
 * can't do this — it neither merges hooks nor reduces subscriptions; it does stabilize the returned
 * object's identity (memoized on `v`, which only changes on theme toggle), so no `useMemo` needed.
 * `NAMES` is a module constant so Uniwind's `arrayEquals` guard never re-fires the name-change effect.
 *
 * NOTE: this stays reactive only while the consuming screen keeps rendering. `useCSSVariable` caches
 * the value in `useState` and updates via a subscription effect, so a screen FROZEN by `freezeOnBlur`
 * tears that effect down, misses the theme change, and re-subscribes without re-reading on resume —
 * leaving it stuck on stale colors. That's why the tab navigator does NOT use `freezeOnBlur` (see
 * `app/(tabs)/_layout.tsx`). Do not read these values via `Uniwind.getCSSVariable` directly to dodge
 * the freeze: that read has no reactive input, so the React Compiler memoizes it once and the colors
 * never update at all.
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
  // Indices must follow the order of NAMES exactly.
  return {
    background: v[0],
    surface: v[1],
    surfaceContainer: v[2],
    surfaceContainerHigh: v[3],
    border: v[4],
    borderVariant: v[5],
    divider: v[6],
    dividerVariant: v[7],
    onSurface: v[8],
    onSurfaceMuted: v[9],
    onSurfaceFaint: v[10],
    onSurfaceDim: v[11],
    primary: v[12],
    primaryStrong: v[13],
    onPrimary: v[14],
    primaryContainer: v[15],
    primaryGlow: v[16],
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
