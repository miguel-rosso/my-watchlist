import { act, renderHook } from '@testing-library/react-native';

import { useStore } from '@/state/store';
import { makeInstrument } from '@/test-utils/make-instrument';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

const instruments = [
  makeInstrument({ id: 'btc', name: 'Bitcoin', price: 67000, base: 66000 }),
  makeInstrument({ id: 'eth', name: 'Ethereum', price: 3500, base: 3520 }),
  makeInstrument({ id: 'sol', name: 'Solana', price: 150, base: 146 }),
];

// Layer: ViewModel. renderHook of the hook (logic without UI). No provider needed:
// the store is global and this VM doesn't use Uniwind.
describe('useWatchlistViewModel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      watchlist: { ids: ['btc', 'eth', 'sol'], sort: 'change', sortDir: 'desc', seeded: true },
      favorites: { ids: ['btc'] },
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {}, categoryIds: {}, searchResults: [], searching: false, browsing: false, searchError: false, browseError: false, detailError: {} },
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

  it('keeps the decorative ticker order STABLE across a re-sort (rows reorder, ticker does not)', () => {
    const { result } = renderHook(() => useWatchlistViewModel());

    // Both lists start in the canonical instruments order.
    expect(result.current.rows.map((r) => r.id)).toEqual(['btc', 'eth', 'sol']);
    expect(result.current.tickerItems.map((x) => x.id)).toEqual(['btc', 'eth', 'sol']);

    // Toggling the active sort reorders the visible rows...
    act(() => {
      result.current.setSort('change');
    });
    expect(result.current.rows.map((r) => r.id)).not.toEqual(['btc', 'eth', 'sol']);

    // ...but the marquee ticker must NOT reshuffle (it's decorative and would jump mid-scroll).
    expect(result.current.tickerItems.map((x) => x.id)).toEqual(['btc', 'eth', 'sol']);
  });

  it('summarizes the 24h over the visible rows', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.summary.n).toBe(3);
    expect(result.current.summary.gainers + result.current.summary.decliners).toBe(3);
    expect(typeof result.current.summary.avg).toBe('number');
  });
});
