# Fix1: Feed-Layer Bug Cluster Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix five related bugs in the CoinGecko data/feed layer: silent background poll, 30s poll cadence, devLog observability, null-safe DTO mapping, and a `browsing` flag for the category loader.

**Architecture:** All changes stay within the data/service layer (`src/state/slices/market.slice.ts`, `src/services/market/coingecko-api.ts`, `src/models/dto/coin-market.dto.ts`, `src/state/hooks/use-market.ts`). No view or viewmodel files are touched. Tests live in the existing `__tests__/` dirs next to the source files.

**Tech Stack:** React Native (Expo) · Zustand v5 · Jest + RNTL · TypeScript (strict) · `devLog` channel API (`devLog?.net(...)`, `devLog?.state(...)`)

## Global Constraints

- No barrel files; no new index files.
- Comments concise, English, ≤120 cols.
- All imports use `@/` alias (no relative paths outside tests that already use them).
- New Arch + React Compiler: no mutation-in-render, no refs-as-state; slice-level module vars (timers, `api`, `unsub`) stay module-level as today.
- NO "Co-Authored-By: Claude" trailer in any commit.
- Do NOT touch chart files, ticker/marquee, or view components.
- `partialize` in `store.ts` must NOT include transient flags (`browsing`, `refreshing`, `searching`).
- GREEN GATE: `npm test` all pass · `npm run lint` clean · `npx tsc --noEmit` clean.

---

### Task 1: FIX 1D — null-safe CoinGecko DTO + mapMarket null-coalescing

**Files:**
- Modify: `src/models/dto/coin-market.dto.ts`
- Modify: `src/services/market/coingecko-api.ts`
- Modify: `src/services/market/__tests__/coingecko-api.test.ts`

**Interfaces:**
- Produces: `CoinMarketDTO.current_price: number | null`, `CoinMarketDTO.market_cap: number | null`, `CoinMarketDTO.total_volume: number | null`, `CoinMarketDTO.circulating_supply: number | null`
- Produces: `mapMarket(dto)` never returns NaN fields; nulls coalesce to 0.

- [ ] **Step 1: Write the failing test**

In `src/services/market/__tests__/coingecko-api.test.ts`, inside `describe('coingecko-api mappers', ...)`, add after the existing `'mapMarket coerces nullable high/low/rank/pct to safe numbers'` test:

```typescript
it('mapMarket coalesces null price/marketCap/volume/supply to 0 with no NaN', () => {
  const x = mapMarket({
    ...btcDto,
    current_price: null as unknown as number,
    market_cap: null as unknown as number,
    total_volume: null as unknown as number,
    circulating_supply: null as unknown as number,
    sparkline_in_7d: undefined,
  });
  expect(x.price).toBe(0);
  expect(x.base).toBe(0);
  expect(Number.isFinite(x.dp)).toBe(true);
  expect(x.marketCap).toBe(0);
  expect(x.volume24h).toBe(0);
  expect(x.circulatingSupply).toBe(0);
  expect(x.spark).toEqual([]);
  // Confirm no NaN anywhere in the mapped object
  for (const [k, v] of Object.entries(x)) {
    if (typeof v === 'number') expect(Number.isNaN(v)).toBe(false); // field: ${k}
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="coingecko-api.test" --no-coverage 2>&1 | tail -30
```

Expected: FAIL — the test catches NaN in `base` (price=null → `null/(1+chg/100)` = NaN) and non-0 fields.

- [ ] **Step 3: Update CoinMarketDTO to allow nulls**

In `src/models/dto/coin-market.dto.ts`, change:

```typescript
current_price: number;
market_cap: number;
total_volume: number;
circulating_supply: number;
```

to:

```typescript
current_price: number | null;
market_cap: number | null;
total_volume: number | null;
circulating_supply: number | null;
```

- [ ] **Step 4: Fix mapMarket to coalesce nulls to 0**

In `src/services/market/coingecko-api.ts`, replace the `mapMarket` function body:

