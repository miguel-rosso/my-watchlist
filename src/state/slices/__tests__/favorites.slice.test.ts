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

// Covers DEFAULT_FAVORITE_IDS (bitcoin/ethereum) plus extras for toggleFav/reorder tests.
const instruments: Instrument[] = [
  makeInstrument({ id: 'bitcoin', name: 'Bitcoin' }),
  makeInstrument({ id: 'ethereum', name: 'Ethereum' }),
  makeInstrument({ id: 'solana', name: 'Solana' }),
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

  it('starts with 2 default favorites (bitcoin + ethereum)', () => {
    expect(useStore.getState().favorites.ids).toEqual(['bitcoin', 'ethereum']);
  });

  it('toggleFav removes an existing favorite and fires a localized toast', () => {
    useStore.getState().favoritesActions.toggleFav('bitcoin');
    expect(useStore.getState().favorites.ids).not.toContain('bitcoin');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'favoff', title: 'Removed from Favorites', sub: 'Bitcoin' });
  });

  it('toggleFav adds a new one at the top', () => {
    useStore.getState().favoritesActions.toggleFav('solana');
    expect(useStore.getState().favorites.ids[0]).toBe('solana');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'fav', title: 'Added to Favorites' });
  });

  it('reorder pins the manual order', () => {
    useStore.getState().favoritesActions.reorder(['ethereum', 'bitcoin']);
    expect(useStore.getState().favorites.ids).toEqual(['ethereum', 'bitcoin']);
  });
});
