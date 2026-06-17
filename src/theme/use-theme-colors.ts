import { useMemo } from 'react';
import { Uniwind } from 'uniwind';

import { useTheme } from '@/state/hooks/use-settings';

/**
 * Reads global.css color tokens as runtime strings (reactive to the theme; MD3 naming). For colors
 * that can't go in className: navigation tints, SVG strokes, gradients, native-library color props.
 *
 * FREEZE-SAFE: this deliberately does NOT use Uniwind's `useCSSVariable`. That hook caches the value
 * in `useState` and only updates via a subscription effect — when a tab is frozen (`freezeOnBlur` +
 * `detachInactiveScreens`), its effect is torn down, it misses the theme-change notification, and on
 * resume it re-subscribes WITHOUT re-reading, so it stays stuck on the stale (e.g. dark) value. That
 * only bites in release builds, where blurred tabs actually freeze (Search/Favorites were dark in
 * light mode). Instead we drive re-renders off `useTheme()` (Zustand → `useSyncExternalStore`, which
 * re-syncs the snapshot it missed while frozen) and read the value FRESH each render via the public
 * `Uniwind.getCSSVariable` (always reflects the live runtime theme). `useMemo` keyed on `theme` keeps
 * the object identity stable between renders, and `NAMES` is a module constant — one subscription, no
 * per-render churn.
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
  // `theme` is only the re-render trigger (freeze-safe); the values are read live from the runtime.
  const theme = useTheme();
  return useMemo(() => {
    const v = Uniwind.getCSSVariable(NAMES as unknown as string[]) as string[];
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
  }, [theme]);
}
