import { useStore } from '../store';

// Hooks atómicos del slice `settings`.
export const useTheme = () => useStore((s) => s.settings.theme);
export const useLang = () => useStore((s) => s.settings.lang);
export const useSettingsActions = () => useStore((s) => s.settingsActions);
