import { buildInstruments } from '@/services/market/instruments-seed';
import { alertsInitialState } from '@/state/slices/alerts.slice';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { watchlistInitialState } from '@/state/slices/watchlist.slice';
import { useStore } from '@/state/store';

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
      market: { instruments: buildInstruments(), status: 'ready', conn: 'live', refreshing: false, flash: {} },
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
