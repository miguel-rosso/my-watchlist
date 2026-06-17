import { act, renderHook } from '@testing-library/react-native';

import { useProfileViewModel } from '@/viewmodels/use-profile-view-model';

// Layer: ViewModel. We test the logout confirmation flow (open / cancel / delegate).
// The store actions and strings are mocked to isolate the logic.
const mockSignOut = jest.fn();

jest.mock('@/state/hooks/use-session', () => ({ useSessionActions: () => ({ signOut: mockSignOut }) }));
jest.mock('@/state/hooks/use-settings', () => ({
  useSettingsActions: () => ({ setLang: jest.fn(), toggleTheme: jest.fn() }),
  useTheme: () => 'dark',
}));
jest.mock('@/i18n/use-strings', () => ({
  useStrings: () => ({ t: { signOut: 'Sign out' }, lang: 'en', locale: 'en-US' }),
}));

describe('useProfileViewModel — logout confirmation', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is not confirming by default', () => {
    const { result } = renderHook(() => useProfileViewModel());
    expect(result.current.confirmingSignOut).toBe(false);
  });

  it('askSignOut opens the confirmation WITHOUT signing out yet', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.askSignOut();
    });
    expect(result.current.confirmingSignOut).toBe(true);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('dismissSignOut closes the confirmation', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.askSignOut();
    });
    act(() => {
      result.current.dismissSignOut();
    });
    expect(result.current.confirmingSignOut).toBe(false);
  });

  it('signOut delegates to the store action', () => {
    const { result } = renderHook(() => useProfileViewModel());
    act(() => {
      result.current.signOut();
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
