import { Uniwind } from 'uniwind';

export type Theme = 'dark' | 'light';

/**
 * Single place that flips the app theme. Uniwind.setTheme() calls Appearance.setColorScheme(), so
 * ONE call drives all three consumers in sync: className colors, useThemeColors() (CSS vars), and
 * React Navigation's ThemeProvider (via useColorScheme()). Dark-first: we force the persisted/initial
 * theme explicitly rather than following the system, mirroring the prototype's applyTheme().
 */
export function applyTheme(theme: Theme) {
  Uniwind.setTheme(theme);
}
