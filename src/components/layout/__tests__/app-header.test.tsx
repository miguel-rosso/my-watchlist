import { fireEvent, render } from '@testing-library/react-native';

import { AppHeader } from '@/components/layout/app-header';
import { settingsInitialState } from '@/state/slices/settings.slice';
import { useStore } from '@/state/store';

// Layer: component. Query by testID; never assert on styles (Uniwind is a no-op under Jest).
// applyTheme delegates to Uniwind/Appearance (native); mock it so toggling only flips store state.
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));
jest.mock('@/theme/apply-theme', () => ({ applyTheme: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// Presentational deps stubbed to host components so the test stays deterministic (no native SVG/blur/gradient).
jest.mock('expo-blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('lucide-react-native', () => ({ Sun: 'Sun', Moon: 'Moon' }));

describe('AppHeader', () => {
  beforeEach(() => {
    // AppHeader only reads settings.theme, so resetting the settings slice is sufficient here.
    useStore.setState({ ...settingsInitialState });
    mockPush.mockClear();
  });

  it('toggles the theme when the theme button is pressed', () => {
    const { getByTestId } = render(<AppHeader />);
    expect(useStore.getState().settings.theme).toBe('dark');
    fireEvent.press(getByTestId('app-header-theme-toggle'));
    expect(useStore.getState().settings.theme).toBe('light');
  });

  it('navigates to the profile screen when the avatar is pressed', () => {
    const { getByTestId } = render(<AppHeader />);
    fireEvent.press(getByTestId('app-header-avatar'));
    expect(mockPush).toHaveBeenCalledWith('/profile');
  });
});
