import { buildInstruments } from '@/services/market/instruments-seed';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useStore } from '@/state/store';

// Fake timers: showToast schedules a setTimeout(2100) that would otherwise stay pending.
describe('favorites.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      ...favoritesInitialState,
      ...uiInitialState,
      market: { instruments: buildInstruments(), status: 'ready', conn: 'live', refreshing: false, flash: {} },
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
