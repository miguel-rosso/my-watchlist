import type { StateCreator } from 'zustand';

import { AppState } from 'react-native';
import type { CryptoCategory, Instrument, Range } from '@/models/domain/instrument';
import { RateLimitError, type MarketApi, type SearchResult } from '@/services/market/market-api';
import { resolveMarketApi } from '@/services/market/resolve-api';
import { changePct } from '@/utils/format';
import { devLog } from '@/utils/dev-log';
import type { RootState } from '../types';

// The feed: live instruments (ARRAY, deduped by id) + load/connection/search state. conn is DERIVED from
// poll outcomes (consecutive failures -> 'recon', a success -> 'live'); there is NO synthetic recon timer.
// The biggest slice. This slice = DATA (`market`) + ACTIONS (`marketActions`), but here the actions are
// ASYNC: they fetch from the API and then call set() with the result. Inside an action, set() writes state
// and get() reads it. Same shape as every slice (full walkthrough in session.slice.ts).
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
    /** True when the last /search request failed (so the UI shows retry, not "no matches"). */
    searchError: boolean;
    /** True when the last browseCategory request failed (so the UI shows retry, not "no data"). */
    browseError: boolean;
    /** Per `${id}:${range}` flag: the detail chart fetch failed (so the screen shows retry, not a spinner). */
    detailError: Record<string, true>;
  };
  marketActions: {
    loadData: (force?: boolean) => void;
    refresh: () => void;
    /** Silent background tick: merges prices/base/stats/flash without touching the refreshing flag. */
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
    searchError: false,
    browseError: false,
    detailError: {},
  },
};

// Feed plumbing OUTSIDE the store: timers/handles aren't serializable and must not trigger re-renders.
// The api is resolved LAZILY (not at module load): resolveMarketApi() now REQUIRES a key and throws
// without one, so eager resolution would crash any importer (incl. tests). Tests inject a double first.
let injectedApi: MarketApi | null = null;
function getApi(): MarketApi {
  return (injectedApi ??= resolveMarketApi());
}
let unsub: (() => void) | null = null;
let appStateSub: { remove: () => void } | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;
let failStreak = 0; // consecutive POLL failures; drives the poll's conn flip AND its exponential backoff
let refreshFailStreak = 0; // consecutive manual-refresh failures; drives conn only, NEVER the poll backoff
let pollPausedUntil = 0; // epoch ms until which the poll backs off (after a 429 / failure streak)
let searchSeq = 0; // generation token so a slow earlier /search can't clobber a newer one
const inflightDetail = new Set<string>(); // `${id}:${range}` keys with a loadDetail in flight (dedup)
const browsingCats = new Set<string>(); // category keys with a browse in flight (dedup)

/** Test seam: swap the api before each test (inject a MarketApi double). Tears down any live feed/timers first. */
export function __setMarketApi(next: MarketApi): void {
  unsub?.();
  unsub = null;
  appStateSub?.remove?.();
  appStateSub = null;
  if (flashTimer) {
    clearTimeout(flashTimer);
    flashTimer = null;
  }
  injectedApi = next;
  resetBackoff();
  searchSeq = 0;
  inflightDetail.clear();
  browsingCats.clear();
}

// Merge a batch of fresh instruments into the array, dedup by id (incoming wins, preserves lazy fields).
function upsert(prev: Instrument[], incoming: Instrument[]): Instrument[] {
  const byId = new Map(prev.map((x) => [x.id, x]));
  for (const x of incoming) {
    const old = byId.get(x.id);
    // Keep already-fetched lazy fields (history/candles/volumes/description) on top of fresh market data.
    byId.set(x.id, old ? { ...x, history: old.history, historyTimes: old.historyTimes, candles: old.candles, volumes: old.volumes, description: old.description } : x);
  }
  return [...byId.values()];
}

