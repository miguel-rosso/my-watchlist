import type { StateCreator } from 'zustand';

import { AppState } from 'react-native';
import type { Instrument, Range } from '@/models/domain/instrument';
import { CATEGORY_SLUGS } from '@/services/market/coingecko-api';
import { type MarketApi, type SearchResult } from '@/services/market/market-api';
import { resolveMarketApi } from '@/services/market/resolve-api';
import { devLog } from '@/utils/dev-log';
import type { RootState } from '../types';

// The feed: live instruments (ARRAY, deduped by id) + load/connection/search state. conn is DERIVED from
// poll outcomes (consecutive failures -> 'recon', a success -> 'live'); there is NO synthetic recon timer.
export type Status = 'idle' | 'loading' | 'ready' | 'error';
export type Conn = 'live' | 'recon';

export interface MarketSlice {
  market: {
    instruments: Instrument[];
    status: Status;
    conn: Conn;
    refreshing: boolean;
    /** Direction of the last tick per id (for the green/red 750ms flash). */
    flash: Record<string, 'up' | 'down'>;
    /** Browse results per category key ('all'|'layer1'|...), as id lists into instruments. */
    categoryIds: Partial<Record<string, string[]>>;
    searchResults: SearchResult[];
    searching: boolean;
    browsing: boolean;
  };
  marketActions: {
    loadData: (force?: boolean) => void;
    refresh: () => void;
    /** Silent background tick: merges prices/spark/base/flash without touching the refreshing flag. */
    pollPrices: () => void;
    startFeed: () => void;
    stopFeed: () => void;
    browseCategory: (cat: string) => void;
    runSearch: (query: string) => void;
    addSearched: (id: string) => void;
    loadDetail: (id: string, range: Range) => void;
  };
}

type SliceCreator = StateCreator<
  RootState,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  MarketSlice
>;

export const marketInitialState: Pick<MarketSlice, 'market'> = {
  market: {
    instruments: [],
    status: 'idle',
    conn: 'live',
    refreshing: false,
    flash: {},
    categoryIds: {},
    searchResults: [],
    searching: false,
    browsing: false,
  },
};

// Feed plumbing OUTSIDE the store: timers/handles aren't serializable and must not trigger re-renders.
let api: MarketApi = resolveMarketApi();
let unsub: (() => void) | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;
let failStreak = 0; // consecutive poll failures; drives conn

/** Test seam: swap the api before each test (inject createMockApi). */
export function __setMarketApi(next: MarketApi): void {
  api = next;
  failStreak = 0; // reset streak with the api to prevent cross-test contamination
}

// Merge a batch of fresh instruments into the array, dedup by id (incoming wins, preserves lazy fields).
function upsert(prev: Instrument[], incoming: Instrument[]): Instrument[] {
  const byId = new Map(prev.map((x) => [x.id, x]));
  for (const x of incoming) {
    const old = byId.get(x.id);
    // Keep already-fetched lazy fields (history/candles/volumes/description) on top of fresh market data.
    byId.set(x.id, old ? { ...x, history: old.history, candles: old.candles, volumes: old.volumes, description: old.description } : x);
  }
  return [...byId.values()];
}

