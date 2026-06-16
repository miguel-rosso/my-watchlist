import { act, renderHook } from '@testing-library/react-native';

import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';

// Capa: ViewModel. Probamos el flujo de confirmación de logout (abrir / cancelar /
// delegar). Las acciones del store y los strings se mockean para aislar la lógica.
const mockSignOut = jest.fn();

jest.mock('@/state/hooks/use-session', () => ({ useSessionActions: () => ({ signOut: mockSignOut }) }));
jest.mock('@/state/hooks/use-settings', () => ({
  useSettingsActions: () => ({ setLang: jest.fn(), toggleTheme: jest.fn() }),
  useTheme: () => 'dark',
}));
jest.mock('@/i18n/use-strings', () => ({
  useStrings: () => ({ t: { signOut: 'Sign out' }, lang: 'en', locale: 'en-US' }),
}));

describe('useProfileViewModel — confirmación de logout', () => {
  beforeEach(() => jest.clearAllMocks());

  it('no está confirmando por defecto', () => {
    const { result } = renderHook(() => useProfileViewModel());
    expect(result.current.confirmingSignOut).toBe(false);
  });

  it('askSignOut abre la confirmación SIN cerrar sesión todavía', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.askSignOut();
    });
    expect(result.current.confirmingSignOut).toBe(true);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('dismissSignOut cierra la confirmación', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.askSignOut();
    });
    act(() => {
      result.current.dismissSignOut();
    });
    expect(result.current.confirmingSignOut).toBe(false);
  });

  it('signOut delega en la acción del store', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.signOut();
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
