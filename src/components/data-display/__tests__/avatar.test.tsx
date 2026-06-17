import { render } from '@testing-library/react-native';

import { Avatar } from '@/components/data-display/avatar';
import { assetGradient } from '@/theme/tokens';

// Layer: component. Query by testID; never assert on styles (Uniwind is a no-op under Jest).
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));

describe('Avatar', () => {
  it('renders the monogram fallback when no logoUrl is given', () => {
    const { getByText, queryByTestId } = render(<Avatar id="bitcoin" mono="BT" />);
    expect(getByText('BT')).toBeTruthy();
    expect(queryByTestId('avatar-image')).toBeNull();
  });

  it('renders an Image when logoUrl is set', () => {
    const { getByTestId } = render(<Avatar id="bitcoin" mono="BT" logoUrl="https://x/btc.png" />);
    expect(getByTestId('avatar-image')).toBeTruthy();
  });
});

describe('assetGradient', () => {
  it('returns the seeded gradient for a known key', () => {
    expect(assetGradient('btc')).toEqual(['#f7931a', '#ffb347']);
  });

  it('returns a stable, deterministic gradient for any unknown id', () => {
    const a = assetGradient('some-random-coin');
    const b = assetGradient('some-random-coin');
    expect(a).toEqual(b);
    expect(a[0]).not.toBe(a[1]);
    // Different ids should generally differ.
    expect(assetGradient('another-coin')).not.toEqual(a);
  });
});
