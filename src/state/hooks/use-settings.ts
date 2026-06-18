import { useStore } from '../store';

// Atomic hooks for the `settings` slice: tiny selectors `(s) => s.something` so a component re-renders ONLY
// when the value it picks changes. One per data value + one for the actions object (stable). Components use
// these, never useStore directly (full explanation in use-watchlist.ts).
export const useTheme = () => useStore((s) => s.settings.theme);
export const useLang = () => useStore((s) => s.settings.lang);
export const useSettingsActions = () => useStore((s) => s.settingsActions);
