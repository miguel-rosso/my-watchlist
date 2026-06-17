import type { Instrument } from '@/models/domain/instrument';
import { alertsInitialState } from '@/state/slices/alerts.slice';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { watchlistInitialState } from '@/state/slices/watchlist.slice';
import { useStore } from '@/state/store';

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

// Covers all 10 ids in watchlistInitialState (nvda/btc/eth/aapl/xau/msft/eurusd/googl/tsla/sol) plus xrp for
// the addWatch test. All ids must have matching entries so setSort name lookup doesn't hit undefined.
const instruments: Instrument[] = [
  makeInstrument({ id: 'nvda', name: 'Nvidia', price: 126, base: 121 }),
  makeInstrument({ id: 'btc', name: 'Bitcoin', price: 67000, base: 65800 }),
  makeInstrument({ id: 'eth', name: 'Ethereum', price: 3500, base: 3530 }),
  makeInstrument({ id: 'aapl', name: 'Apple', price: 212, base: 210 }),
  makeInstrument({ id: 'xau', name: 'Gold', price: 2331, base: 2316 }),
  makeInstrument({ id: 'msft', name: 'Microsoft', price: 445, base: 443 }),
  makeInstrument({ id: 'eurusd', name: 'EUR / USD', price: 1.085, base: 1.084 }),
  makeInstrument({ id: 'googl', name: 'Alphabet', price: 178, base: 179 }),
  makeInstrument({ id: 'tsla', name: 'Tesla', price: 245, base: 250 }),
  makeInstrument({ id: 'sol', name: 'Solana', price: 150, base: 145 }),
  makeInstrument({ id: 'xrp', name: 'Ripple', price: 0.52, base: 0.5 }),
];

// Layer: Zustand slice. Tested through the real store via getState(). The store is
// a module singleton, so we reset the involved slices between tests and seed
// instruments (needed for sorting and for the toast name).
describe('watchlist.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      ...watchlistInitialState,
      ...favoritesInitialState,
      ...alertsInitialState,
      ...uiInitialState,
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {} },
    });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('starts with the 10 default ids, sorted by % desc', () => {
    const { watchlist } = useStore.getState();
    expect(watchlist.ids).toHaveLength(10);
    expect(watchlist.sort).toBe('change');
    expect(watchlist.sortDir).toBe('desc');
  });

  it('addWatch prepends the id and fires a localized toast', () => {
    useStore.getState().watchlistActions.addWatch('xrp');
    expect(useStore.getState().watchlist.ids[0]).toBe('xrp');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'add', title: 'Added to Watchlist', sub: 'Ripple' });
  });

  it('addWatch ignores duplicates', () => {
    const before = useStore.getState().watchlist.ids.length;
    useStore.getState().watchlistActions.addWatch('btc'); // already present
    expect(useStore.getState().watchlist.ids).toHaveLength(before);
  });

  it('removeWatch removes the id and fires a toast', () => {
    useStore.getState().watchlistActions.removeWatch('btc');
    expect(useStore.getState().watchlist.ids).not.toContain('btc');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'remove', title: 'Removed from Watchlist' });
  });

  it('setSort by name sorts alphabetically and toggles asc/desc on repeat', () => {
    useStore.getState().watchlistActions.setSort('name');
    const names = useStore
      .getState()
      .watchlist.ids.map((id) => useStore.getState().market.instruments.find((x) => x.id === id)!.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sorted);
    expect(useStore.getState().watchlist.sortDir).toBe('desc');

    useStore.getState().watchlistActions.setSort('name'); // same field → inverts
    expect(useStore.getState().watchlist.sortDir).toBe('asc');
  });

  it('reorder pins the manual order and clears the sort', () => {
    useStore.getState().watchlistActions.reorder(['eth', 'btc']);
    expect(useStore.getState().watchlist.ids).toEqual(['eth', 'btc']);
    expect(useStore.getState().watchlist.sort).toBeNull();
  });
});
