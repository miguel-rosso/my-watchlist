import { useStore } from '../store';

// Atomic hooks for the `settings` slice.
export const useTheme = () => useStore((s) => s.settings.theme);
export const useLang = () => useStore((s) => s.settings.lang);
export const useSettingsActions = () => useStore((s) => s.settingsActions);
