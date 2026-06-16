import { buildInstruments } from '@/services/market/instruments-seed';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useStore } from '@/state/store';

// Fake timers: showToast programa un setTimeout(2100) que de otro modo queda colgado.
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

  it('arranca con 3 favoritos por defecto', () => {
    expect(useStore.getState().favorites.ids).toEqual(['btc', 'nvda', 'eurusd']);
  });

  it('toggleFav quita un favorito existente y dispara toast localizado', () => {
    useStore.getState().favoritesActions.toggleFav('btc');
    expect(useStore.getState().favorites.ids).not.toContain('btc');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'favoff', title: 'Removed from Favorites', sub: 'Bitcoin' });
  });

  it('toggleFav añade uno nuevo al principio', () => {
    useStore.getState().favoritesActions.toggleFav('eth');
    expect(useStore.getState().favorites.ids[0]).toBe('eth');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'fav', title: 'Added to Favorites' });
  });

  it('reorder fija el orden manual', () => {
    useStore.getState().favoritesActions.reorder(['nvda', 'btc']);
    expect(useStore.getState().favorites.ids).toEqual(['nvda', 'btc']);
  });
});
