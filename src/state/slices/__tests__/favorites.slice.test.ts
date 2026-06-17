import type { Instrument } from '@/models/domain/instrument';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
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

const instruments: Instrument[] = [
  makeInstrument({ id: 'btc', name: 'Bitcoin' }),
  makeInstrument({ id: 'eth', name: 'Ethereum' }),
  makeInstrument({ id: 'nvda', name: 'Nvidia' }),
  makeInstrument({ id: 'eurusd', name: 'EUR / USD' }),
];

// Fake timers: showToast schedules a setTimeout(2100) that would otherwise stay pending.
describe('favorites.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      ...favoritesInitialState,
      ...uiInitialState,
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {} },
    });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('starts with 3 default favorites', () => {
    expect(useStore.getState().favorites.ids).toEqual(['btc', 'nvda', 'eurusd']);
  });

  it('toggleFav removes an existing favorite and fires a localized toast', () => {
    useStore.getState().favoritesActions.toggleFav('btc');
    expect(useStore.getState().favorites.ids).not.toContain('btc');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'favoff', title: 'Removed from Favorites', sub: 'Bitcoin' });
  });

  it('toggleFav adds a new one at the top', () => {
    useStore.getState().favoritesActions.toggleFav('eth');
    expect(useStore.getState().favorites.ids[0]).toBe('eth');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'fav', title: 'Added to Favorites' });
  });

  it('reorder pins the manual order', () => {
    useStore.getState().favoritesActions.reorder(['nvda', 'btc']);
    expect(useStore.getState().favorites.ids).toEqual(['nvda', 'btc']);
  });
});
