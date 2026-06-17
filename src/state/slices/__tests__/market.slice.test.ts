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
      // seeded:true → loadData uses the steady-state by-ids path (the green seed is covered separately).
      watchlist: { ...watchlistInitialState.watchlist, ids: ['bitcoin', 'ethereum'], seeded: true },
      favorites: { ids: ['bitcoin', 'ethereum'] },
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

  it('loadDetail is cached: same id+range triggers the api only once', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();

    let callCount = 0;
    const instrumented = createMockApi();
    const origGetCandles = instrumented.getCandles.bind(instrumented);
    instrumented.getCandles = (...args) => { callCount++; return origGetCandles(...args); };
    __setMarketApi(instrumented);

    useStore.getState().marketActions.loadDetail('bitcoin', '1W');
    await jest.runOnlyPendingTimersAsync();
    expect(callCount).toBe(1);

    // Second call with the same range must be a no-op (cache hit).
    useStore.getState().marketActions.loadDetail('bitcoin', '1W');
    await jest.runOnlyPendingTimersAsync();
    expect(callCount).toBe(1);
  });

  it('loadDetail for a second range fetches candles/history but skips getDetail when description exists', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();

    let detailCount = 0;
    const instrumented = createMockApi();
    const origGetDetail = instrumented.getDetail.bind(instrumented);
    instrumented.getDetail = (...args) => { detailCount++; return origGetDetail(...args); };
    __setMarketApi(instrumented);

    // First range fetch — getDetail called once to populate description.
    useStore.getState().marketActions.loadDetail('bitcoin', '1W');
    await jest.runOnlyPendingTimersAsync();
    expect(detailCount).toBe(1);

    // New range — description already present, getDetail must NOT be called again.
    useStore.getState().marketActions.loadDetail('bitcoin', '1M');
    await jest.runOnlyPendingTimersAsync();
    expect(detailCount).toBe(1);
  });

  it('browseCategory("defi") tags fetched instruments with category "defi"', async () => {
    useStore.getState().marketActions.browseCategory('defi');
    await jest.runOnlyPendingTimersAsync();
    const ids = useStore.getState().market.categoryIds.defi ?? [];
    expect(ids.length).toBeGreaterThan(0);
    const instruments = useStore.getState().market.instruments.filter((x) => ids.includes(x.id));
    expect(instruments.every((x) => x.category === 'defi')).toBe(true);
  });

  it('browseCategory sets browsing true during fetch and false on success', async () => {
    let resolveMarkets!: (v: import('@/models/domain/instrument').Instrument[]) => void;
    const deferred = new Promise<import('@/models/domain/instrument').Instrument[]>((res) => { resolveMarkets = res; });
    const mockApi = createMockApi();
    mockApi.getMarkets = () => deferred;
    __setMarketApi(mockApi);

    useStore.getState().marketActions.browseCategory('layer1');
    expect(useStore.getState().market.browsing).toBe(true);

    resolveMarkets([]);
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.browsing).toBe(false);
    expect(useStore.getState().market.categoryIds.layer1).toBeDefined();
  });

  it('browseCategory sets browsing false on error', async () => {
    const mockApi = createMockApi();
    mockApi.getMarkets = () => Promise.reject(new Error('fail'));
    __setMarketApi(mockApi);

    useStore.getState().marketActions.browseCategory('defi');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.browsing).toBe(false);
  });

  it('conn flips to recon after two consecutive failed polls and back to live on success', async () => {
    // Inject an api whose getMarkets rejects to simulate consecutive poll failures.
    const failing = createMockApi();
    failing.getMarkets = () => Promise.reject(new Error('down'));
    __setMarketApi(failing);
    useStore.setState({ market: { ...useStore.getState().market, status: 'ready' } });

    // One failure → still 'live' (failStreak=1, threshold is >=2).
    useStore.getState().marketActions.refresh();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.conn).toBe('live');

    // Second consecutive failure → flips to 'recon'.
    useStore.getState().marketActions.refresh();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.conn).toBe('recon');

    __setMarketApi(createMockApi()); // recovers
    useStore.getState().marketActions.refresh();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.conn).toBe('live');
  });

  it('background feed tick (pollPrices) updates prices but leaves refreshing === false', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.status).toBe('ready');

    // Advance the mock timer (5s on mock) — pollPrices fires, not refresh
    jest.advanceTimersByTime(5000);
    await jest.runOnlyPendingTimersAsync();

    // refreshing must never have been set to true during a feed tick
    expect(useStore.getState().market.refreshing).toBe(false);
    // prices are numbers (the feed ran)
    const btcAfter = useStore.getState().market.instruments.find((x) => x.id === 'bitcoin')!.price;
    expect(typeof btcAfter).toBe('number');
  });

  it('user refresh() sets refreshing true during the in-flight call', async () => {
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();

    // Use a deferred mock so we can inspect mid-flight state
    let resolveMarkets!: (v: import('@/models/domain/instrument').Instrument[]) => void;
    const deferred = new Promise<import('@/models/domain/instrument').Instrument[]>((res) => { resolveMarkets = res; });
    const mockApi = createMockApi();
    mockApi.getMarkets = () => deferred;
    __setMarketApi(mockApi);

    useStore.getState().marketActions.refresh();
    // Mid-flight: refreshing must be true
    expect(useStore.getState().market.refreshing).toBe(true);

    // Resolve the promise
    resolveMarkets([]);
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.refreshing).toBe(false);
  });

  it('first run (seeded:false) seeds the watchlist with gainers and marks it seeded', async () => {
    useStore.setState({ watchlist: { ...watchlistInitialState.watchlist, ids: [], seeded: false } });
    useStore.getState().marketActions.loadData();
    await jest.runOnlyPendingTimersAsync();
    const { watchlist, market } = useStore.getState();
    expect(watchlist.seeded).toBe(true);
    expect(watchlist.ids.length).toBeGreaterThan(0);
    // The seed anchors a recognizable major and hydrates its row.
    expect(watchlist.ids).toContain('bitcoin');
    expect(market.instruments.some((x) => x.id === 'bitcoin')).toBe(true);
    expect(market.status).toBe('ready');
  });

  it('loadData hydrates favorites that live outside the watchlist (so they survive a restart)', async () => {
    useStore.setState({
      watchlist: { ...watchlistInitialState.watchlist, ids: ['bitcoin'], seeded: true },
      favorites: { ids: ['solana'] },
    });
    useStore.getState().marketActions.loadData(true);
    await jest.runOnlyPendingTimersAsync();
    // 'solana' is favorited but not watched — it must still be loaded so the Favorites screen can render it.
    expect(useStore.getState().market.instruments.some((x) => x.id === 'solana')).toBe(true);
  });

  it('loadDetail hydrates a coin missing from instruments (search → detail), then merges its series', async () => {
    // 'aave' is neither watched nor browsed → absent from instruments. loadDetail must fetch its row first.
    expect(useStore.getState().market.instruments.some((x) => x.id === 'aave')).toBe(false);
    useStore.getState().marketActions.loadDetail('aave', '1W');
    await jest.runOnlyPendingTimersAsync();
    const aave = useStore.getState().market.instruments.find((x) => x.id === 'aave');
    expect(aave).toBeDefined();
    expect(aave!.history?.['1W']?.length).toBeGreaterThan(0);
  });

  it('loadDetail flags detailError when the chart fetch fails (no infinite spinner)', async () => {
    useStore.setState({
      market: { ...useStore.getState().market, instruments: [], status: 'ready' },
    });
    __setMarketApi(createMockApi({ failAll: true }));
    useStore.getState().marketActions.loadDetail('bitcoin', '1W');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.detailError['bitcoin:1W']).toBe(true);
  });

  it('runSearch sets searchError on failure and clears it on a new search', async () => {
    __setMarketApi(createMockApi({ failAll: true }));
    useStore.getState().marketActions.runSearch('bit');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.searchError).toBe(true);

    __setMarketApi(createMockApi());
    useStore.getState().marketActions.runSearch('bit');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.searchError).toBe(false);
    expect(useStore.getState().market.searchResults.length).toBeGreaterThan(0);
  });

  it('browseCategory sets browseError on failure and is cached on success (no refetch)', async () => {
    __setMarketApi(createMockApi({ failAll: true }));
    useStore.getState().marketActions.browseCategory('defi');
    await jest.runOnlyPendingTimersAsync();
    expect(useStore.getState().market.browseError).toBe(true);

    // Recover + first success populates the cache.
    let calls = 0;
    const instrumented = createMockApi();
    const orig = instrumented.getMarkets.bind(instrumented);
    instrumented.getMarkets = (o) => { calls++; return orig(o); };
    __setMarketApi(instrumented);
    useStore.getState().marketActions.browseCategory('layer1');
    await jest.runOnlyPendingTimersAsync();
    expect(calls).toBe(1);
    // Second call for the same (cached) category must NOT refetch.
    useStore.getState().marketActions.browseCategory('layer1');
    await jest.runOnlyPendingTimersAsync();
    expect(calls).toBe(1);
  });

  it('the 5s feed merges prices and sets a flash that clears after 750ms', async () => {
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