// Merge fresh live numbers into an existing row WITHOUT touching the (sparkline:false) spark or lazy fields,
// and WITHOUT overwriting a getDetail-refined category. Keeps dp + the stat fields fresh across magnitude
// boundaries so the detail panel doesn't go stale.
function mergeLive(o: Instrument, n: Instrument): Instrument {
  return {
    ...o,
    price: n.price,
    base: n.base,
    dp: n.dp,
    marketCap: n.marketCap,
    marketCapRank: n.marketCapRank,
    volume24h: n.volume24h,
    high24h: n.high24h,
    low24h: n.low24h,
    ath: n.ath,
    athChangePct: n.athChangePct,
    circulatingSupply: n.circulatingSupply,
  };
}

// Build the next instruments array + flash map from a fresh markets batch (a price delta drives the flash).
// Shared by refresh() and pollPrices() so the merge/flash rule lives in one place.
function applyTick(prev: Instrument[], list: Instrument[]): { instruments: Instrument[]; flash: Record<string, 'up' | 'down'> } {
  const byId = Object.fromEntries(list.map((x) => [x.id, x]));
  const flash: Record<string, 'up' | 'down'> = {};
  const instruments = prev.map((o) => {
    const n = byId[o.id];
    if (!n) return o;
    if (n.price !== o.price) flash[o.id] = n.price >= o.price ? 'up' : 'down';
    return mergeLive(o, n);
  });
  return { instruments, flash };
}

// First-run "green" seed: keep a few recognizable majors anchored, then fill with the current top gainers so
// the watchlist opens mostly green. Pure aesthetic seed for first launch — the user's edits persist after.
const GREEN_CORE = ['bitcoin', 'ethereum', 'solana'];
function pickGreenSeed(list: Instrument[], size = 12): string[] {
  const present = new Set(list.map((x) => x.id));
  const core = GREEN_CORE.filter((id) => present.has(id));
  const coreSet = new Set(core);
  const gainers = list
    // Skip USD-pegged coins (price ~ $1.00) by PRICE BAND, not a brittle id list: a flat "$1.00 +0.0x%" row
    // defeats the lively/green seed, and this catches any peg (USDT/USDC/PYUSD/...) regardless of CoinGecko id.
    .filter((x) => !coreSet.has(x.id) && Math.abs(x.price - 1) > 0.02 && changePct(x) > 0)
    .sort((a, b) => changePct(b) - changePct(a))
    .map((x) => x.id);
  const ids = [...core, ...gainers].slice(0, size);
  // Brutal red day with too few gainers → pad with the next biggest caps so we always seed `size` coins.
  if (ids.length < size) {
    const have = new Set(ids);
    for (const x of list) {
      if (have.has(x.id)) continue;
      ids.push(x.id);
      have.add(x.id);
      if (ids.length >= size) break;
    }
  }
  return ids;
}