```typescript
export function mapMarket(dto: CoinMarketDTO): Instrument {
  const price = dto.current_price ?? 0;
  const chg24h = dto.price_change_percentage_24h ?? 0;
  const spark = dto.sparkline_in_7d ? sampleSpark(dto.sparkline_in_7d.price, 24) : [];
  return {
    id: dto.id,
    name: dto.name,
    symbol: `${dto.symbol.toUpperCase()}/USD`,
    category: 'other',
    price,
    base: chg24h !== 0 ? price / (1 + chg24h / 100) : price,
    dp: decimalsFor(price),
    spark,
    marketCap: dto.market_cap ?? 0,
    marketCapRank: dto.market_cap_rank ?? 0,
    volume24h: dto.total_volume ?? 0,
    high24h: dto.high_24h ?? 0,
    low24h: dto.low_24h ?? 0,
    ath: dto.ath,
    athChangePct: dto.ath_change_percentage,
    circulatingSupply: dto.circulating_supply ?? 0,
    logoUrl: dto.image,
  };
}
```

Note: `base: price / (1+0/100)` = `price / 1` = `price` when `chg24h` is 0, so the `chg24h !== 0` guard is not strictly necessary — but it makes the null-price→0 case read cleanly. Alternatively: `base: price / (1 + chg24h / 100)` still works since `0/(1+x)=0`. Keep the simpler form:

```typescript
base: price / (1 + chg24h / 100),
```

This works: `0 / (1 + 0/100) = 0`. The existing `pct null → base == price` test (`expect(x.base).toBe(x.price)`) still passes since price=67234.18 and chg24h=0 → `base = price/1 = price`.

- [ ] **Step 5: Run tests to verify they pass**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="coingecko-api.test" --no-coverage 2>&1 | tail -20
```

Expected: all tests PASS including the new null-coalesce test.

- [ ] **Step 6: Run tsc to check types**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx tsc --noEmit 2>&1 | head -20
```

Expected: clean (0 errors).

