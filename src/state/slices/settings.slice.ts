import type { StateCreator } from 'zustand';

import type { Lang } from '@/i18n/strings';
import { applyTheme, type Theme } from '@/theme/apply-theme';
import type { RootState } from '../types';

// Persisted preferences: theme (dark-first) and language. setTheme delegates to applyTheme → Uniwind.setTheme,
// which syncs className + useThemeColors + nav.
// This slice = DATA (`settings`) + ACTIONS (`settingsActions`). Inside an action, set() writes, get() reads.
// Same shape as every slice (full walkthrough in session.slice.ts).
export interface SettingsSlice {
  settings: {
    theme: Theme;
    lang: Lang;
  };
  settingsActions: {
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    setLang: (lang: Lang) => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  SettingsSlice
>;

export const settingsInitialState: Pick<SettingsSlice, 'settings'> = {
  settings: { theme: 'dark', lang: 'en' },
};

export const createSettingsSlice: SliceCreator = (set, get) => ({
  ...settingsInitialState,
  settingsActions: {
    setTheme(theme) {
      applyTheme(theme);
      set((s) => ({ settings: { ...s.settings, theme } }), false, 'settings/setTheme');
    },
    toggleTheme() {
      get().settingsActions.setTheme(get().settings.theme === 'dark' ? 'light' : 'dark');
    },
    setLang(lang) {
      set((s) => ({ settings: { ...s.settings, lang } }), false, 'settings/setLang');
    },
  },
});
