import type { Instrument } from '@/models/domain/instrument';
import { DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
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

// Covers all 12 ids in DEFAULT_WATCHLIST_IDS plus 'uniswap' for the addWatch test.
// All ids must have matching entries so setSort name lookup doesn't hit undefined.
const instruments: Instrument[] = [
  makeInstrument({ id: 'bitcoin', name: 'Bitcoin', price: 67000, base: 65800 }),
  makeInstrument({ id: 'ethereum', name: 'Ethereum', price: 3500, base: 3530 }),
  makeInstrument({ id: 'solana', name: 'Solana', price: 150, base: 145 }),
  makeInstrument({ id: 'ripple', name: 'XRP', price: 0.52, base: 0.5 }),
  makeInstrument({ id: 'cardano', name: 'Cardano', price: 0.45, base: 0.44 }),
  makeInstrument({ id: 'dogecoin', name: 'Dogecoin', price: 0.12, base: 0.11 }),
  makeInstrument({ id: 'binancecoin', name: 'BNB', price: 580, base: 575 }),
  makeInstrument({ id: 'avalanche-2', name: 'Avalanche', price: 35, base: 34 }),
  makeInstrument({ id: 'chainlink', name: 'Chainlink', price: 14, base: 13.5 }),
  makeInstrument({ id: 'polkadot', name: 'Polkadot', price: 7, base: 6.8 }),
  makeInstrument({ id: 'tron', name: 'TRON', price: 0.11, base: 0.108 }),
  makeInstrument({ id: 'litecoin', name: 'Litecoin', price: 82, base: 80 }),
  makeInstrument({ id: 'uniswap', name: 'Uniswap', price: 8, base: 7.8 }),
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

  it('starts with the 12 default ids, sorted by % desc', () => {
    const { watchlist } = useStore.getState();
    expect(watchlist.ids).toHaveLength(12);
    expect(watchlist.ids).toEqual(DEFAULT_WATCHLIST_IDS);
    expect(watchlist.sort).toBe('change');
    expect(watchlist.sortDir).toBe('desc');
  });

  it('addWatch prepends the id and fires a localized toast', () => {
    useStore.getState().watchlistActions.addWatch('uniswap');
    expect(useStore.getState().watchlist.ids[0]).toBe('uniswap');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'add', title: 'Added to Watchlist', sub: 'Uniswap' });
  });

  it('addWatch ignores duplicates', () => {
    const before = useStore.getState().watchlist.ids.length;
    useStore.getState().watchlistActions.addWatch('bitcoin'); // already present
    expect(useStore.getState().watchlist.ids).toHaveLength(before);
  });

  it('removeWatch removes the id and fires a toast', () => {
    useStore.getState().watchlistActions.removeWatch('bitcoin');
    expect(useStore.getState().watchlist.ids).not.toContain('bitcoin');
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
    useStore.getState().watchlistActions.reorder(['ethereum', 'bitcoin']);
    expect(useStore.getState().watchlist.ids).toEqual(['ethereum', 'bitcoin']);
    expect(useStore.getState().watchlist.sort).toBeNull();
  });
});
