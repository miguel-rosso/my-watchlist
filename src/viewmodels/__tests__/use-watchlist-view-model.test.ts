import { renderHook } from '@testing-library/react-native';

import type { Instrument } from '@/models/domain/instrument';
import { useStore } from '@/state/store';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

// Minimal Instrument fixture matching the CoinGecko-shaped domain model.
function makeInstrument(partial: Partial<Instrument> & Pick<Instrument, 'id' | 'name'>): Instrument {
  return {
    symbol: `${partial.id.toUpperCase()}/USD`,
    category: 'layer1',
    price: 100,
    base: 99,
    dp: 2,
    spark: [1, 2, 3],
    marketCap: 1e9,
    marketCapRank: 1,
    volume24h: 1e8,
    high24h: 101,
    low24h: 98,
    ath: 200,
    athChangePct: -10,
    circulatingSupply: 1e7,
    logoUrl: 'https://x/logo.png',
    ...partial,
  };
}

const instruments: Instrument[] = [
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
      watchlist: { ids: ['btc', 'eth', 'sol'], sort: 'change', sortDir: 'desc' },
      favorites: { ids: ['btc'] },
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {} },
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