- [ ] **Step 7: Commit**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
git add src/models/dto/coin-market.dto.ts src/services/market/coingecko-api.ts src/services/market/__tests__/coingecko-api.test.ts
git commit -m "fix(dto): mark current_price/market_cap/volume/supply as number|null; coalesce to 0 in mapMarket"
```

---

### Task 2: FIX 1B — change real poll cadence to 30s; add POLL_MS constant

**Files:**
- Modify: `src/services/market/coingecko-api.ts`
- Modify: `src/services/market/__tests__/coingecko-api.test.ts`

**Interfaces:**
- Produces: `export const POLL_MS = 30_000;` at module level in `coingecko-api.ts`
- Produces: `subscribe(onTick)` uses `setInterval(onTick, POLL_MS)`
- The mock in `market-api.ts` is NOT changed; its `subscribe` stays at 5000ms.

- [ ] **Step 1: Write the failing test**

In `src/services/market/__tests__/coingecko-api.test.ts`, add a new top-level `describe` block at the bottom of the file:

```typescript
describe('coingecko-api subscribe', () => {
  it('POLL_MS is 30000 and subscribe schedules at that interval', () => {
    jest.useFakeTimers();
    const { POLL_MS } = require('@/services/market/coingecko-api') as typeof import('@/services/market/coingecko-api');
    expect(POLL_MS).toBe(30_000);

    const onTick = jest.fn();
    const api = createCoinGeckoApi();
    const unsub = api.subscribe(onTick);

    jest.advanceTimersByTime(29_999);
    expect(onTick).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(onTick).toHaveBeenCalledTimes(1);

    unsub();
    jest.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="coingecko-api.test" --no-coverage 2>&1 | tail -20
```

Expected: FAIL — `POLL_MS` is not exported yet, or `onTick` fires at 5000ms not 30000ms.

- [ ] **Step 3: Export POLL_MS constant and use it in subscribe**

In `src/services/market/coingecko-api.ts`:

After the `BASE` constant (line ~14), add:

```typescript
/** Background poll interval for the live CoinGecko api. The mock stays at 5s for lively offline/test feedback. */
export const POLL_MS = 30_000;
```

Then in the `subscribe` method at the bottom of `createCoinGeckoApi`, change:

```typescript
subscribe(onTick) {
  const t = setInterval(onTick, 5000);
  return () => clearInterval(t);
},
```

to:

```typescript
subscribe(onTick) {
  const t = setInterval(onTick, POLL_MS);
  return () => clearInterval(t);
},
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="coingecko-api.test" --no-coverage 2>&1 | tail -20
```

Expected: all coingecko-api tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
git add src/services/market/coingecko-api.ts src/services/market/__tests__/coingecko-api.test.ts
git commit -m "fix(feed): slow real poll cadence to 30s (POLL_MS constant); mock stays at 5s"
```

---

### Task 3: FIX 1C — devLog observability in cgFetch and the feed tick

**Files:**
- Modify: `src/services/market/coingecko-api.ts`
- Modify: `src/state/slices/market.slice.ts`

**Interfaces:**
- `devLog?.net(msg)` — used in `cgFetch` for request/response/error logging.
- `devLog?.state(msg)` — used in the feed tick for changed-price count and conn transition logs.
- No new exports; no new tests needed for this task (logging is `__DEV__`-gated; unit tests run in the jest env where `__DEV__` is truthy but we aren't asserting on console.log output).

- [ ] **Step 1: Add devLog import and net-channel calls to cgFetch**

In `src/services/market/coingecko-api.ts`:

Add import at the top (after existing imports):

```typescript
import { devLog } from '@/utils/dev-log';
```

Replace the `cgFetch` function:

```typescript
async function cgFetch<T>(path: string, apiKey?: string): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;
  devLog?.net('GET ' + path);
  const res = await fetch(`${BASE}${path}`, { headers });
  if (!res.ok) {
    devLog?.net(res.status + ' ' + path);
    throw new Error(`CoinGecko ${res.status}`);
  }
  devLog?.net(res.status + ' ' + path);
  return res.json() as Promise<T>;
}
```

- [ ] **Step 2: Add devLog state-channel call to the silent poll in market.slice.ts**

This step is prep; the actual silent poll is introduced in Task 4. But the conn-transition log belongs in the existing `refresh()` error and success paths. Add to `refresh()`:

In the `.then` handler of `refresh()`, after `failStreak = 0;`, add:
```typescript
if (get().market.conn === 'recon') devLog?.state('market/poll: conn live');
```

In the `.catch` handler, after `failStreak += 1;`, add:
```typescript
if (failStreak >= 2) devLog?.state('market/poll: conn recon (streak ' + failStreak + ')');
```

Note: the "N/M changed" log will be added in Task 4 when the silent poll path is introduced.

- [ ] **Step 3: Verify tests still pass**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="(market\.slice|coingecko-api)" --no-coverage 2>&1 | tail -20
```

Expected: all tests pass (no logic changed, only added logging).

- [ ] **Step 4: Commit**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
git add src/services/market/coingecko-api.ts src/state/slices/market.slice.ts
git commit -m "feat(log): add devLog net-channel to cgFetch and conn-transition logs to market slice"
```

---

### Task 4: FIX 1A — silent background poll (split pollPrices from refresh)

**Files:**
- Modify: `src/state/slices/market.slice.ts`
- Modify: `src/state/slices/__tests__/market.slice.test.ts`

**Interfaces:**
- Produces: `marketActions.pollPrices()` — internal silent poll; merges prices/spark/base/flash without touching `refreshing`.
- `marketActions.refresh()` — unchanged public API; still sets `refreshing: true` for pull-to-refresh UX.
- `startFeed()` now calls `pollPrices()` instead of `refresh()`.

- [ ] **Step 1: Write the failing tests**

In `src/state/slices/__tests__/market.slice.test.ts`, add two tests inside `describe('market.slice', ...)`:

```typescript
it('background feed tick (pollPrices) updates prices but leaves refreshing === false', async () => {
  useStore.getState().marketActions.loadData();
  await jest.runOnlyPendingTimersAsync();
  expect(useStore.getState().market.status).toBe('ready');

  // Advance the mock timer (5s on mock) — pollPrices fires, not refresh
  jest.advanceTimersByTime(5000);
  await jest.runOnlyPendingTimersAsync();

  // refreshing must never have been set to true during a feed tick
  expect(useStore.getState().market.refreshing).toBe(false);
  // prices did change (mock drift)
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="market\.slice\.test" --no-coverage 2>&1 | tail -30
```

Expected: the new `background feed tick` test FAILS because `startFeed` currently calls `refresh()` which sets `refreshing: true`.

- [ ] **Step 3: Extract pollPrices action in market.slice.ts**

In `src/state/slices/market.slice.ts`:

1. Add `pollPrices: () => void;` to `MarketSlice['marketActions']` interface.

2. Inside `createMarketSlice`, add the `pollPrices` action (place it between `refresh` and `startFeed` for readability):

```typescript
pollPrices() {
  // Silent background tick: merges new prices/spark/base/flash WITHOUT touching refreshing.
  api
    .getMarkets({ ids: get().watchlist.ids })
    .then((list) => {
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
      if (get().market.conn === 'recon') devLog?.state('market/poll: conn live');
      scheduleFlashClear(set);
    })
    .catch((e) => {
      devLog?.state('market/pollPrices failed', e);
      failStreak += 1;
      const wasRecon = get().market.conn === 'recon';
      set(
        (s) => ({ market: { ...s.market, conn: failStreak >= 2 ? 'recon' : s.market.conn } }),
        false,
        'market/pollError',
      );
      if (!wasRecon && failStreak >= 2) devLog?.state('market/poll: conn recon (streak ' + failStreak + ')');
    });
},
```

Note: The conn-transition logs from Task 3 that were added to `refresh()` should be moved/replicated here instead, since `pollPrices` now owns the conn transitions during feed ticks. You may leave the ones on `refresh()` too — it's still called from pull-to-refresh and also tracks conn.

3. Update `startFeed` to call `pollPrices` instead of `refresh`:

```typescript
startFeed() {
  unsub?.();
  unsub = api.subscribe(() => {
    const s = get();
    const appActive = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    if (s.market.status === 'ready' && appActive) s.marketActions.pollPrices();
  });
},
```

Note: drop the `!s.market.refreshing` guard since `pollPrices` no longer touches `refreshing`. The two can coexist: a user pull-to-refresh can run in parallel with a background tick.

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="market\.slice\.test" --no-coverage 2>&1 | tail -30
```

Expected: all tests pass, including the new silent-poll and refresh-sets-refreshing tests.

Also verify the existing `'the 5s feed merges price+spark and sets a flash that clears after 750ms'` test still passes — it now exercises `pollPrices` via the feed.

- [ ] **Step 5: Commit**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
git add src/state/slices/market.slice.ts src/state/slices/__tests__/market.slice.test.ts
git commit -m "fix(feed): extract pollPrices; background tick silent (no refreshing spinner)"
```

---

### Task 5: FIX 1E — add browsing flag + useBrowsing hook

**Files:**
- Modify: `src/state/slices/market.slice.ts`
- Modify: `src/state/hooks/use-market.ts`
- Modify: `src/state/slices/__tests__/market.slice.test.ts`
- Modify: `src/state/hooks/__tests__/use-market.test.ts`

**Interfaces:**
- `market.browsing: boolean` — set `true` before `getMarkets` in `browseCategory`, reset to `false` in both `.then` and `.catch`.
- `export const useBrowsing = () => useStore((s) => s.market.browsing);`
- `browsing` is NOT in `partialize` in `store.ts` (verify — it's not there; keep it out).

- [ ] **Step 1: Write the failing tests**

In `src/state/slices/__tests__/market.slice.test.ts`, add:

```typescript
it('browseCategory sets browsing true during fetch and false on success', async () => {
  let resolveMarkets!: (v: import('@/models/domain/instrument').Instrument[]) => void;
  const deferred = new Promise<import('@/models/domain/instrument').Instrument[]>((res) => { resolveMarkets = res; });
  const mockApi = createMockApi();
  mockApi.getMarkets = () => deferred;
  __setMarketApi(mockApi);

  useStore.getState().marketActions.browseCategory('layer1');
  expect(useStore.getState().market.browsing).toBe(true);

  const fromMock = createMockApi();
  fromMock.getMarkets = () => Promise.resolve([]);
  __setMarketApi(fromMock);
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
```

In `src/state/hooks/__tests__/use-market.test.ts`, add an import for `useBrowsing` at the top (with the other hook imports), and add a test:

```typescript
it('useBrowsing reflects the browsing flag', () => {
  const { result, rerender } = renderHook(() => useBrowsing());
  expect(result.current).toBe(false);
  act(() => {
    useStore.setState((s) => ({ market: { ...s.market, browsing: true } }));
  });
  rerender({});
  expect(result.current).toBe(true);
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="(market\.slice\.test|use-market\.test)" --no-coverage 2>&1 | tail -30
```

Expected: FAIL — `market.browsing` doesn't exist yet.

- [ ] **Step 3: Add browsing to MarketSlice and marketInitialState**

In `src/state/slices/market.slice.ts`:

1. Add `browsing: boolean;` to the `MarketSlice['market']` type, after `searching: boolean;`:
```typescript
browsing: boolean;
```

2. Add `browsing: false` to `marketInitialState.market`:
```typescript
browsing: false,
```

3. Update `browseCategory(cat)` to set/clear the flag:

```typescript
browseCategory(cat) {
  const opts = cat === 'all' ? { perPage: 50 } : { category: CATEGORY_SLUGS[cat as keyof typeof CATEGORY_SLUGS] };
  set((s) => ({ market: { ...s.market, browsing: true } }), false, 'market/browsing');
  api
    .getMarkets(opts)
    .then((list) => {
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
```

- [ ] **Step 4: Add useBrowsing to use-market.ts**

In `src/state/hooks/use-market.ts`, add after the `useSearching` export:

```typescript
/** Whether a browseCategory request is in flight. */
export const useBrowsing = (): boolean => useStore((s) => s.market.browsing);
```

- [ ] **Step 5: Add useBrowsing import in the test file**

In `src/state/hooks/__tests__/use-market.test.ts`, add `useBrowsing` to the existing import:

```typescript
import {
  useCategoryIds,
  useSearchResults,
  useSearching,
  useInstruments,
  useBrowsing,
} from '@/state/hooks/use-market';
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx jest --testPathPattern="(market\.slice\.test|use-market\.test)" --no-coverage 2>&1 | tail -30
```

Expected: all tests pass.

- [ ] **Step 7: Verify partialize does NOT include browsing**

Check `src/state/store.ts` lines ~20-26. The `partialize` function only serializes `session`, `watchlist`, `favorites`, `alerts`, `settings` — it never touches `market` at all. `browsing` is safe.

- [ ] **Step 8: Commit**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
git add src/state/slices/market.slice.ts src/state/hooks/use-market.ts src/state/slices/__tests__/market.slice.test.ts src/state/hooks/__tests__/use-market.test.ts
git commit -m "feat(market): add browsing flag to market slice + useBrowsing atomic hook"
```

---

### Task 6: GREEN GATE + report

**Files:**
- Create: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/.git/sdd/fix1-report.md`

- [ ] **Step 1: Run full test suite**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npm test 2>&1 | tail -30
```

Expected: all test suites pass, 0 failures.

- [ ] **Step 2: Run lint**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npm run lint 2>&1 | tail -20
```

Expected: clean (0 errors, 0 warnings).

- [ ] **Step 3: Run tsc**

```bash
cd /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2
npx tsc --noEmit 2>&1 | head -30
```

Expected: clean (0 errors).

- [ ] **Step 4: Write the report**

Create `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/.git/sdd/fix1-report.md` with gate outputs and per-fix summary. Include:

```markdown
# Fix1 Feed-Layer Report

## Sub-fix summary

| Fix | What changed | Tests added |
|-----|-------------|-------------|
| 1A (silent poll) | Extracted `pollPrices()` action; `startFeed` calls `pollPrices` not `refresh`; `refreshing` flag untouched by background tick | 2 (silent poll leaves refreshing=false; refresh sets refreshing=true) |
| 1B (30s cadence) | `POLL_MS = 30_000` exported constant; `subscribe` uses it; mock unchanged | 1 (POLL_MS=30000, fires at 30s) |
| 1C (devLog) | `cgFetch` logs GET + status via `devLog?.net`; feed logs changed count + conn transitions via `devLog?.state` | 0 (logging is __DEV__-gated; no assertion on console) |
| 1D (null-safe) | `CoinMarketDTO.current_price/market_cap/total_volume/circulating_supply: number|null`; `mapMarket` coalesces to 0 | 1 (null inputs → no NaN) |
| 1E (browsing flag) | `market.browsing: boolean` in slice + initialState; `browseCategory` sets/clears it; `useBrowsing` atomic hook | 3 (true during fetch, false on success, false on error) |

## GREEN GATE

[paste npm test output here]
[paste npm run lint output here]
[paste npx tsc --noEmit output here]
```

- [ ] **Step 5: Ensure .git/sdd directory exists and write report**

```bash
mkdir -p /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/.git/sdd
```

Then write the report file with actual gate outputs.
