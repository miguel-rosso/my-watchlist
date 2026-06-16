import { Uniwind } from 'uniwind';

export type Theme = 'dark' | 'light';

/**
 * Single place that flips the app theme. Uniwind.setTheme() calls
 * Appearance.setColorScheme() under the hood, so ONE call drives all three
 * consumers in sync: Uniwind className colors, useThemeColors() (CSS vars), and
 * React Navigation's ThemeProvider (which reads useColorScheme()).
 *
 * The app is dark-first: we force the persisted/initial theme explicitly instead
 * of following the system, mirroring the prototype's applyTheme().
 */
export function applyTheme(theme: Theme) {
  Uniwind.setTheme(theme);
}
