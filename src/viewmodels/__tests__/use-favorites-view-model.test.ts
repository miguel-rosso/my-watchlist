import { renderHook } from '@testing-library/react-native';
import { useStore } from '@/state/store';
import { marketInitialState } from '@/state/slices/market.slice';
import { makeInstrument } from '@/test-utils/make-instrument';
import { useFavoritesViewModel } from '@/viewmodels/use-favorites-view-model';

const instruments = [makeInstrument({ id: 'btc', name: 'Bitcoin', price: 67000, base: 66000 })];

describe('useFavoritesViewModel', () => {
  beforeEach(() => {
    useStore.setState({
      market: { ...marketInitialState.market, status: 'loading', instruments: [] },
      favorites: { ids: ['btc'] },
      settings: { theme: 'dark', lang: 'en' },
    });
  });

  it('surfaces status=loading when market is still loading (even with fav ids)', () => {
    const { result } = renderHook(() => useFavoritesViewModel());
    expect(result.current.status).toBe('loading');
    expect(result.current.rows).toHaveLength(0); // instruments not loaded yet
  });

  it('surfaces rows when status=ready and instruments are present', () => {
    useStore.setState({
      market: { ...marketInitialState.market, status: 'ready', instruments },
      favorites: { ids: ['btc'] },
    });
    const { result } = renderHook(() => useFavoritesViewModel());
    expect(result.current.status).toBe('ready');
    expect(result.current.rows.map((r) => r.id)).toEqual(['btc']);
  });

  it('exposes retry as a function', () => {
    const { result } = renderHook(() => useFavoritesViewModel());
    expect(typeof result.current.retry).toBe('function');
  });
});
