import { buildInstruments } from '@/services/market/instruments-seed';
import { alertsInitialState } from '@/state/slices/alerts.slice';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { watchlistInitialState } from '@/state/slices/watchlist.slice';
import { useStore } from '@/state/store';

// Capa: slice Zustand. Se testea a través del store real con getState(). El store
// es un singleton de módulo, así que reseteamos los slices implicados entre tests
// y sembramos instrumentos (necesarios para ordenar y para el nombre del toast).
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

  it('arranca con los 10 ids por defecto, orden % desc', () => {
    const { watchlist } = useStore.getState();
    expect(watchlist.ids).toHaveLength(10);
    expect(watchlist.sort).toBe('change');
    expect(watchlist.sortDir).toBe('desc');
  });

  it('addWatch antepone el id y dispara un toast localizado', () => {
    useStore.getState().watchlistActions.addWatch('xrp');
    expect(useStore.getState().watchlist.ids[0]).toBe('xrp');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'add', title: 'Added to Watchlist', sub: 'Ripple' });
  });

  it('addWatch ignora duplicados', () => {
    const before = useStore.getState().watchlist.ids.length;
    useStore.getState().watchlistActions.addWatch('btc'); // ya está
    expect(useStore.getState().watchlist.ids).toHaveLength(before);
  });

  it('removeWatch quita el id y dispara toast', () => {
    useStore.getState().watchlistActions.removeWatch('btc');
    expect(useStore.getState().watchlist.ids).not.toContain('btc');
    expect(useStore.getState().ui.toast).toMatchObject({ kind: 'remove', title: 'Removed from Watchlist' });
  });

  it('setSort por nombre ordena alfabéticamente y alterna asc/desc al repetir', () => {
    useStore.getState().watchlistActions.setSort('name');
    const names = useStore
      .getState()
      .watchlist.ids.map((id) => useStore.getState().market.instruments.find((x) => x.id === id)!.name);
    const sorted = [...names].sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(sorted);
    expect(useStore.getState().watchlist.sortDir).toBe('desc');

    useStore.getState().watchlistActions.setSort('name'); // mismo campo → invierte
    expect(useStore.getState().watchlist.sortDir).toBe('asc');
  });

  it('reorder fija el orden manual y anula el sort', () => {
    useStore.getState().watchlistActions.reorder(['eth', 'btc']);
    expect(useStore.getState().watchlist.ids).toEqual(['eth', 'btc']);
    expect(useStore.getState().watchlist.sort).toBeNull();
  });
});
