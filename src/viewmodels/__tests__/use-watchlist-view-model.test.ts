import { renderHook } from '@testing-library/react-native';

import { buildInstruments } from '@/services/market/instruments-seed';
import { useStore } from '@/state/store';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

// Capa: ViewModel. renderHook del hook (lógica sin UI). No necesita provider: el
// store es global y este VM no usa Uniwind.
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

  it('deriva filas decoradas en el orden de watchIds, marcando favoritos', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.rows.map((r) => r.id)).toEqual(['btc', 'eth', 'sol']);
    expect(result.current.rows[0].isFav).toBe(true);
    expect(result.current.rows[1].isFav).toBe(false);
  });

  it('resume el 24h sobre las filas visibles', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.summary.n).toBe(3);
    expect(result.current.summary.gainers + result.current.summary.decliners).toBe(3);
    expect(typeof result.current.summary.avg).toBe('number');
  });
});