export const createMarketSlice: SliceCreator = (set, get) => {
  // The id set the feed hydrates/polls: watchlist ∪ favorites (a favorite can live outside the watchlist).
  const feedIds = () => Array.from(new Set([...get().watchlist.ids, ...get().favorites.ids]));

  return {
    ...marketInitialState,
    marketActions: {
      loadData(force) {
        // Async action shape (no special middleware needed): set 'loading' now, then set 'ready'/'error' in
        // the promise's .then/.catch. Zustand actions can be plain async — just call set() when data arrives.
        const m = get().market;
        if (m.status === 'ready' && !force) return;
        // resolveMarketApi() throws synchronously on a missing/blank key (e.g. a release build with no key
        // inlined). Catch it here so a misconfig surfaces as the 'error' UX instead of an endless spinner.
        let api: MarketApi;
        try {
          api = getApi();
        } catch (e) {
          devLog?.state('market/loadData: api unavailable', e);
          set((s) => ({ market: { ...s.market, status: 'error' } }), false, 'market/error');
          return;
        }
        set((s) => ({ market: { ...s.market, status: 'loading' } }), false, 'market/loadData');
        const wl = get().watchlist;

        // First run: seed the watchlist with current gainers (top by market cap, %24h > 0) so the UI opens
        // green. One extra call that also hydrates the rows. Falls back to the static defaults on failure.
        if (!wl.seeded) {
          api
            .getMarkets({ perPage: 50 })
            .then((list) => {
              resetBackoff();
              const seedIds = pickGreenSeed(list);
              const keep = new Set([...seedIds, ...get().favorites.ids]);
              const byId = new Map(list.map((x) => [x.id, x]));
              const rows = [...keep].map((id) => byId.get(id)).filter((x): x is Instrument => Boolean(x));
              set(
                (s) => ({ market: { ...s.market, status: 'ready', conn: 'live', instruments: upsert(s.market.instruments, rows) } }),
                false,
                'market/seeded',
              );
              get().watchlistActions.seedWatchlist(seedIds);
              get().marketActions.startFeed();
            })
            .catch((e) => {
              devLog?.state('market/loadData seed failed', e);
              set((s) => ({ market: { ...s.market, status: 'error' } }), false, 'market/error');
            });
          return;
        }

        const ids = feedIds();
        if (ids.length === 0) {
          // Nothing to load (watchlist + favorites both empty) — go ready, keep the feed for future adds.
          set((s) => ({ market: { ...s.market, status: 'ready', conn: 'live' } }), false, 'market/loadedEmpty');
          get().marketActions.startFeed();
          return;
        }
        api
          .getMarkets({ ids })
          .then((list) => {
            resetBackoff();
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
        const api = getApi();
        const m = get().market;
        if (m.refreshing) return;
        const ids = feedIds();
        set((s) => ({ market: { ...s.market, refreshing: true } }), false, 'market/refresh');
        api
          // sparkline:false — the poll/refresh path only needs prices; the 7d row spark stays as hydrated.
          .getMarkets({ ids, sparkline: false })
          .then((list) => {
            const wasRecon = get().market.conn === 'recon';
            resetBackoff();
            set(
              (s) => {
                const { instruments, flash } = applyTick(s.market.instruments, list);
                return { market: { ...s.market, refreshing: false, conn: 'live', instruments, flash: { ...s.market.flash, ...flash } } };
              },
              false,
              'market/refreshed',
            );
            if (wasRecon) devLog?.state('market/refresh: conn live');
            scheduleFlashClear(set);
          })
          .catch((e) => {
            devLog?.state('market/refresh failed', e);
            // Use a refresh-local streak so a failing pull-to-refresh drives the conn flip but never inflates
            // the poll's exponential backoff (which keys off failStreak via applyBackoff). Still honor an
            // explicit server Retry-After so a 429 from refresh does pause the poll for exactly that long.
            refreshFailStreak += 1;
            if (e instanceof RateLimitError && e.retryAfterMs) pollPausedUntil = Math.max(pollPausedUntil, Date.now() + e.retryAfterMs);
            if (refreshFailStreak >= 2) devLog?.state('market/refresh: conn recon (streak ' + refreshFailStreak + ')');
            set(
              (s) => ({ market: { ...s.market, refreshing: false, conn: refreshFailStreak >= 2 ? 'recon' : s.market.conn } }),
              false,
              'market/refreshError',
            );
          });
      },

      pollPrices() {
        const api = getApi();
        // Silent background tick: merges new prices/base/stats/flash WITHOUT touching refreshing.
        const ids = feedIds();
        if (ids.length === 0) return; // empty watchlist+favorites → nothing to poll
        api
          .getMarkets({ ids, sparkline: false })
          .then((list) => {
            const wasRecon = get().market.conn === 'recon';
            resetBackoff();
            set(
              (s) => {
                const { instruments, flash } = applyTick(s.market.instruments, list);
                devLog?.state(`market/poll: ${Object.keys(flash).length}/${instruments.length} changed`);
                return { market: { ...s.market, conn: 'live', instruments, flash: { ...s.market.flash, ...flash } } };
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
            applyBackoff(e);
            set(
              (s) => ({ market: { ...s.market, conn: failStreak >= 2 ? 'recon' : s.market.conn } }),
              false,
              'market/pollError',
            );
            if (!wasRecon && failStreak >= 2) devLog?.state('market/poll: conn recon (streak ' + failStreak + ')');
          });
      },

      startFeed() {
        const api = getApi();
        unsub?.();
        appStateSub?.remove?.();
        // The api drives the cadence; on each tick we silently merge prices via pollPrices (no spinner).
        // Skip ticks while backgrounded or while backing off after a 429/failure streak.
        unsub = api.subscribe(() => {
          const s = get();
          const appActive = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
          if (s.market.status === 'ready' && appActive && Date.now() >= pollPausedUntil) s.marketActions.pollPrices();
        });
        // Fire one immediate catch-up tick on foreground resume so prices aren't stale for up to POLL_MS.
        appStateSub = AppState.addEventListener('change', (next) => {
          if (next === 'active' && get().market.status === 'ready' && Date.now() >= pollPausedUntil) {
            get().marketActions.pollPrices();
          }
        });
      },

      stopFeed() {
        unsub?.();
        unsub = null;
        appStateSub?.remove?.();
        appStateSub = null;
        if (flashTimer) {
          clearTimeout(flashTimer);
          flashTimer = null;
        }
      },

      browseCategory(cat) {
        const api = getApi();
        // Session cache + in-flight dedup: don't refetch a category already loaded, and don't stack
        // concurrent requests for the same tab (rapid pill taps). Browse prices are an intentional
        // per-session snapshot (the live poll only tracks watchlist∪favorites); category data isn't persisted.
        if (get().market.categoryIds[cat] || browsingCats.has(cat)) return;
        // Pass the domain category key straight through; the provider maps it to its own slug vocabulary.
        const opts = cat === 'all' ? { perPage: 50 } : { category: cat };
        browsingCats.add(cat);
        set((s) => ({ market: { ...s.market, browsing: true, browseError: false } }), false, 'market/browsing');
        api
          .getMarkets(opts)
          .then((list) => {
            // Tag each coin with its browse category when filtering by a specific cat.
            // Coins fetched by id (watchlist/addSearched) stay 'other' until getDetail refines them.
            const tagged = cat !== 'all' ? list.map((x) => ({ ...x, category: cat as CryptoCategory })) : list;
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
            set((s) => ({ market: { ...s.market, browsing: false, browseError: true } }), false, 'market/browseError');
          })
          .finally(() => browsingCats.delete(cat));
      },

      runSearch(query) {
        const q = query.trim();
        if (!q) {
          set((s) => ({ market: { ...s.market, searchResults: [], searching: false, searchError: false } }), false, 'market/searchClear');
          return;
        }
        const api = getApi();
        const seq = ++searchSeq; // newest wins; a stale resolution is dropped
        set((s) => ({ market: { ...s.market, searching: true, searchError: false } }), false, 'market/searching');
        api
          .search(q)
          .then((results) => {
            if (seq !== searchSeq) return;
            set((s) => ({ market: { ...s.market, searchResults: results, searching: false } }), false, 'market/searched');
          })
          .catch((e) => {
            if (seq !== searchSeq) return;
            devLog?.state('market/runSearch failed', e);
            set((s) => ({ market: { ...s.market, searching: false, searchError: true } }), false, 'market/searchError');
          });
      },

      addSearched(id) {
        const api = getApi();
        api
          .getMarkets({ ids: [id] })
          .then((list) => {
            set((s) => ({ market: { ...s.market, instruments: upsert(s.market.instruments, list) } }), false, 'market/addSearched');
            get().watchlistActions.addWatch(id);
          })
          .catch((e) => {
            devLog?.state('market/addSearched failed', e);
            const name = get().market.searchResults.find((r) => r.id === id)?.name ?? id;
            get().uiActions.showToast({ kind: 'remove', titleKey: 'tAddFailed', sub: name });
          });
      },

      loadDetail(id, range) {
        const existing = get().market.instruments.find((x) => x.id === id);
        // Cache guard: both series for this range already present → skip entirely.
        if (existing?.candles?.[range] && existing?.history?.[range]) return;
        const key = `${id}:${range}`;
        if (inflightDetail.has(key)) return; // dedup overlapping/repeat taps on the same range
        inflightDetail.add(key);
        const flagDetailError = () =>
          set((s) => ({ market: { ...s.market, detailError: { ...s.market.detailError, [key]: true } } }), false, 'market/detailError');
        // Clear any prior error for this id+range on (re)entry so a retry resets the UI.
        set(
          (s) => {
            const { [key]: _omit, ...rest } = s.market.detailError;
            return { market: { ...s.market, detailError: rest } };
          },
          false,
          'market/detailRetry',
        );

        const run = async () => {
          const api = getApi();
          // Self-sufficient: a coin opened from Search may not be in instruments yet — hydrate its row first
          // (does NOT add it to the watchlist) so the detail screen can render.
          if (!get().market.instruments.find((x) => x.id === id)) {
            const rows = await api.getMarkets({ ids: [id] });
            set((s) => ({ market: { ...s.market, instruments: upsert(s.market.instruments, rows) } }), false, 'market/detailHydrate');
          }
          const detailNeeded = !get().market.instruments.find((x) => x.id === id)?.description;
          // allSettled so a 404 on getDetail (metadata) doesn't void the candles+history that DID load.
          const [candlesR, historyR, detailR] = await Promise.allSettled([
            api.getCandles(id, range),
            api.getHistory(id, range),
            detailNeeded ? api.getDetail(id) : Promise.resolve(null),
          ]);
          const candles = candlesR.status === 'fulfilled' ? candlesR.value : undefined;
          const history = historyR.status === 'fulfilled' ? historyR.value : undefined;
          const detail = detailR.status === 'fulfilled' ? detailR.value : null;
          // Both series feed the chart (line uses history, candle uses candles); if either failed, flag error.
          if (!history || !candles) {
            flagDetailError();
            return;
          }
          set(
            (s) => ({
              market: {
                ...s.market,
                instruments: s.market.instruments.map((x) =>
                  x.id === id
                    ? {
                        ...x,
                        candles: { ...x.candles, [range]: candles },
                        history: { ...x.history, [range]: history.closes },
                        historyTimes: { ...x.historyTimes, [range]: history.times },
                        volumes: { ...x.volumes, [range]: history.volumes },
                        ...(detail ? { description: detail.description, category: detail.category } : {}),
                      }
                    : x,
                ),
              },
            }),
            false,
            'market/detail',
          );
        };

        run()
          .catch((e) => {
            devLog?.state('market/loadDetail failed', e);
            flagDetailError();
          })
          .finally(() => inflightDetail.delete(key));
      },
    },
  };
};

// Base unit for the exponential poll backoff (~one feed cycle). Kept here, not coupled to any provider's
// poll cadence, so the slice stays provider-agnostic; the first retry waits this long, then doubles.
const BACKOFF_BASE_MS = 30_000;

// Back off the poll after a failure: honor a 429's Retry-After, else exponential on the streak (cap 15 min).
function applyBackoff(e: unknown): void {
  const ra = e instanceof RateLimitError ? e.retryAfterMs : undefined;
  pollPausedUntil = Date.now() + (ra ?? Math.min(BACKOFF_BASE_MS * 2 ** failStreak, 15 * 60_000));
}

// Inverse of applyBackoff: clear both failure streaks + pause window after any successful fetch/swap
// (a success on either path confirms connectivity, so the conn flips back to live).
function resetBackoff(): void {
  failStreak = 0;
  refreshFailStreak = 0;
  pollPausedUntil = 0;
}

// Clear the per-id flash 750ms after a price update (one shared timer; reset on each update).
function scheduleFlashClear(set: Parameters<SliceCreator>[0]): void {
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => set((s) => ({ market: { ...s.market, flash: {} } }), false, 'market/flashClear'), 750);
}
