import { renderHook } from '@testing-library/react-native';

import { buildInstruments } from '@/services/market/instruments-seed';
import { useStore } from '@/state/store';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

// Layer: ViewModel. renderHook of the hook (logic without UI). No provider needed:
// the store is global and this VM doesn't use Uniwind.
describe('useWatchlistViewModel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      watchlist: { ids: ['btc', 'eth', 'sol'], sort: 'change', sortDir: 'desc' },
      favorites: { ids: ['btc'] },
      market: { instruments: buildInstruments(), status: 'ready', conn: 'live', refreshing: false, flash: {} },
      settings: { theme: 'dark', lang: 'en' },
    });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('derives decorated rows in watchIds order, marking favorites', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.rows.map((r) => r.id)).toEqual(['btc', 'eth', 'sol']);
    expect(result.current.rows[0].isFav).toBe(true);
    expect(result.current.rows[1].isFav).toBe(false);
  });

  it('summarizes the 24h over the visible rows', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.summary.n).toBe(3);
    expect(result.current.summary.gainers + result.current.summary.decliners).toBe(3);
    expect(typeof result.current.summary.avg).toBe('number');
  });
});