export const createMarketSlice: SliceCreator = (set, get) => ({
  ...marketInitialState,
  marketActions: {
    loadData(force) {
      const m = get().market;
      if (m.status === 'ready' && !force) return;
      set((s) => ({ market: { ...s.market, status: 'loading' } }), false, 'market/loadData');
      api
        .getMarkets({ ids: get().watchlist.ids })
        .then((list) => {
          failStreak = 0;
          set(
            (s) => ({
              market: { ...s.market, status: 'ready', conn: 'live', instruments: upsert(s.market.instruments, list) },
            }),
            false,
            'market/loaded',
          );
          get().marketActions.startFeed();
        })
        .catch((e) => {
          devLog?.state('market/loadData failed', e);
          set((s) => ({ market: { ...s.market, status: 'error' } }), false, 'market/error');
        });
    },

    refresh() {
      const m = get().market;
      if (m.refreshing) return;
      set((s) => ({ market: { ...s.market, refreshing: true } }), false, 'market/refresh');
      api
        .getMarkets({ ids: get().watchlist.ids })
        .then((list) => {
          const wasRecon = get().market.conn === 'recon';
          failStreak = 0;
          const byId = Object.fromEntries(list.map((x) => [x.id, x]));
          set(
            (s) => {
              const flash: Record<string, 'up' | 'down'> = {};
              const instruments = s.market.instruments.map((o) => {
                const n = byId[o.id];
                if (!n) return o;
                if (n.price !== o.price) flash[o.id] = n.price >= o.price ? 'up' : 'down';
                return { ...o, price: n.price, base: n.base, spark: n.spark };
              });
              return { market: { ...s.market, refreshing: false, conn: 'live', instruments, flash } };
            },
            false,
            'market/refreshed',
          );
          if (wasRecon) devLog?.state('market/refresh: conn live');
          scheduleFlashClear(set);
        })
        .catch((e) => {
          devLog?.state('market/refresh failed', e);
          failStreak += 1;
          if (failStreak >= 2) devLog?.state('market/refresh: conn recon (streak ' + failStreak + ')');
          set(
            (s) => ({ market: { ...s.market, refreshing: false, conn: failStreak >= 2 ? 'recon' : s.market.conn } }),
            false,
            'market/refreshError',
          );
        });
    },

    pollPrices() {
      // Silent background tick: merges new prices/spark/base/flash WITHOUT touching refreshing.
      api
        .getMarkets({ ids: get().watchlist.ids })
        .then((list) => {
          const wasRecon = get().market.conn === 'recon';
          failStreak = 0;
          const byId = Object.fromEntries(list.map((x) => [x.id, x]));
          set(
            (s) => {
              const flash: Record<string, 'up' | 'down'> = {};
              let changed = 0;
              const instruments = s.market.instruments.map((o) => {
                const n = byId[o.id];
                if (!n) return o;
                if (n.price !== o.price) {
                  flash[o.id] = n.price >= o.price ? 'up' : 'down';
                  changed += 1;
                }
                return { ...o, price: n.price, base: n.base, spark: n.spark };
              });
              devLog?.state(`market/poll: ${changed}/${instruments.length} changed`);
              return { market: { ...s.market, conn: 'live', instruments, flash } };
            },
            false,
            'market/polled',
          );
          if (wasRecon) devLog?.state('market/poll: conn live');
          scheduleFlashClear(set);
        })
        .catch((e) => {
          devLog?.state('market/pollPrices failed', e);
          const wasRecon = get().market.conn === 'recon';
          failStreak += 1;
          set(
            (s) => ({ market: { ...s.market, conn: failStreak >= 2 ? 'recon' : s.market.conn } }),
            false,
            'market/pollError',
          );
          if (!wasRecon && failStreak >= 2) devLog?.state('market/poll: conn recon (streak ' + failStreak + ')');
        });
    },

    startFeed() {
      unsub?.();
      // The api drives the cadence; on each tick we silently merge prices via pollPrices (no spinner).
      // Treat null (initial/cold) as active; explicit 'background'/'inactive' suppress the poll.
      unsub = api.subscribe(() => {
        const s = get();
        const appActive = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
        if (s.market.status === 'ready' && appActive) s.marketActions.pollPrices();
      });
    },

    stopFeed() {
      unsub?.();
      unsub = null;
      if (flashTimer) {
        clearTimeout(flashTimer);
        flashTimer = null;
      }
    },

    browseCategory(cat) {
      const opts = cat === 'all' ? { perPage: 50 } : { category: CATEGORY_SLUGS[cat as keyof typeof CATEGORY_SLUGS] };
      set((s) => ({ market: { ...s.market, browsing: true } }), false, 'market/browsing');
      api
        .getMarkets(opts)
        .then((list) => {
          // Tag each coin with its browse category when filtering by a specific cat.
          // Coins fetched by id (watchlist/addSearched) stay 'other' until getDetail refines them.
          const tagged =
            cat !== 'all'
              ? list.map((x) => ({ ...x, category: cat as import('@/models/domain/instrument').CryptoCategory }))
              : list;
          set(
            (s) => ({
              market: {
                ...s.market,
                browsing: false,
                instruments: upsert(s.market.instruments, tagged),
                categoryIds: { ...s.market.categoryIds, [cat]: tagged.map((x) => x.id) },
              },
            }),
            false,
            'market/browse',
          );
        })
        .catch((e) => {
          devLog?.state('market/browseCategory failed', e);
          set((s) => ({ market: { ...s.market, browsing: false } }), false, 'market/browseError');
        });
    },

    runSearch(query) {
      const q = query.trim();
      if (!q) {
        set((s) => ({ market: { ...s.market, searchResults: [], searching: false } }), false, 'market/searchClear');
        return;
      }
      set((s) => ({ market: { ...s.market, searching: true } }), false, 'market/searching');
      api
        .search(q)
        .then((results) =>
          set((s) => ({ market: { ...s.market, searchResults: results, searching: false } }), false, 'market/searched'),
        )
        .catch((e) => {
          devLog?.state('market/runSearch failed', e);
          set((s) => ({ market: { ...s.market, searching: false } }), false, 'market/searchError');
        });
    },

    addSearched(id) {
      api
        .getMarkets({ ids: [id] })
        .then((list) => {
          set((s) => ({ market: { ...s.market, instruments: upsert(s.market.instruments, list) } }), false, 'market/addSearched');
          get().watchlistActions.addWatch(id);
        })
        .catch((e) => devLog?.state('market/addSearched failed', e));
    },

    loadDetail(id, range) {
      const inst = get().market.instruments.find((x) => x.id === id);
      // Cache guard: both series for this range already present → skip entirely.
      if (inst?.candles?.[range] && inst?.history?.[range]) return;
      // Fetch candles+history for the new range; only call getDetail when description is absent.
      const detailNeeded = !inst?.description;
      const tasks: [Promise<unknown>, Promise<unknown>, Promise<unknown> | Promise<null>] = [
        api.getCandles(id, range),
        api.getHistory(id, range),
        detailNeeded ? api.getDetail(id) : Promise.resolve(null),
      ];
      Promise.all(tasks)
        .then(([candles, history, detail]) => {
          const c = candles as Awaited<ReturnType<typeof api.getCandles>>;
          const h = history as Awaited<ReturnType<typeof api.getHistory>>;
          const d = detail as Awaited<ReturnType<typeof api.getDetail>> | null;
          set(
            (s) => ({
              market: {
                ...s.market,
                instruments: s.market.instruments.map((x) =>
                  x.id === id
                    ? {
                        ...x,
                        candles: { ...x.candles, [range]: c },
                        history: { ...x.history, [range]: h.closes },
                        volumes: { ...x.volumes, [range]: h.volumes },
                        ...(d ? { description: d.description, category: d.category } : {}),
                      }
                    : x,
                ),
              },
            }),
            false,
            'market/detail',
          );
        })
        .catch((e) => devLog?.state('market/loadDetail failed', e));
    },
  },
});

// Clear the per-id flash 750ms after a price update (one shared timer; reset on each update).
function scheduleFlashClear(set: Parameters<SliceCreator>[0]): void {
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => set((s) => ({ market: { ...s.market, flash: {} } }), false, 'market/flashClear'), 750);
}
