import { applyTheme } from '@/theme/apply-theme';
import { settingsInitialState } from '@/state/slices/settings.slice';
import { useStore } from '@/state/store';

// applyTheme delegates to Uniwind/Appearance (native effect); we mock it to isolate
// the slice logic and verify it gets called. babel-jest hoists jest.mock to the top.
jest.mock('@/theme/apply-theme', () => ({ applyTheme: jest.fn() }));

describe('settings.slice', () => {
  beforeEach(() => {
    useStore.setState({ ...settingsInitialState });
    (applyTheme as jest.Mock).mockClear();
  });

  it('starts dark + en (dark-first)', () => {
    expect(useStore.getState().settings).toEqual({ theme: 'dark', lang: 'en' });
  });

  it('setTheme updates the state and applies the theme', () => {
    useStore.getState().settingsActions.setTheme('light');
    expect(useStore.getState().settings.theme).toBe('light');
    expect(applyTheme).toHaveBeenCalledWith('light');
  });

  it('toggleTheme toggles dark/light', () => {
    useStore.getState().settingsActions.toggleTheme();
    expect(useStore.getState().settings.theme).toBe('light');
    useStore.getState().settingsActions.toggleTheme();
    expect(useStore.getState().settings.theme).toBe('dark');
  });

  it('setLang changes the language', () => {
    useStore.getState().settingsActions.setLang('es');
    expect(useStore.getState().settings.lang).toBe('es');
  });
});
