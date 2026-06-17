import { createMockApi } from '@/services/market/market-api';
import { marketInitialState, __setMarketApi } from '@/state/slices/market.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { watchlistInitialState } from '@/state/slices/watchlist.slice';
import { useStore } from '@/state/store';

// Layer: Zustand slice, tested through the real store via getState(). We inject the mock api
// (no network), reset the touched slices in beforeEach, and drive the timers with fake timers.
describe('market.slice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    __setMarketApi(createMockApi());
    useStore.setState({
      ...marketInitialState,
      ...uiInitialState,
      watchlist: { ...watchlistInitialState.watchlist, ids: ['bitcoin', 'ethereum'] },
    });
  });
  afterEach(() => {
    useStore.getState().marketActions.stopFeed();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('loadData populates instruments from the watchlist ids and goes ready', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();
    const m = useStore.getState().market;
    expect(m.status).toBe('ready');
    expect(m.instruments.map((x) => x.id).sort()).toEqual(['bitcoin', 'ethereum']);
    expect(m.conn).toBe('live');
  });

  it('browseCategory("all") stores the returned ids under categoryIds.all', async () => {
    useStore.getState().marketActions.browseCategory('all');
    await jest.runOnlyPendingTimersAsync();
    const ids = useStore.getState().market.categoryIds.all ?? [];
    expect(ids.length).toBeGreaterThan(0);
    // instruments were upserted too
    expect(useStore.getState().market.instruments.some((x) => ids.includes(x.id))).toBe(true);
  });

  it('runSearch fills searchResults and clears searching', async () => {
    useStore.getState().marketActions.runSearch('bit');
    await jest.runOnlyPendingTimersAsync();
    const m = useStore.getState().market;
    expect(m.searching).toBe(false);
    expect(m.searchResults.some((r) => r.id === 'bitcoin')).toBe(true);
  });

  it('addSearched upserts the instrument and adds it to the watchlist', async () => {
    useStore.getState().marketActions.addSearched('solana');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.instruments.some((x) => x.id === 'solana')).toBe(true);
    expect(useStore.getState().watchlist.ids).toContain('solana');
  });

  it('loadDetail merges history/candles/volumes/description/category into the instrument', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();
    useStore.getState().marketActions.loadDetail('bitcoin', '1W');
    await jest.runOnlyPendingTimersAsync();
    const btc = useStore.getState().market.instruments.find((x) => x.id === 'bitcoin')!;
    expect(btc.history?.['1W']?.length).toBeGreaterThan(0);
    expect(btc.candles?.['1W']?.length).toBeGreaterThan(0);
    expect(btc.volumes?.['1W']?.length).toBeGreaterThan(0);
    expect(typeof btc.description).toBe('string');
  });

  it('conn flips to recon after a failed poll and back to live on success', async () => {
    // Inject an api whose getMarkets rejects to simulate a poll failure.
    const failing = createMockApi();
    failing.getMarkets = () => Promise.reject(new Error('down'));
    __setMarketApi(failing);
    useStore.setState({ market: { ...useStore.getState().market, status: 'ready' } });
    useStore.getState().marketActions.refresh();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.conn).toBe('recon');

    __setMarketApi(createMockApi()); // recovers
    useStore.getState().marketActions.refresh();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.conn).toBe('live');
  });

  it('the 5s feed merges price+spark and sets a flash that clears after 750ms', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync(); // resolves getMarkets + startFeed
    const before = useStore.getState().market.instruments.find((x) => x.id === 'bitcoin')!.price;
    jest.advanceTimersByTime(5000); // mock tick drifts internal price + calls onTick
    await jest.runOnlyPendingTimersAsync(); // refresh-on-tick resolves
    const after = useStore.getState().market.instruments.find((x) => x.id === 'bitcoin')!.price;
    expect(after).not.toBe(before);
    expect(Object.keys(useStore.getState().market.flash).length).toBeGreaterThan(0);
    jest.advanceTimersByTime(750);
    expect(useStore.getState().market.flash).toEqual({});
  });
});
