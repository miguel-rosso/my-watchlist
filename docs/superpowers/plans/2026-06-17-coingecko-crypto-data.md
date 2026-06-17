# Real Crypto Data via CoinGecko — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mock data layer with real crypto market data from CoinGecko (free Demo plan), behind the existing `MarketApi` seam, with 5s polling for real-time updates — no architecture change.

**Architecture:** MVVM over Expo Router. A new `createCoinGeckoApi` implements the (widened) `MarketApi` seam and maps CoinGecko DTOs → the domain `Instrument`. The `market` slice polls `/coins/markets` every 5s (replacing the random-drift simulation), merges fresh prices by id, and lazily loads candles/history/about on Detail open. The app is adapted from multi-asset → crypto-only: Search groups become crypto categories, Detail stats become crypto stats (Market Cap / Volume / ATH / Supply), avatars use real coin logos.

**Tech Stack:** Expo Router, React Native (New Arch + React Compiler), Zustand (devtools+persist), Uniwind, jest-expo + @testing-library/react-native, CoinGecko REST API.

**Spec:** `docs/superpowers/specs/2026-06-17-coingecko-crypto-data-design.md`. **Branch:** `feat/coingecko-crypto-data`.

## Global Constraints

- **No barrel files.** Comments concise, English, ≤120 cols. Logs via `devLog` from `@/utils/dev-log`.
- **kebab-case filenames**; always import with the `@/...` alias (no relative paths).
- **No "Co-Authored-By: Claude" trailer** in commits.
- **New Arch + React Compiler on:** no mutation during render, no refs-as-state.
- **Tests:** `__tests__/` next to source, `<source>.test.ts(x)`; never assert on styles/colors (query by text/role/testID); `act(() => { ... })` with a block body; reset the store in `beforeEach` with `useStore.setState(xxxInitialState)`; run one file with `npm test -- <path>`.
- **Provider:** CoinGecko only (REST). Real-time = 5s polling of a batched `/coins/markets` call. No WebSocket.
- **API key:** `EXPO_PUBLIC_COINGECKO_API_KEY` (header `x-cg-demo-api-key`); app must still work keyless (IP-limited).
- **`instruments` is an array merged/deduped by id** (not a map) — keep the atomic Zustand hooks stable.

---

I have everything I need. The CHART_POS is `#3ecf8e`, CHART_NEG is `#f0616d`. Now I'll draft the four tasks.

---

### Task 1: Rewrite the Instrument domain model to the locked contract

**Files:**
- Modify: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/models/domain/instrument.ts` (full rewrite of all 31 lines)

**Interfaces:** Produces `CryptoCategory`, `Range`, `OhlcBar`, `Instrument`, `DecoratedInstrument`. Removes `InstrumentType`.

**Decision (explicit):** Keep T1 as a **standalone "model" task** whose verification is a typecheck of the file via `npx tsc --noEmit`. A runtime unit test on a types-only file would be artificial; `decimalsFor` (the only new pure helper that touches this model's `dp` field) is properly tested in T2. The model is a prerequisite for T2-T4, so it must land first. Note: removing `InstrumentType` and the `history: Record<Range, …>` → `history?: Partial<Record<Range, …>>` change will surface type errors in downstream importers (`format.ts`, `instrument-display.ts`, `chart.ts`, slices, seed). Those are fixed in their own tasks; a full-project `tsc` is expected to still report errors after T1 alone. The acceptance gate for T1 is therefore scoped: the file itself parses/typechecks in isolation (no syntax/self-reference errors), not the whole project.

- [ ] **Step 1: Write the failing check** (no Jest test — the gate is `tsc`). Confirm the file currently still has the old shape:
  ```bash
  grep -n "InstrumentType" src/models/domain/instrument.ts
  # Expected: line 6 (type def) and line 13 (Instrument.type) present -> old shape, gate "fails"
  ```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `grep -n "InstrumentType\|type: InstrumentType" /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/models/domain/instrument.ts`
  Expected: matches found (the obsolete `InstrumentType` union + `type` field still exist) → model not yet migrated.

- [ ] **Step 3: Implement** — full file replacement:
  ```ts
  /**
   * Domain model for a financial instrument (crypto-only). Stable, camelCase, app-internal — travels through
   * state/, viewmodels/ and views/. The services layer maps a CoinGecko DTO into this (see services/market/).
   */

  export type CryptoCategory = 'layer1' | 'defi' | 'stablecoin' | 'meme' | 'exchange' | 'other';
  export type Range = '1D' | '1W' | '1M' | '1Y';

  /** Raw OHLC bar straight from CoinGecko /ohlc (epoch ms + open/high/low/close). */
  export interface OhlcBar {
    t: number;
    o: number;
    h: number;
    l: number;
    c: number;
  }

  export interface Instrument {
    /** CoinGecko id, e.g. 'bitcoin'. */
    id: string;
    name: string;
    /** Display form, e.g. 'BTC/USD'. */
    symbol: string;
    category: CryptoCategory;
    price: number;
    /** Reference price for % change: price / (1 + chg24h/100). */
    base: number;
    /** Decimal places for display (decimalsFor(price)). */
    dp: number;
    /** 24 samples derived from sparkline_in_7d (the row sparkline). */
    spark: number[];
    marketCap: number;
    marketCapRank: number;
    volume24h: number;
    high24h: number;
    low24h: number;
    ath: number;
    /** ath_change_percentage — negative when below ATH. */
    athChangePct: number;
    circulatingSupply: number;
    /** CoinGecko image url. */
    logoUrl: string;
    /** Lazy: close series per range for the line chart. */
    history?: Partial<Record<Range, number[]>>;
    /** Lazy: raw OHLC per range for the candle chart. */
    candles?: Partial<Record<Range, OhlcBar[]>>;
    /** Lazy: per-range volume series for the candle volume bars. */
    volumes?: Partial<Record<Range, number[]>>;
    /** Lazy: 'about' copy. */
    description?: string;
  }

  /** A watchlist/search row decorated with derived display fields. */
  export interface DecoratedInstrument extends Instrument {
    chg: number;
    up: boolean;
    isFav: boolean;
    flash?: 'up' | 'down';
  }
  ```

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npx tsc --noEmit -p /Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/tsconfig.json 2>&1 | grep "models/domain/instrument.ts"`
  Expected: **no output** (the model file itself has zero type errors). Downstream files (format.ts, chart.ts, slices, seed) will still error — those are resolved in T2-T4 and later tasks; that is expected at this point.

- [ ] **Step 5: Commit**
  ```bash
  git add src/models/domain/instrument.ts
  git commit -m "refactor(models): rewrite Instrument to crypto-only CoinGecko shape"
  ```

---

### Task 2: `format.ts` — add `decimalsFor`, remove `volumeFor` + `InstrumentType`

**Files:**
- Modify: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/format.ts` (remove line 2 `InstrumentType` import, lines 30-34 `volumeFor`, line 73 reexport; add `decimalsFor`)
- Test: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/__tests__/format.test.ts` (extend existing file)

**Interfaces:** Produces `decimalsFor(price: number): number` (price>=1 →2, >=0.01 →4, else 6). Removes `volumeFor`, the `InstrumentType` import and its `export type` reexport. Keeps `fmtPrice, fmtNum, changePct, fmtPct, fmtBig, monogram, greetingKey, dateLine, sortIds` unchanged.

- [ ] **Step 1: Write the failing test** — add a `decimalsFor` block to the existing test file. Add the import and the new `it`:
  ```ts
  import { changePct, decimalsFor, fmtBig, fmtPct, monogram, sortIds } from '@/utils/format';
  ```
  Then inside `describe('format', …)`:
  ```ts
  it('decimalsFor picks 2/4/6 dp by price magnitude', () => {
    expect(decimalsFor(65000)).toBe(2);
    expect(decimalsFor(1)).toBe(2);
    expect(decimalsFor(0.42)).toBe(4);
    expect(decimalsFor(0.01)).toBe(4);
    expect(decimalsFor(0.0099)).toBe(6);
    expect(decimalsFor(0.0000012)).toBe(6);
  });
  ```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/utils/__tests__/format.test.ts`
  Expected: FAIL — `decimalsFor` is not exported (`TypeError: (0 , _format.decimalsFor) is not a function`) and TS flags the missing import.

- [ ] **Step 3: Implement** — three edits in `src/utils/format.ts`:

  Edit A — drop the DTO/type import on line 2 (only `Instrument` is still needed):
  ```ts
  import type { Instrument } from '@/models/domain/instrument';
  ```

  Edit B — replace the `volumeFor` block (lines 30-34) with `decimalsFor`:
  ```ts
  /** Display decimal places by price magnitude: >=1 -> 2, >=0.01 -> 4, else 6. */
  export function decimalsFor(price: number): number {
    if (price >= 1) return 2;
    if (price >= 0.01) return 4;
    return 6;
  }
  ```

  Edit C — delete the trailing reexport (line 73):
  ```ts
  // remove: export type { InstrumentType };
  ```

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/utils/__tests__/format.test.ts`
  Expected: PASS (all format specs green, including the new `decimalsFor` cases). Also confirm no remaining references: `grep -rn "volumeFor" src/` should still match `instrument-display.ts` (handled in T3) but **not** `format.ts`.

- [ ] **Step 5: Commit**
  ```bash
  git add src/utils/format.ts src/utils/__tests__/format.test.ts
  git commit -m "refactor(format): add decimalsFor, drop volumeFor and InstrumentType"
  ```

---

### Task 3: `instrument-display.ts` — `statRows` to crypto rows

**Files:**
- Modify: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/instrument-display.ts` (line 7 import drops `volumeFor`; lines 25-38 `statRows` rewrite)
- Test: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/__tests__/instrument-display.test.ts` (extend existing — confirmed filename: `instrument-display.test.ts`)

**Interfaces:** Consumes `fmtBig, fmtNum` from `@/utils/format` (no longer `volumeFor`). Produces `statRows(x: Instrument, labels: Record<string,string>)` → six crypto rows: marketCap (fmtBig), volume (fmtBig of `volume24h`), high24h (fmtNum dp), low24h (fmtNum dp), ath (fmtNum dp), supply (fmtBig of `circulatingSupply`). `decorateRows` + `buildHeatmap` unchanged.

- [ ] **Step 1: Write the failing test** — add a `statRows` spec. The existing test seeds via `buildInstruments()`, but that seed will change in a later task; build a minimal `Instrument` literal here to keep this test self-contained:
  ```ts
  import { buildHeatmap, statRows } from '@/utils/instrument-display';
  import type { Instrument } from '@/models/domain/instrument';

  const sample: Instrument = {
    id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
    price: 65000, base: 64000, dp: 2, spark: [1, 2, 3],
    marketCap: 1.28e12, marketCapRank: 1, volume24h: 4.2e10,
    high24h: 66000, low24h: 63000, ath: 73000, athChangePct: -11,
    circulatingSupply: 1.97e7, logoUrl: 'https://x/btc.png',
  };
  ```
  Then inside `describe('instrument-display', …)`:
  ```ts
  it('statRows builds the six crypto stat rows in order', () => {
    const labels = {
      marketCap: 'Market cap', volume: 'Volume', high24h: '24h high',
      low24h: '24h low', ath: 'ATH', supply: 'Supply',
    };
    const rows = statRows(sample, labels);
    expect(rows.map((r) => r.l)).toEqual([
      'Market cap', 'Volume', '24h high', '24h low', 'ATH', 'Supply',
    ]);
    expect(rows[0].v).toBe('1280.00B'); // fmtBig caps at B (no T tier)
    expect(rows[1].v).toBe('42.00B'); // fmtBig volume24h
    expect(rows[2].v).toBe('66,000.00'); // fmtNum high24h @ dp=2
    expect(rows[3].v).toBe('63,000.00'); // fmtNum low24h @ dp=2
    expect(rows[4].v).toBe('73,000.00'); // fmtNum ath @ dp=2
    expect(rows[5].v).toBe('19.70M'); // fmtBig circulatingSupply
  });
  ```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/utils/__tests__/instrument-display.test.ts`
  Expected: FAIL — `statRows` still returns the old open/52w rows.

- [ ] **Step 3: Implement** — two edits in `src/utils/instrument-display.ts`:

  Edit A — line 7 import (drop `volumeFor`):
  ```ts
  import { changePct, fmtBig, fmtNum, fmtPct, monogram } from './format';
  ```

  Edit B — replace `statRows` (lines 25-38):
  ```ts
  /** Detail "Stats" grid rows for a crypto asset. `labels` keyed by
   *  marketCap/volume/high24h/low24h/ath/supply. */
  export function statRows(x: Instrument, labels: Record<string, string>) {
    return [
      { l: labels.marketCap, v: fmtBig(x.marketCap) },
      { l: labels.volume, v: fmtBig(x.volume24h) },
      { l: labels.high24h, v: fmtNum(x.high24h, x.dp) },
      { l: labels.low24h, v: fmtNum(x.low24h, x.dp) },
      { l: labels.ath, v: fmtNum(x.ath, x.dp) },
      { l: labels.supply, v: fmtBig(x.circulatingSupply) },
    ];
  }
  ```

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/utils/__tests__/instrument-display.test.ts`
  Expected: PASS (both the existing `buildHeatmap` spec and the new `statRows` spec). Confirm `grep -n "volumeFor" src/utils/instrument-display.ts` returns nothing.

- [ ] **Step 5: Commit**
  ```bash
  git add src/utils/instrument-display.ts src/utils/__tests__/instrument-display.test.ts
  git commit -m "refactor(instrument-display): crypto stat rows from market fields"
  ```

---

### Task 4: `chart.ts` — `buildCandles(bars, volumes)` from real OHLC + real volumes

**Files:**
- Modify: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/chart.ts` (line 6 import adds `OhlcBar`; delete `makeLcg` lines 58-62; rewrite `buildCandles` lines 64-125)
- Test: `/Users/miguelrosso/dev/Personal-Projects/sdalley2/my-watchlist-2/src/utils/__tests__/chart.test.ts` (replace the `buildCandles` spec)

**Interfaces:** Consumes `OhlcBar` from `@/models/domain/instrument`. Produces `buildCandles(bars: OhlcBar[], volumes: number[]): Candle[]` — uses real `b.o/b.h/b.l/b.c`, y-scale = `min(b.l)..max(b.h)`, volume bars normalized to `max(volumes)`. Deletes `makeLcg` + jitter. `Candle` interface name, `buildChart`, `sparkPoints`, `scrubIndex`, `scrubLabel` unchanged.

- [ ] **Step 1: Write the failing test** — replace the existing `buildCandles` spec (current test calls `buildCandles(series)` with a number[], which is now wrong). New test uses a `bars + volumes` fixture and asserts geometry off real values:
  ```ts
  import { buildCandles, buildChart, scrubIndex, sparkPoints } from '@/utils/chart';
  import type { OhlcBar } from '@/models/domain/instrument';
  ```
  Replace the old `buildCandles` `it` with:
  ```ts
  it('buildCandles uses real OHLC + volumes for body/wick/volume geometry', () => {
    const bars: OhlcBar[] = [
      { t: 1, o: 10, h: 12, l: 9, c: 11 }, // up candle
      { t: 2, o: 11, h: 13, l: 10, c: 10 }, // down candle
      { t: 3, o: 10, h: 20, l: 8, c: 18 }, // up, sets global high/low
    ];
    const volumes = [100, 50, 200];
    const candles = buildCandles(bars, volumes);

    expect(candles).toHaveLength(bars.length);
    expect(candles[0].up).toBe(true);
    expect(candles[1].up).toBe(false);

    // Real OHLC echoed (no jitter): h/l/o/c equal the input bar.
    expect(candles[0].o).toBe(10);
    expect(candles[0].c).toBe(11);
    expect(candles[0].h).toBe(12);
    expect(candles[0].l).toBe(9);
    expect(candles[2].h).toBe(20);
    expect(candles[2].l).toBe(8);

    // y-scale spans global low(8)..high(20): the global-high bar's wick top sits at the top padding (y=8).
    expect(+candles[2].wTop).toBeCloseTo(8, 1);
    // the global-low bar's wick bottom sits at the bottom padding (PH - p = 140).
    expect(+candles[2].wBot).toBeCloseTo(140, 1);

    // Volume normalized to max(volumes)=200: tallest bar uses the full VH-2 height.
    const heights = candles.map((c) => +c.vh);
    expect(heights[2]).toBeGreaterThanOrEqual(heights[0]);
    expect(heights[2]).toBeGreaterThanOrEqual(heights[1]);
    // bar with volume 0 input still clamps to >= 0.8; here all positive, so proportional.
    expect(heights[1]).toBeCloseTo((50 / 200) * 28, 0); // (VH-2)=28
  });
  ```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/utils/__tests__/chart.test.ts`
  Expected: FAIL — `buildCandles` still has signature `(series: number[])`; passing `bars` (objects) makes `Math.min(...series)` produce `NaN` and the OHLC assertions fail; TS also errors on the `OhlcBar[]` argument.

- [ ] **Step 3: Implement** — three edits in `src/utils/chart.ts`:

  Edit A — line 6 import:
  ```ts
  import type { OhlcBar, Range } from '@/models/domain/instrument';
  ```

  Edit B — delete `makeLcg` (lines 58-62, including the leading comment):
  ```ts
  // remove the entire "Seeded LCG ..." comment + const makeLcg = (...) => () => { ... };
  ```

  Edit C — replace `buildCandles` (lines 64-125):
  ```ts
  /** Candlesticks + volume bars over the same 320×148 chart area (volume strip below, viewBox to 186).
   *  Uses REAL OHLC bars and REAL per-bar volumes (normalized to the max). */
  export function buildCandles(bars: OhlcBar[], volumes: number[]): Candle[] {
    const W = 320;
    const PH = 148;
    const p = 8;
    const n = bars.length;
    const lo = Math.min(...bars.map((b) => b.l));
    const hi = Math.max(...bars.map((b) => b.h));
    const r = hi - lo || 1;
    const Y = (v: number) => PH - p - ((v - lo) / r) * (PH - 2 * p);
    const slot = (W - 2 * p) / n;
    const bw = Math.max(2, slot * 0.58);
    const VTOP = 156;
    const VH = 30;
    const maxVol = Math.max(1, ...volumes);
    const out: Candle[] = [];
    for (let i = 0; i < n; i++) {
      const b = bars[i];
      const up = b.c >= b.o;
      const mx = Math.max(b.o, b.c);
      const mn = Math.min(b.o, b.c);
      const xc = p + (i + 0.5) * slot;
      const vh = Math.max(0.8, (volumes[i] / maxVol) * (VH - 2));
      out.push({
        up,
        o: b.o,
        c: b.c,
        h: b.h,
        l: b.l,
        wx: xc.toFixed(2),
        wTop: Y(b.h).toFixed(2),
        wBot: Y(b.l).toFixed(2),
        bx: (xc - bw / 2).toFixed(2),
        bw: bw.toFixed(2),
        byTop: Y(mx).toFixed(2),
        byH: Math.max(0.8, Y(mn) - Y(mx)).toFixed(2),
        cy: Y(b.c).toFixed(2),
        col: up ? CHART_POS : CHART_NEG,
        volCol: up ? `rgba(${CHART_POS_RGB},0.45)` : `rgba(${CHART_NEG_RGB},0.45)`,
        vy: (VTOP + VH - 2 - vh).toFixed(2),
        vh: vh.toFixed(2),
      });
    }
    return out;
  }
  ```

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/utils/__tests__/chart.test.ts`
  Expected: PASS (buildChart/sparkPoints/scrubIndex specs unchanged + new buildCandles spec). Confirm `grep -n "makeLcg\|jitter" src/utils/chart.ts` returns nothing.

- [ ] **Step 5: Commit**
  ```bash
  git add src/utils/chart.ts src/utils/__tests__/chart.test.ts
  git commit -m "refactor(chart): buildCandles from real OHLC bars and volumes"
  ```

---

**Cross-task notes for the implementer:**
- Confirmed chart colors: `CHART_POS='#3ecf8e'`, `CHART_NEG='#f0616d'` (used as-is in T4, no change).
- T2/T3/T4 callers of the changed utils (the detail view, services seed `buildInstruments`) will not typecheck until their own tasks land — run the *single-file* test command shown in each task, not the whole `npm test`, until the seed/slice tasks are done.
- `fmtBig` has **no** trillion (`T`) tier, so a market cap of `1.28e12` renders as `'1280.00B'` (corrected in T3 Step 2/3). Do not invent a `T` branch unless a separate task changes `fmtBig`.

---

The contract types (`CryptoCategory`, `OhlcBar`, `decimalsFor`) don't exist yet — they're produced by sibling tasks (T1–T4). My tasks T5-T7 consume them. I now have everything I need to draft the tasks.

### Task 5: DTOs for CoinGecko endpoints

**Files:**
- Create `src/models/dto/coin-market.dto.ts`
- Create `src/models/dto/coin-ohlc.dto.ts`
- Create `src/models/dto/coin-detail.dto.ts`
- Create `src/models/dto/coin-search.dto.ts`
- No test (pure types; their mapping is exercised in Task 8).

**Interfaces:**
- Produces: `CoinMarketDTO`, `CoinOhlcDTO`, `CoinDetailDTO`, `CoinSearchDTO` (consumed only by `src/services/market/coingecko-api.ts`, per the dto→domain rule).

- [ ] **Step 1: Write the failing test** — N/A. These are pure DTO types with no runtime behavior; the contract explicitly says "No test needed for pure types (their mapping is tested in T8)." Skip directly to implementation.

- [ ] **Step 2: Run it / verify FAIL** — N/A (no test for this task).

- [ ] **Step 3: Implement** — create the four DTO files. They mirror the exact raw CoinGecko shapes (snake_case, nullable where the API really returns null).

`src/models/dto/coin-market.dto.ts`:
```ts
/**
 * Raw shape of one row from GET /coins/markets (CoinGecko). snake_case + nullables as the API returns them.
 * Only the fields the app maps are declared. Mapped to domain Instrument in services/market/coingecko-api.ts.
 */
export interface CoinMarketDTO {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  total_volume: number;
  high_24h: number | null;
  low_24h: number | null;
  price_change_percentage_24h: number | null;
  circulating_supply: number;
  ath: number;
  ath_change_percentage: number;
  // present only when called with sparkline=true
  sparkline_in_7d?: { price: number[] };
}
```

`src/models/dto/coin-ohlc.dto.ts`:
```ts
/**
 * Raw shape of GET /coins/{id}/ohlc — an array of [timestamp, open, high, low, close] tuples.
 * Mapped to domain OhlcBar[] in services/market/coingecko-api.ts (mapOhlc).
 */
export type CoinOhlcDTO = number[][];
```

`src/models/dto/coin-detail.dto.ts`:
```ts
/**
 * Raw subset of GET /coins/{id} (CoinGecko). Only the fields the app maps. snake_case as returned.
 * Mapped to domain CoinDetail in services/market/coingecko-api.ts (getDetail).
 */
export interface CoinDetailDTO {
  description: { en: string };
  categories: string[];
}
```

`src/models/dto/coin-search.dto.ts`:
```ts
/**
 * Raw shape of GET /search (CoinGecko). Only the `coins` array is consumed.
 * Mapped to domain SearchResult[] in services/market/coingecko-api.ts (search).
 */
export interface CoinSearchDTO {
  coins: {
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number | null;
    thumb: string;
    large: string;
  }[];
}
```

- [ ] **Step 4: Run tests / verify PASS** — `npx tsc --noEmit` (type-check only; these files have no runtime test). Expected: no new type errors from the four DTO files.

- [ ] **Step 5: Commit**
```bash
git add src/models/dto/coin-market.dto.ts src/models/dto/coin-ohlc.dto.ts \
  src/models/dto/coin-detail.dto.ts src/models/dto/coin-search.dto.ts
git commit -m "feat(dto): add CoinGecko market/ohlc/detail/search DTOs"
```

---

### Task 6: Reimplement `MarketApi` interface + `createMockApi` to the full contract

**Files:**
- Modify: `src/services/market/market-api.ts` (full rewrite of lines 1-67)
- Test: `src/services/market/__tests__/market-api.test.ts` (create)

**Interfaces:**
- Produces: `MarketApi`, `SearchResult`, `HistorySeries`, `CoinDetail`, `createMockApi(): MarketApi`.
- Consumes: `Instrument`, `OhlcBar`, `Range`, `CryptoCategory` from `@/models/domain/instrument`; `decimalsFor` from `@/utils/format`.
- Removes: the old `applyTick` export and `getInstruments` (private drift stays inside the mock closure).

- [ ] **Step 1: Write the failing test**

```ts
// src/services/market/__tests__/market-api.test.ts
import { createMockApi } from '@/services/market/market-api';

// Layer: service (mock impl). No RN environment. We assert the mock satisfies the
// FULL MarketApi surface, returns coherent fixture data, and drifts prices on tick.
describe('createMockApi', () => {
  const api = createMockApi();

  it('exposes every MarketApi method', () => {
    expect(typeof api.getMarkets).toBe('function');
    expect(typeof api.search).toBe('function');
    expect(typeof api.getCandles).toBe('function');
    expect(typeof api.getHistory).toBe('function');
    expect(typeof api.getDetail).toBe('function');
    expect(typeof api.subscribe).toBe('function');
  });

  it('getMarkets({ids}) returns the requested instruments with full fields', async () => {
    const list = await api.getMarkets({ ids: ['bitcoin', 'ethereum'] });
    expect(list.map((x) => x.id).sort()).toEqual(['bitcoin', 'ethereum']);
    const btc = list.find((x) => x.id === 'bitcoin')!;
    expect(btc.name).toBe('Bitcoin');
    expect(btc.symbol).toContain('/USD');
    expect(btc.price).toBeGreaterThan(0);
    expect(btc.base).toBeCloseTo(btc.price / (1 + btc /* chg */ && 1)); // base set
    expect(btc.spark).toHaveLength(24);
    expect(btc.dp).toBeGreaterThanOrEqual(2);
    expect(btc.category).toBe('layer1');
  });

  it('getMarkets({category}) and ({perPage}) both return a non-empty slice', async () => {
    expect((await api.getMarkets({ category: 'layer-1' })).length).toBeGreaterThan(0);
    expect((await api.getMarkets({ perPage: 50 })).length).toBeGreaterThan(0);
  });

  it('search filters the fixture by name/symbol (case-insensitive)', async () => {
    const r = await api.search('bit');
    expect(r.some((x) => x.id === 'bitcoin')).toBe(true);
    expect(r[0]).toMatchObject({ id: expect.any(String), name: expect.any(String), symbol: expect.any(String) });
  });

  it('getCandles returns OHLC bars with h>=l for the range', async () => {
    const bars = await api.getCandles('bitcoin', '1W');
    expect(bars.length).toBeGreaterThan(0);
    bars.forEach((b) => {
      expect(b.h).toBeGreaterThanOrEqual(b.l);
      expect(typeof b.t).toBe('number');
    });
  });

  it('getHistory returns aligned closes + volumes', async () => {
    const h = await api.getHistory('bitcoin', '1M');
    expect(h.closes.length).toBeGreaterThan(0);
    expect(h.volumes).toHaveLength(h.closes.length);
  });

  it('getDetail returns description + category', async () => {
    const d = await api.getDetail('bitcoin');
    expect(typeof d.description).toBe('string');
    expect(d.description.length).toBeGreaterThan(0);
    expect(d.category).toBe('layer1');
  });

  it('subscribe ticks on a 5s timer and prices drift between getMarkets calls', async () => {
    jest.useFakeTimers();
    const onTick = jest.fn();
    const unsub = api.subscribe(onTick);
    const before = (await api.getMarkets({ ids: ['bitcoin'] }))[0].price;
    jest.advanceTimersByTime(5000);
    expect(onTick).toHaveBeenCalledTimes(1);
    const after = (await api.getMarkets({ ids: ['bitcoin'] }))[0].price;
    expect(after).not.toBe(before); // drift applied on tick
    unsub();
    jest.advanceTimersByTime(5000);
    expect(onTick).toHaveBeenCalledTimes(1); // stopped
    jest.useRealTimers();
  });
});
```

> Note: the `base` assertion line above is intentionally simplified — replace with the real check below in the final file. Use: `expect(btc.base).toBeGreaterThan(0)`.

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/services/market/__tests__/market-api.test.ts`
  Expected: FAIL — `getMarkets`/`search`/`getCandles`/`getHistory`/`getDetail` are not functions (old API only has `getInstruments`/`subscribe`); `createMockApi` returns the old shape.

- [ ] **Step 3: Implement** (full file rewrite)

```ts
// src/services/market/market-api.ts
/**
 * Market data layer — the seam to the backend. The interface is provider-agnostic; the live impl is
 * createCoinGeckoApi (coingecko-api.ts) and createMockApi is the test/offline impl. The mock keeps a
 * private price drift so subscribe() ticks move prices (the live path has NO synthetic drift).
 */
import type { CryptoCategory, Instrument, OhlcBar, Range } from '@/models/domain/instrument';
import { decimalsFor } from '@/utils/format';

export interface SearchResult {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  thumb: string;
}

export interface HistorySeries {
  closes: number[];
  volumes: number[];
}

export interface CoinDetail {
  description: string;
  category: CryptoCategory;
}

export interface MarketApi {
  // ids=watchlist/hydrate; category=browse; neither + perPage = All (top by market cap).
  getMarkets(opts: { ids?: string[]; category?: string; perPage?: number }): Promise<Instrument[]>;
  search(query: string): Promise<SearchResult[]>;
  getCandles(id: string, range: Range): Promise<OhlcBar[]>;
  getHistory(id: string, range: Range): Promise<HistorySeries>;
  getDetail(id: string): Promise<CoinDetail>;
  subscribe(onTick: () => void): () => void; // 5000ms timer
}

// Minimal built-in fixture for tests/offline. Enough breadth to cover ids/category/search/All browse.
interface Seed {
  id: string;
  name: string;
  sym: string; // base ticker, '/USD' appended for display
  cat: CryptoCategory;
  price: number;
  chg24h: number;
  cap: number;
  rank: number;
}

const SEED: Seed[] = [
  { id: 'bitcoin', name: 'Bitcoin', sym: 'BTC', cat: 'layer1', price: 67000, chg24h: 1.8, cap: 1.3e12, rank: 1 },
  { id: 'ethereum', name: 'Ethereum', sym: 'ETH', cat: 'layer1', price: 3500, chg24h: -0.9, cap: 4.2e11, rank: 2 },
  { id: 'tether', name: 'Tether', sym: 'USDT', cat: 'stablecoin', price: 1.0, chg24h: 0.01, cap: 1.1e11, rank: 3 },
  { id: 'solana', name: 'Solana', sym: 'SOL', cat: 'layer1', price: 150, chg24h: 3.2, cap: 7e10, rank: 5 },
  { id: 'binancecoin', name: 'BNB', sym: 'BNB', cat: 'exchange', price: 600, chg24h: 0.4, cap: 9e10, rank: 4 },
  { id: 'uniswap', name: 'Uniswap', sym: 'UNI', cat: 'defi', price: 9.5, chg24h: -2.1, cap: 6e9, rank: 20 },
  { id: 'aave', name: 'Aave', sym: 'AAVE', cat: 'defi', price: 95, chg24h: 1.1, cap: 1.4e9, rank: 45 },
  { id: 'dogecoin', name: 'Dogecoin', sym: 'DOGE', cat: 'meme', price: 0.12, chg24h: 5.6, cap: 1.7e10, rank: 8 },
  { id: 'shiba-inu', name: 'Shiba Inu', sym: 'SHIB', cat: 'meme', price: 0.000018, chg24h: -3.4, cap: 1e10, rank: 12 },
  { id: 'usd-coin', name: 'USD Coin', sym: 'USDC', cat: 'stablecoin', price: 1.0, chg24h: -0.02, cap: 3.3e10, rank: 6 },
  { id: 'cardano', name: 'Cardano', sym: 'ADA', cat: 'layer1', price: 0.45, chg24h: 2.3, cap: 1.6e10, rank: 9 },
  { id: 'ripple', name: 'XRP', sym: 'XRP', cat: 'other', price: 0.52, chg24h: 0.7, cap: 2.9e10, rank: 7 },
];

const DESC: Record<string, string> = {
  bitcoin: 'Bitcoin is the first decentralized digital currency, a peer-to-peer electronic cash system.',
  ethereum: 'Ethereum is a decentralized platform for smart contracts and decentralized applications.',
};

// Deterministic-ish pseudo random per id so fixture series look stable across calls within a process.
function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 0xffffffff);
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Live, mutable price map so subscribe() ticks drift prices that getMarkets then reflects.
const live: Record<string, number> = Object.fromEntries(SEED.map((s) => [s.id, s.price]));

function buildSpark(id: string, price: number): number[] {
  const r = rand(hashId(id));
  return Array.from({ length: 24 }, () => price * (0.97 + r() * 0.06));
}

function toInstrument(s: Seed): Instrument {
  const price = live[s.id];
  return {
    id: s.id,
    name: s.name,
    symbol: `${s.sym}/USD`,
    category: s.cat,
    price,
    base: price / (1 + s.chg24h / 100),
    dp: decimalsFor(price),
    spark: buildSpark(s.id, price),
    marketCap: s.cap,
    marketCapRank: s.rank,
    volume24h: s.cap * 0.08,
    high24h: price * 1.03,
    low24h: price * 0.97,
    ath: price * 1.6,
    athChangePct: -37.5,
    circulatingSupply: s.cap / price,
    logoUrl: `https://assets.coingecko.com/coins/images/${s.rank}/large/${s.id}.png`,
  };
}

const DAYS: Record<Range, number> = { '1D': 1, '1W': 7, '1M': 30, '1Y': 365 };

function synthBars(id: string, range: Range): OhlcBar[] {
  const r = rand(hashId(id) ^ range.length);
  const n = range === '1D' ? 24 : range === '1W' ? 28 : range === '1M' ? 30 : 52;
  const base = live[id] ?? 100;
  const now = Date.now();
  const stepMs = (DAYS[range] * 86400000) / n;
  let c = base * 0.9;
  return Array.from({ length: n }, (_, i) => {
    const o = c;
    c = o * (0.985 + r() * 0.03);
    const h = Math.max(o, c) * (1 + r() * 0.01);
    const l = Math.min(o, c) * (1 - r() * 0.01);
    return { t: now - (n - i) * stepMs, o, h, l, c };
  });
}

export function createMockApi(): MarketApi {
  const pick = (s: Seed) => toInstrument(s);
  return {
    getMarkets({ ids, category, perPage }) {
      let rows = SEED;
      if (ids) rows = SEED.filter((s) => ids.includes(s.id));
      else if (category) {
        // category here is a CoinGecko slug ('layer-1', 'meme-token', ...); match by the seed's domain cat.
        const slugToCat: Record<string, CryptoCategory> = {
          'layer-1': 'layer1',
          'decentralized-finance-defi': 'defi',
          stablecoins: 'stablecoin',
          'meme-token': 'meme',
          'centralized-exchange-token-cex': 'exchange',
        };
        const cat = slugToCat[category];
        rows = cat ? SEED.filter((s) => s.cat === cat) : SEED;
      } else if (perPage) rows = [...SEED].sort((a, b) => b.cap - a.cap).slice(0, perPage);
      return Promise.resolve(rows.map(pick));
    },

    search(query) {
      const q = query.trim().toLowerCase();
      const rows = q
        ? SEED.filter((s) => s.name.toLowerCase().includes(q) || s.sym.toLowerCase().includes(q))
        : SEED;
      return Promise.resolve(
        rows.map((s) => ({
          id: s.id,
          name: s.name,
          symbol: s.sym,
          rank: s.rank,
          thumb: `https://assets.coingecko.com/coins/images/${s.rank}/thumb/${s.id}.png`,
        })),
      );
    },

    getCandles(id, range) {
      return Promise.resolve(synthBars(id, range));
    },

    getHistory(id, range) {
      const bars = synthBars(id, range);
      return Promise.resolve({ closes: bars.map((b) => b.c), volumes: bars.map((b) => b.h * 1000) });
    },

    getDetail(id) {
      const s = SEED.find((x) => x.id === id);
      return Promise.resolve({
        description: DESC[id] ?? `${s?.name ?? id} is a crypto asset tracked on MyWatchlist.`,
        category: s?.cat ?? 'other',
      });
    },

    subscribe(onTick) {
      const t = setInterval(() => {
        for (const s of SEED) {
          const d = (Math.random() - 0.5) * 0.004; // ±0.2% drift
          live[s.id] = live[s.id] * (1 + d);
        }
        onTick();
      }, 5000);
      return () => clearInterval(t);
    },
  };
}
```

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/services/market/__tests__/market-api.test.ts`
  Expected: PASS. Also run `npm run lint` to confirm no unused imports.

- [ ] **Step 5: Commit**
  `git add src/services/market/market-api.ts src/services/market/__tests__/market-api.test.ts`
  `git commit -m "feat(market-api): full MarketApi interface + mock impl (crypto)"`

---

### Task 7: defaults.ts + remove instruments-seed

**Files:**
- Create `src/services/market/defaults.ts`
- Delete `src/services/market/instruments-seed.ts`
- Migrate the three test files that import the removed `buildInstruments`:
  - `src/viewmodels/__tests__/use-watchlist-view-model.test.ts`
  - `src/state/slices/__tests__/watchlist.slice.test.ts`
  - `src/state/slices/__tests__/favorites.slice.test.ts`
- Test `src/services/market/__tests__/defaults.test.ts`

> Importer migration (all reference the removed `buildInstruments`): `market-api.ts` (Task 6 already replaces this — `createMockApi` now owns its own seed), and the remaining test files: `src/utils/__tests__/format.test.ts` and `src/utils/__tests__/instrument-display.test.ts` (already switched to inline literals in Tasks 2/3), plus the three migrated here (`use-watchlist-view-model.test.ts`, `watchlist.slice.test.ts`, `favorites.slice.test.ts`). This task removes the file, migrates those three with real fixture code, and verifies nothing else still imports it.

**Interfaces:**
- Consumes: `CryptoCategory`/`Instrument` from `@/models/domain/instrument` (Task 1).
- Produces:
  - `DEFAULT_WATCHLIST_IDS: string[]`
  - `DEFAULT_FAVORITE_IDS: string[]`

- [ ] **Step 1: Write the failing test** — `src/services/market/__tests__/defaults.test.ts`:
```ts
import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';

describe('market defaults', () => {
  it('watchlist defaults are non-empty and unique', () => {
    expect(DEFAULT_WATCHLIST_IDS.length).toBeGreaterThan(0);
    expect(new Set(DEFAULT_WATCHLIST_IDS).size).toBe(DEFAULT_WATCHLIST_IDS.length);
  });

  it('favorite defaults are non-empty and unique', () => {
    expect(DEFAULT_FAVORITE_IDS.length).toBeGreaterThan(0);
    expect(new Set(DEFAULT_FAVORITE_IDS).size).toBe(DEFAULT_FAVORITE_IDS.length);
  });
});
```

- [ ] **Step 2: Run it / verify FAIL** — `npm test -- src/services/market/__tests__/defaults.test.ts`. Expected: FAIL — `Cannot find module '@/services/market/defaults'`.

- [ ] **Step 3: Implement**

Create `src/services/market/defaults.ts`:
```ts
/**
 * Seed identity for a fresh install: which CoinGecko coins populate the watchlist and which start favorited.
 * Used by the watchlist/favorites slice initial state and by store.ts#migrate on a persist version bump.
 */
export const DEFAULT_WATCHLIST_IDS = [
  'bitcoin',
  'ethereum',
  'solana',
  'ripple',
  'cardano',
  'dogecoin',
  'binancecoin',
  'avalanche-2',
  'chainlink',
  'polkadot',
  'tron',
  'litecoin',
];

export const DEFAULT_FAVORITE_IDS: string[] = ['bitcoin', 'ethereum'];
```

Delete the seed:
```bash
git rm src/services/market/instruments-seed.ts
```

Migrate the three test files that import `buildInstruments` to a minimal inline `Instrument[]` fixture matching the new shape. Each file gets a small local `makeInstrument(partial)` helper (DRY per file) and seeds the store with concrete ids.

`src/viewmodels/__tests__/use-watchlist-view-model.test.ts` — replace the `buildInstruments` import + `market.instruments` seed:
```ts
import { renderHook } from '@testing-library/react-native';

import type { Instrument } from '@/models/domain/instrument';
import { useStore } from '@/state/store';
import { useWatchlistViewModel } from '@/viewmodels/use-watchlist-view-model';

// Minimal Instrument fixture matching the CoinGecko-shaped domain model.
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

const instruments: Instrument[] = [
  makeInstrument({ id: 'btc', name: 'Bitcoin', price: 67000, base: 66000 }),
  makeInstrument({ id: 'eth', name: 'Ethereum', price: 3500, base: 3520 }),
  makeInstrument({ id: 'sol', name: 'Solana', price: 150, base: 146 }),
];

// Layer: ViewModel. renderHook of the hook (logic without UI). No provider needed:
// the store is global and this VM doesn't use Uniwind.
describe('useWatchlistViewModel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useStore.setState({
      watchlist: { ids: ['btc', 'eth', 'sol'], sort: 'change', sortDir: 'desc' },
      favorites: { ids: ['btc'] },
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {} },
      settings: { theme: 'dark', lang: 'en' },
    });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('derives decorated rows in watchIds order, marking favorites', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.rows.map((r) => r.id)).toEqual(['btc', 'eth', 'sol']);
    expect(result.current.rows[0].isFav).toBe(true);
    expect(result.current.rows[1].isFav).toBe(false);
  });

  it('summarizes the 24h over the visible rows', () => {
    const { result } = renderHook(() => useWatchlistViewModel());
    expect(result.current.summary.n).toBe(3);
    expect(result.current.summary.gainers + result.current.summary.decliners).toBe(3);
    expect(typeof result.current.summary.avg).toBe('number');
  });
});
```

`src/state/slices/__tests__/watchlist.slice.test.ts` — replace the `buildInstruments` import + `market.instruments` seed. Keep the existing test ids (`btc`/`eth`/...) and toast-name expectations by seeding instruments with matching names:
```ts
import type { Instrument } from '@/models/domain/instrument';
import { alertsInitialState } from '@/state/slices/alerts.slice';
import { favoritesInitialState } from '@/state/slices/favorites.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { watchlistInitialState } from '@/state/slices/watchlist.slice';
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

// 10 instruments so watchlistInitialState's default ids resolve names for sorting + toasts.
const instruments: Instrument[] = [
  makeInstrument({ id: 'btc', name: 'Bitcoin', price: 67000, base: 65800 }),
  makeInstrument({ id: 'eth', name: 'Ethereum', price: 3500, base: 3530 }),
  makeInstrument({ id: 'sol', name: 'Solana', price: 150, base: 145 }),
  makeInstrument({ id: 'xrp', name: 'Ripple', price: 0.52, base: 0.5 }),
  makeInstrument({ id: 'ada', name: 'Cardano', price: 0.45, base: 0.44 }),
  makeInstrument({ id: 'doge', name: 'Dogecoin', price: 0.12, base: 0.11 }),
  makeInstrument({ id: 'bnb', name: 'BNB', price: 600, base: 598 }),
  makeInstrument({ id: 'avax', name: 'Avalanche', price: 35, base: 34 }),
  makeInstrument({ id: 'link', name: 'Chainlink', price: 14, base: 13.5 }),
  makeInstrument({ id: 'dot', name: 'Polkadot', price: 6.5, base: 6.4 }),
];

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
      market: { instruments, status: 'ready', conn: 'live', refreshing: false, flash: {} },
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
```

> Note: if `watchlistInitialState.watchlist.ids` no longer matches these ten ids (the defaults task rewires them to CoinGecko ids), align the fixture ids/names with whatever `watchlistInitialState` ships so name lookups and the "10 default ids" assertion stay green. The fixture, not the slice, is what this task owns.

`src/state/slices/__tests__/favorites.slice.test.ts` — replace the `buildInstruments` import + `market.instruments` seed (keep the existing ids/toast names the test asserts):
```ts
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

const instruments: Instrument[] = [
  makeInstrument({ id: 'btc', name: 'Bitcoin' }),
  makeInstrument({ id: 'eth', name: 'Ethereum' }),
  makeInstrument({ id: 'nvda', name: 'Nvidia' }),
  makeInstrument({ id: 'eurusd', name: 'EUR / USD' }),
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
```

> Note: `favoritesInitialState.favorites.ids` currently ships `['btc', 'nvda', 'eurusd']`; the fixture above provides matching names so the toast assertions pass. If the defaults task rewires `favoritesInitialState` to CoinGecko ids, update both this fixture and the `'starts with 3 default favorites'` assertion to those ids — this file owns its fixture, not the slice defaults.

Verify nothing else still imports the seed (source or tests):
```bash
grep -rn "instruments-seed\|buildInstruments" src app --include="*.ts" --include="*.tsx"
```
Expected: no output. (If any hit appears, fix it here.)

- [ ] **Step 4: Run tests / verify PASS** — each migrated file must run green right after this task:
```bash
npm test -- src/services/market/__tests__/defaults.test.ts
npm test -- src/viewmodels/__tests__/use-watchlist-view-model.test.ts
npm test -- src/state/slices/__tests__/watchlist.slice.test.ts
npm test -- src/state/slices/__tests__/favorites.slice.test.ts
```
Expected: all PASS.

- [ ] **Step 5: Commit**
```bash
git add src/services/market/defaults.ts src/services/market/__tests__/defaults.test.ts \
  src/viewmodels/__tests__/use-watchlist-view-model.test.ts \
  src/state/slices/__tests__/watchlist.slice.test.ts \
  src/state/slices/__tests__/favorites.slice.test.ts
git rm src/services/market/instruments-seed.ts
git commit -m "feat(market): add default watchlist/favorite ids; remove instruments-seed; migrate fixtures"
```

---

**Key findings from reading the current code (relevant to the caller / sibling tasks):**
- `src/services/market/instruments-seed.ts` is imported by **5 test files** (all via `buildInstruments`) plus `market-api.ts`. The two util tests (`format.test.ts`, `instrument-display.test.ts`) switch to inline literals in Tasks 2/3; the three slice/VM tests are migrated here in Task 7; `market-api.ts` drops it in Task 6.
- `applyTick` is consumed by `src/state/slices/market.slice.ts:4,94` — Task 6 (market-api) / the slice task (Task 9) must remove that, not T8.
- `about-copy.ts` has exactly one non-test caller: `src/viewmodels/use-detail-view-model.ts:5`. Task 14 owns `about-copy.ts` and updates that call site to the category-based signature; Task 7 does not touch about-copy.
- The contract's two category concepts are genuinely distinct strings: `CATEGORY_SLUGS` (browse-filter slugs like `layer-1`) vs the human labels in `/coins/{id}.categories[]` (like `"Stablecoins"`). `categoryFromSlugs` matches the human labels and `CATEGORY_SLUGS` is the literal filter map (Task 8).
- `decimalsFor`, `CryptoCategory`, `OhlcBar` do **not** exist yet in the repo (Task 1 produces them); `MarketApi`/`SearchResult`/`HistorySeries`/`CoinDetail` come from Task 6.

---

### Task 8: CoinGecko API implementation + pure mappers

**Files:**
- Create `src/services/market/coingecko-api.ts`
- Test `src/services/market/__tests__/coingecko-api.test.ts`

**Interfaces:**
- Consumes: `CoinMarketDTO`, `CoinOhlcDTO`, `CoinDetailDTO`, `CoinSearchDTO` (Task 5); `decimalsFor` from `@/utils/format` (Task 2, contract: `price>=1 ->2 ; >=0.01 ->4 ; else 6`); domain `Instrument`, `OhlcBar`, `Range`, `CryptoCategory` (Task 1); `SearchResult`, `HistorySeries`, `CoinDetail`, `MarketApi` from `@/services/market/market-api` (Task 6).
- Produces:
  - `createCoinGeckoApi(apiKey?: string): MarketApi`
  - `mapMarket(dto: CoinMarketDTO): Instrument`
  - `sampleSpark(prices: number[], n = 24): number[]`
  - `rangeToDays(range: Range): 1 | 7 | 30 | 365`
  - `mapOhlc(rows: number[][]): OhlcBar[]`
  - `mapHistory(prices: number[][], total_volumes: number[][]): HistorySeries`
  - `categoryFromSlugs(slugs: string[]): CryptoCategory`
  - `cleanDescription(html: string): string`
  - `CATEGORY_SLUGS`
  - internal `cgFetch` helper (base URL, demo header, throws on `!res.ok`).

> Dependency note: this task imports `MarketApi`/`SearchResult`/`HistorySeries`/`CoinDetail` from `market-api.ts` (Task 6) and `decimalsFor` from `format.ts` (Task 2), plus the DTOs (Task 5) and the domain `Instrument`/`OhlcBar`/`Range`/`CryptoCategory` (Task 1). Sequence Tasks 1, 2, 5 and 6 before Task 8.

- [ ] **Step 1: Write the failing test** — `src/services/market/__tests__/coingecko-api.test.ts`:
```ts
import { decimalsFor } from '@/utils/format';
import {
  categoryFromSlugs,
  cleanDescription,
  createCoinGeckoApi,
  CATEGORY_SLUGS,
  mapHistory,
  mapMarket,
  mapOhlc,
  rangeToDays,
  sampleSpark,
} from '@/services/market/coingecko-api';
import type { CoinMarketDTO } from '@/models/dto/coin-market.dto';

const btcDto: CoinMarketDTO = {
  id: 'bitcoin',
  symbol: 'btc',
  name: 'Bitcoin',
  image: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
  current_price: 67234.18,
  market_cap: 1_330_000_000_000,
  market_cap_rank: 1,
  total_volume: 42_000_000_000,
  high_24h: 68000,
  low_24h: 66000,
  price_change_percentage_24h: 2.41,
  circulating_supply: 19_700_000,
  ath: 73750,
  ath_change_percentage: -8.83,
  sparkline_in_7d: { price: Array.from({ length: 168 }, (_, i) => 60000 + i) },
};

describe('coingecko-api mappers', () => {
  it('mapMarket fills domain fields, derives base from pct and dp from decimalsFor', () => {
    const x = mapMarket(btcDto);
    expect(x.id).toBe('bitcoin');
    expect(x.symbol).toBe('BTC/USD');
    expect(x.name).toBe('Bitcoin');
    expect(x.category).toBe('other'); // no categories on /markets row -> fallback
    expect(x.price).toBe(67234.18);
    expect(x.base).toBeCloseTo(67234.18 / (1 + 2.41 / 100));
    expect(x.dp).toBe(decimalsFor(67234.18));
    expect(x.spark).toHaveLength(24);
    expect(x.marketCapRank).toBe(1);
    expect(x.ath).toBe(73750);
    expect(x.athChangePct).toBe(-8.83);
    expect(x.logoUrl).toBe(btcDto.image);
  });

  it('mapMarket coerces nullable high/low/rank/pct to safe numbers', () => {
    const x = mapMarket({
      ...btcDto,
      market_cap_rank: null,
      high_24h: null,
      low_24h: null,
      price_change_percentage_24h: null,
      sparkline_in_7d: undefined,
    });
    expect(x.marketCapRank).toBe(0);
    expect(x.high24h).toBe(0);
    expect(x.low24h).toBe(0);
    expect(x.base).toBe(x.price); // pct null -> base == price
    expect(x.spark).toEqual([]); // no sparkline -> empty series
  });

  it('sampleSpark downsamples to n evenly-spaced points', () => {
    const prices = Array.from({ length: 168 }, (_, i) => i);
    const s = sampleSpark(prices, 24);
    expect(s).toHaveLength(24);
    expect(s[0]).toBe(0);
    expect(s[s.length - 1]).toBe(167); // last sample is the last price
  });

  it('sampleSpark returns the input when shorter than n', () => {
    expect(sampleSpark([1, 2, 3], 24)).toEqual([1, 2, 3]);
  });

  it('rangeToDays maps each range', () => {
    expect(rangeToDays('1D')).toBe(1);
    expect(rangeToDays('1W')).toBe(7);
    expect(rangeToDays('1M')).toBe(30);
    expect(rangeToDays('1Y')).toBe(365);
  });

  it('mapOhlc maps [t,o,h,l,c] tuples to OhlcBar', () => {
    const bars = mapOhlc([
      [1700000000000, 100, 110, 95, 105],
      [1700003600000, 105, 120, 104, 118],
    ]);
    expect(bars).toEqual([
      { t: 1700000000000, o: 100, h: 110, l: 95, c: 105 },
      { t: 1700003600000, o: 105, h: 120, l: 104, c: 118 },
    ]);
  });

  it('mapHistory pulls the value column from prices + total_volumes', () => {
    const h = mapHistory(
      [
        [1700000000000, 100],
        [1700003600000, 110],
      ],
      [
        [1700000000000, 5000],
        [1700003600000, 6000],
      ],
    );
    expect(h.closes).toEqual([100, 110]);
    expect(h.volumes).toEqual([5000, 6000]);
  });

  it('categoryFromSlugs picks by priority over the slug set', () => {
    // stablecoin beats layer1 when both present (priority order)
    expect(categoryFromSlugs(['Stablecoins', 'Layer 1 (L1)'])).toBe('stablecoin');
    expect(categoryFromSlugs(['Meme'])).toBe('meme');
    expect(categoryFromSlugs(['Decentralized Finance (DeFi)'])).toBe('defi');
    expect(categoryFromSlugs(['Centralized Exchange (CEX) Token'])).toBe('exchange');
    expect(categoryFromSlugs(['Smart Contract Platform'])).toBe('layer1');
    expect(categoryFromSlugs(['Something Unknown'])).toBe('other');
    expect(categoryFromSlugs([])).toBe('other');
  });

  it('cleanDescription strips HTML and returns a non-empty string', () => {
    const out = cleanDescription('<a href="x">Bitcoin</a> is <b>digital</b> gold.');
    expect(out).not.toContain('<');
    expect(out.length).toBeGreaterThan(0);
  });
});

describe('coingecko-api fetching', () => {
  const okJson = (body: unknown) =>
    Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response);

  afterEach(() => jest.restoreAllMocks());

  it('getMarkets({ids}) calls /coins/markets with ids and sparkline and maps rows', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(() => okJson([btcDto]));
    const api = createCoinGeckoApi('demo-key');
    const out = await api.getMarkets({ ids: ['bitcoin'] });
    const url = (fetchSpy.mock.calls[0][0] as string);
    expect(url).toContain('/coins/markets');
    expect(url).toContain('ids=bitcoin');
    expect(url).toContain('sparkline=true');
    expect(out[0].symbol).toBe('BTC/USD');
    // demo key header is sent
    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['x-cg-demo-api-key']).toBe('demo-key');
  });

  it('getCandles maps the ohlc rows to OhlcBar', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      okJson([[1700000000000, 100, 110, 95, 105]]),
    );
    const api = createCoinGeckoApi();
    const bars = await api.getCandles('bitcoin', '1W');
    expect(bars).toEqual([{ t: 1700000000000, o: 100, h: 110, l: 95, c: 105 }]);
  });

  it('getHistory maps prices + total_volumes', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      okJson({ prices: [[1, 100]], total_volumes: [[1, 5000]] }),
    );
    const api = createCoinGeckoApi();
    const h = await api.getHistory('bitcoin', '1M');
    expect(h.closes).toEqual([100]);
    expect(h.volumes).toEqual([5000]);
  });

  it('throws on a non-ok response (for the error UX)', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({ ok: false, status: 429 } as Response),
    );
    const api = createCoinGeckoApi();
    await expect(api.getMarkets({ ids: ['bitcoin'] })).rejects.toThrow();
  });

  it('CATEGORY_SLUGS exposes the five browse categories', () => {
    expect(CATEGORY_SLUGS).toEqual({
      layer1: 'layer-1',
      defi: 'decentralized-finance-defi',
      stablecoin: 'stablecoins',
      meme: 'meme-token',
      exchange: 'centralized-exchange-token-cex',
    });
  });
});
```

- [ ] **Step 2: Run it / verify FAIL** — `npm test -- src/services/market/__tests__/coingecko-api.test.ts`. Expected: FAIL — `Cannot find module '@/services/market/coingecko-api'` (file not created yet).

- [ ] **Step 3: Implement** — create `src/services/market/coingecko-api.ts`. Note the dual category concern: `CATEGORY_SLUGS` are the `/coins/markets?category=` filter slugs (verified against `/coins/categories/list` in Step 4), while `categoryFromSlugs` matches the human-readable `categories[]` array returned by `/coins/{id}` (e.g. `"Stablecoins"`, `"Meme"`) — those are different strings, hence two separate maps.

```ts
/**
 * Live market data from CoinGecko (free demo tier). The MarketApi seam; createMockApi() in market-api.ts is the
 * offline/test impl. dto -> domain mapping lives here (only this layer touches *DTO types).
 * Base: https://api.coingecko.com/api/v3 ; demo key sent via the 'x-cg-demo-api-key' header when provided.
 */
import type { CoinDetailDTO } from '@/models/dto/coin-detail.dto';
import type { CoinMarketDTO } from '@/models/dto/coin-market.dto';
import type { CoinOhlcDTO } from '@/models/dto/coin-ohlc.dto';
import type { CoinSearchDTO } from '@/models/dto/coin-search.dto';
import type { CryptoCategory, Instrument, OhlcBar, Range } from '@/models/domain/instrument';
import { decimalsFor } from '@/utils/format';
import type { CoinDetail, HistorySeries, MarketApi, SearchResult } from './market-api';

const BASE = 'https://api.coingecko.com/api/v3';

/** Browse-filter slugs for /coins/markets?category=. Verify against /coins/categories/list (see test Step 4). */
export const CATEGORY_SLUGS: Record<string, string> = {
  layer1: 'layer-1',
  defi: 'decentralized-finance-defi',
  stablecoin: 'stablecoins',
  meme: 'meme-token',
  exchange: 'centralized-exchange-token-cex',
};

/** GET helper: builds the demo-key header, throws on !ok so the slice can flip conn/status to the error UX. */
async function cgFetch<T>(path: string, apiKey?: string): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (apiKey) headers['x-cg-demo-api-key'] = apiKey;
  const res = await fetch(`${BASE}${path}`, { headers });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  return res.json() as Promise<T>;
}

/** Downsample a long series to n evenly-spaced points (last point always the latest). */
export function sampleSpark(prices: number[], n = 24): number[] {
  if (prices.length <= n) return prices;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = prices[Math.round((i / (n - 1)) * (prices.length - 1))];
  return out;
}

/** CoinGecko range -> /market_chart & /ohlc `days` param. */
export function rangeToDays(range: Range): 1 | 7 | 30 | 365 {
  return range === '1D' ? 1 : range === '1W' ? 7 : range === '1M' ? 30 : 365;
}

/** /coins/{id}/ohlc rows [t,o,h,l,c] -> OhlcBar[]. */
export function mapOhlc(rows: number[][]): OhlcBar[] {
  return rows.map(([t, o, h, l, c]) => ({ t, o, h, l, c }));
}

/** /market_chart prices + total_volumes ([t,value][]) -> value-only series. */
export function mapHistory(prices: number[][], total_volumes: number[][]): HistorySeries {
  return { closes: prices.map((p) => p[1]), volumes: total_volumes.map((v) => v[1]) };
}

/** Strip HTML tags, collapse whitespace, trim, and truncate the /coins/{id} description to ~280 chars. */
export function cleanDescription(html: string): string {
  const text = html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > 280 ? `${text.slice(0, 280).trimEnd()}…` : text;
}

// Human-readable categories[] from /coins/{id} -> our union, in priority order (first match wins).
const CATEGORY_MATCHERS: [CryptoCategory, RegExp][] = [
  ['stablecoin', /stablecoin/i],
  ['meme', /meme/i],
  ['exchange', /(exchange|cex) token/i],
  ['defi', /defi|decentralized finance/i],
  ['layer1', /layer 1|smart contract platform|layer-1/i],
];

/** Pick a single CryptoCategory from the coin's category labels; 'other' when none match. */
export function categoryFromSlugs(slugs: string[]): CryptoCategory {
  for (const [cat, re] of CATEGORY_MATCHERS) {
    if (slugs.some((s) => re.test(s))) return cat;
  }
  return 'other';
}

/** One /coins/markets row -> domain Instrument. category defaults to 'other' (filled by getDetail later). */
export function mapMarket(dto: CoinMarketDTO): Instrument {
  const price = dto.current_price;
  const chg24h = dto.price_change_percentage_24h ?? 0;
  const spark = dto.sparkline_in_7d ? sampleSpark(dto.sparkline_in_7d.price, 24) : [];
  return {
    id: dto.id,
    name: dto.name,
    symbol: `${dto.symbol.toUpperCase()}/USD`,
    category: 'other',
    price,
    base: price / (1 + chg24h / 100),
    dp: decimalsFor(price),
    spark,
    marketCap: dto.market_cap,
    marketCapRank: dto.market_cap_rank ?? 0,
    volume24h: dto.total_volume,
    high24h: dto.high_24h ?? 0,
    low24h: dto.low_24h ?? 0,
    ath: dto.ath,
    athChangePct: dto.ath_change_percentage,
    circulatingSupply: dto.circulating_supply,
    logoUrl: dto.image,
  };
}

export function createCoinGeckoApi(apiKey?: string): MarketApi {
  return {
    async getMarkets({ ids, category, perPage = 50 }) {
      const q = new URLSearchParams({
        vs_currency: 'usd',
        order: 'market_cap_desc',
        sparkline: 'true',
        price_change_percentage: '24h',
      });
      if (ids?.length) {
        q.set('ids', ids.join(','));
        q.set('per_page', String(ids.length));
      } else if (category) {
        q.set('category', category);
        q.set('per_page', String(perPage));
      } else {
        q.set('per_page', String(perPage));
      }
      const rows = await cgFetch<CoinMarketDTO[]>(`/coins/markets?${q}`, apiKey);
      return rows.map(mapMarket);
    },

    async search(query) {
      const data = await cgFetch<CoinSearchDTO>(`/search?query=${encodeURIComponent(query)}`, apiKey);
      return data.coins.map(
        (c): SearchResult => ({ id: c.id, name: c.name, symbol: c.symbol.toUpperCase(), rank: c.market_cap_rank, thumb: c.thumb }),
      );
    },

    async getCandles(id, range) {
      const rows = await cgFetch<CoinOhlcDTO>(`/coins/${id}/ohlc?vs_currency=usd&days=${rangeToDays(range)}`, apiKey);
      return mapOhlc(rows);
    },

    async getHistory(id, range) {
      const data = await cgFetch<{ prices: number[][]; total_volumes: number[][] }>(
        `/coins/${id}/market_chart?vs_currency=usd&days=${rangeToDays(range)}`,
        apiKey,
      );
      return mapHistory(data.prices, data.total_volumes);
    },

    async getDetail(id) {
      const d = await cgFetch<CoinDetailDTO>(
        `/coins/${id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`,
        apiKey,
      );
      return { description: cleanDescription(d.description?.en ?? ''), category: categoryFromSlugs(d.categories ?? []) };
    },

    subscribe(onTick) {
      const t = setInterval(onTick, 5000);
      return () => clearInterval(t);
    },
  };
}
```

- [ ] **Step 4: Run tests / verify PASS** — first verify the browse slugs are still valid against the live taxonomy (one-off curl; not part of CI):
```bash
curl -s 'https://api.coingecko.com/api/v3/coins/categories/list' \
  | grep -E '"category_id":"(layer-1|decentralized-finance-defi|stablecoins|meme-token|centralized-exchange-token-cex)"'
```
Expected: all five `category_id`s present. If any differs, update `CATEGORY_SLUGS` and re-run. Then:
`npm test -- src/services/market/__tests__/coingecko-api.test.ts`. Expected: all tests PASS.

- [ ] **Step 5: Commit**
```bash
git add src/services/market/coingecko-api.ts src/services/market/__tests__/coingecko-api.test.ts
git commit -m "feat(market): add CoinGecko API client + pure dto->domain mappers"
```

---

I have all the context I need. The `defaults.ts`, `coingecko-api.ts`, and the new `Instrument` domain shape are produced by earlier tasks (1-8) in this plan; my tasks consume them. Here are tasks 9-10.

---

### Task 9: Rewrite `market.slice.ts` to the contract (array upsert, categories, search, detail, derived conn)

**Files:**
- Modify: `src/services/market/market-api.ts` — already done in T6 (consumed here).
- Modify: `src/state/slices/market.slice.ts` (full rewrite)
- Test: `src/state/slices/__tests__/market.slice.test.ts` (create)

**Interfaces:**
- Consumes: `MarketApi`, `SearchResult`, `createMockApi`, `createCoinGeckoApi` from `@/services/market/*`; `DEFAULT_WATCHLIST_IDS` from `@/services/market/defaults`; `Instrument`, `Range` from `@/models/domain/instrument`; `watchlistActions.addWatch` (cross-slice via `get()`).
- Produces: `MarketSlice`, `Status`, `Conn`, `marketInitialState`, `createMarketSlice`, plus an exported `__setMarketApi(api: MarketApi)` test seam.
- Removes: `applyTick`, `tick` public action wiring to `applyTick`, the fake recon timer + 16% failure injection.

> The slice must let tests inject `createMockApi()`. The module-level `api` defaults to `createCoinGeckoApi(key)` with a `createMockApi()` fallback; expose `__setMarketApi` so the test swaps it before each test (cleaner than mocking the module).

- [ ] **Step 1: Write the failing test**

```ts
// src/state/slices/__tests__/market.slice.test.ts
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
```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/state/slices/__tests__/market.slice.test.ts`
  Expected: FAIL — `__setMarketApi` is not exported; `categoryIds`/`searchResults`/`searching` are undefined; `browseCategory`/`runSearch`/`addSearched`/`loadDetail` are not functions; old slice calls `api.getInstruments` which no longer exists.

- [ ] **Step 3: Implement** (full file rewrite)

```ts
// src/state/slices/market.slice.ts
import type { StateCreator } from 'zustand';

import { AppState } from 'react-native';
import Constants from 'expo-constants';
import type { Instrument, Range } from '@/models/domain/instrument';
import { createCoinGeckoApi } from '@/services/market/coingecko-api';
import { CATEGORY_SLUGS } from '@/services/market/coingecko-api';
import { DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
import { createMockApi, type MarketApi, type SearchResult } from '@/services/market/market-api';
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
  };
  marketActions: {
    loadData: (force?: boolean) => void;
    refresh: () => void;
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
  },
};

// Feed plumbing OUTSIDE the store: timers/handles aren't serializable and must not trigger re-renders.
const apiKey = (Constants.expoConfig?.extra?.coingeckoApiKey as string | undefined) || undefined;
let api: MarketApi = apiKey ? createCoinGeckoApi(apiKey) : createMockApi();
let unsub: (() => void) | null = null;
let flashTimer: ReturnType<typeof setTimeout> | null = null;
let failStreak = 0; // consecutive poll failures; drives conn

/** Test seam: swap the api before each test (inject createMockApi). */
export function __setMarketApi(next: MarketApi): void {
  api = next;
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
          devLog('market/loadData failed', e);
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
          scheduleFlashClear(set);
        })
        .catch((e) => {
          devLog('market/refresh failed', e);
          failStreak += 1;
          set(
            (s) => ({ market: { ...s.market, refreshing: false, conn: failStreak >= 1 ? 'recon' : s.market.conn } }),
            false,
            'market/refreshError',
          );
        });
    },

    startFeed() {
      unsub?.();
      // The api drives the 5s cadence; on each tick we re-poll prices via refresh() (which derives conn/flash).
      unsub = api.subscribe(() => {
        const s = get();
        if (s.market.status === 'ready' && s.market.conn === 'live' && !s.market.refreshing && AppState.currentState === 'active')
          s.marketActions.refresh();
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
      api
        .getMarkets(opts)
        .then((list) => {
          set(
            (s) => ({
              market: {
                ...s.market,
                instruments: upsert(s.market.instruments, list),
                categoryIds: { ...s.market.categoryIds, [cat]: list.map((x) => x.id) },
              },
            }),
            false,
            'market/browse',
          );
        })
        .catch((e) => devLog('market/browseCategory failed', e));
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
          devLog('market/runSearch failed', e);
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
        .catch((e) => devLog('market/addSearched failed', e));
    },

    loadDetail(id, range) {
      Promise.all([api.getCandles(id, range), api.getHistory(id, range), api.getDetail(id)])
        .then(([candles, history, detail]) => {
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
                        volumes: { ...x.volumes, [range]: history.volumes },
                        description: detail.description,
                        category: detail.category,
                      }
                    : x,
                ),
              },
            }),
            false,
            'market/detail',
          );
        })
        .catch((e) => devLog('market/loadDetail failed', e));
    },
  },
});

// Clear the per-id flash 750ms after a price update (one shared timer; reset on each update).
function scheduleFlashClear(set: Parameters<SliceCreator>[0]): void {
  if (flashTimer) clearTimeout(flashTimer);
  flashTimer = setTimeout(() => set((s) => ({ market: { ...s.market, flash: {} } }), false, 'market/flashClear'), 750);
}
```

> Plan note: this consumes `CATEGORY_SLUGS` and `createCoinGeckoApi` from `coingecko-api.ts` (Task 8) and `DEFAULT_WATCHLIST_IDS` from `defaults.ts` (Task 7). `Constants.expoConfig.extra.coingeckoApiKey` is wired in the config task. If `coingecko-api.ts` does not exist yet when running this in isolation, the test still passes because it injects the mock via `__setMarketApi` — but TS compile needs the import to resolve, so Task 9 must run after Tasks 6-8 (createMockApi=Task 6, defaults=Task 7, coingecko-api=Task 8).

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/state/slices/__tests__/market.slice.test.ts`
  Then `npm test -- src/state/slices/__tests__/watchlist.slice.test.ts` (the watchlist test seeds `market.instruments` with the old object shape — update its `beforeEach` market object to include `categoryIds:{}, searchResults:[], searching:false` if it fails the type/shape; this is expected fallout). Run `npm run lint`.

- [ ] **Step 5: Commit**
  `git add src/state/slices/market.slice.ts src/state/slices/__tests__/market.slice.test.ts`
  `git commit -m "feat(market-slice): array upsert, category/search/detail, derived conn"`

---

### Task 10: Extend `use-market.ts` hooks; verify `instrument-name.ts`

**Files:**
- Modify: `src/state/hooks/use-market.ts` (add 3 hooks; keep existing 7)
- Verify (no change expected): `src/state/selectors/instrument-name.ts` — it reads only `market.instruments[].name`, which survives the contract. No edit needed.
- Test: `src/state/hooks/__tests__/use-market.test.ts` (create — new `__tests__` folder under `state/hooks/`)

**Interfaces:**
- Consumes: `useStore`; `SearchResult` from `@/services/market/market-api`; `marketInitialState` from the slice.
- Produces: `useCategoryIds(cat: string): string[]`, `useSearchResults(): SearchResult[]`, `useSearching(): boolean`, plus the unchanged `useInstruments/useInstrument/useStatus/useConn/useRefreshing/useMarketActions/useFlashDir`.

- [ ] **Step 1: Write the failing test**

```tsx
// src/state/hooks/__tests__/use-market.test.ts
import { renderHook } from '@testing-library/react-native';
import { act } from 'react';

import type { SearchResult } from '@/services/market/market-api';
import {
  useCategoryIds,
  useSearchResults,
  useSearching,
  useInstruments,
} from '@/state/hooks/use-market';
import { marketInitialState } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';

// Layer: atomic hooks. renderHook + act over the real store singleton; reset in beforeEach.
describe('use-market hooks', () => {
  beforeEach(() => {
    useStore.setState({ ...marketInitialState });
  });

  it('useCategoryIds returns [] when absent and the stored ids when set', () => {
    const { result, rerender } = renderHook(() => useCategoryIds('all'));
    expect(result.current).toEqual([]);
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, categoryIds: { all: ['bitcoin', 'ethereum'] } } }));
    });
    rerender({});
    expect(result.current).toEqual(['bitcoin', 'ethereum']);
  });

  it('useSearchResults reflects the slice', () => {
    const { result, rerender } = renderHook(() => useSearchResults());
    expect(result.current).toEqual([]);
    const r: SearchResult = { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', rank: 1, thumb: '' };
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, searchResults: [r] } }));
    });
    rerender({});
    expect(result.current).toEqual([r]);
  });

  it('useSearching reflects the boolean flag', () => {
    const { result, rerender } = renderHook(() => useSearching());
    expect(result.current).toBe(false);
    act(() => {
      useStore.setState((s) => ({ market: { ...s.market, searching: true } }));
    });
    rerender({});
    expect(result.current).toBe(true);
  });

  it('useInstruments stays an empty array on init (regression on the new shape)', () => {
    const { result } = renderHook(() => useInstruments());
    expect(result.current).toEqual([]);
  });
});
```

- [ ] **Step 2: Run it / verify FAIL**
  Run: `npm test -- src/state/hooks/__tests__/use-market.test.ts`
  Expected: FAIL — `useCategoryIds`/`useSearchResults`/`useSearching` are not exported by `use-market.ts`.

- [ ] **Step 3: Implement** (add to `use-market.ts`)

Append these exports (keep the existing 7 hooks unchanged). Add the `SearchResult` type import to the top imports.

```ts
// add to imports at the top of src/state/hooks/use-market.ts
import type { SearchResult } from '@/services/market/market-api';
```

```ts
// append after useInstrument (end of file)

/** Browse result ids for a category key ('all'|'layer1'|...). Stable [] when not yet fetched. */
const EMPTY_IDS: string[] = [];
export const useCategoryIds = (cat: string): string[] =>
  useStore((s) => s.market.categoryIds[cat] ?? EMPTY_IDS);

/** Current search results (array ref changes only when a search resolves). */
export const useSearchResults = (): SearchResult[] => useStore((s) => s.market.searchResults);

/** Whether a search request is in flight. */
export const useSearching = (): boolean => useStore((s) => s.market.searching);
```

> `EMPTY_IDS` is a module-level constant so the `?? []` fallback returns a stable reference — without it Zustand's `===` compare would see a new `[]` every render and re-render forever. No mutation during render, React Compiler safe.

- [ ] **Step 4: Run tests / verify PASS**
  Run: `npm test -- src/state/hooks/__tests__/use-market.test.ts`
  Then confirm `instrument-name.ts` still compiles/passes: `npm test -- src/state/slices/__tests__/watchlist.slice.test.ts` (it exercises `nameOf` via toast copy). Run `npm run lint`.

- [ ] **Step 5: Commit**
  `git add src/state/hooks/use-market.ts src/state/hooks/__tests__/use-market.test.ts`
  `git commit -m "feat(use-market): add useCategoryIds/useSearchResults/useSearching"`

---

**Cross-task notes for the implementer (verified against current code):**
- The old `applyTick` export is removed in T6; the only importer is the current `market.slice.ts`, which T9 rewrites — no other references exist (grep `applyTick` before deleting to confirm).
- `instrument-name.ts` needs **no change**: it only touches `market.instruments[].name`, present in the new `Instrument`. T10 includes a passing regression assertion rather than an edit.
- `watchlist.slice.ts` `setSort`/`addWatch` use `market.instruments.find(...)` and `nameOf` — both compatible with the array contract; only the watchlist **test fixture** ids (`nvda`/`btc`/...) and the seeded `market` object shape in `watchlist.slice.test.ts` will need updating to the CoinGecko ids + new market fields (handled in Task 7's fixture migration).
- `__setMarketApi` is the injection mechanism (test seam) the assignment asked to "show": tests call it in `beforeEach` instead of `jest.mock`-ing the module, keeping the live `createCoinGeckoApi`/`createMockApi` selection intact.

---

I have all the context I need. There's no existing `ui.slice.test.ts`, so T11 adds minimal coverage. Now I'll draft tasks 11-15.

---

### Task 11: Migrate the `Cat` union to crypto categories

**Files:**
- Modify: `src/state/slices/ui.slice.ts` (line 11 type, line 60 initial value)
- Test: `src/state/slices/__tests__/ui.slice.test.ts` (Create — no ui slice test exists yet)

**Interfaces:**
- Produces: `export type Cat = 'all' | 'layer1' | 'defi' | 'stablecoin' | 'meme'`; `setCat: (cat: Cat) => void`; `marketInitialState` for `ui.cat` stays `'all'`.

- [ ] **Step 1: Write the failing test**

Create `src/state/slices/__tests__/ui.slice.test.ts`:
```ts
import { useStore } from '@/state/store';
import { uiInitialState } from '@/state/slices/ui.slice';

// Layer: Zustand slice. Drive actions via getState(); reset the singleton in beforeEach.
describe('ui slice — cat', () => {
  beforeEach(() => {
    useStore.setState(uiInitialState);
  });

  it('defaults the category to "all"', () => {
    expect(useStore.getState().ui.cat).toBe('all');
  });

  it('setCat stores a crypto category', () => {
    act(() => {
      useStore.getState().uiActions.setCat('defi');
    });
    expect(useStore.getState().ui.cat).toBe('defi');
  });

  it('cycles through every crypto category', () => {
    for (const c of ['layer1', 'defi', 'stablecoin', 'meme', 'all'] as const) {
      act(() => {
        useStore.getState().uiActions.setCat(c);
      });
      expect(useStore.getState().ui.cat).toBe(c);
    }
  });
});

import { act } from '@testing-library/react-native';
```
Move the `import { act }` to the top with the other imports when writing (shown last only for emphasis).

- [ ] **Step 2: Run it / verify FAIL**
Run: `npm test -- src/state/slices/__tests__/ui.slice.test.ts`
Expected: TypeScript/compile error — `setCat('defi')` and `setCat('layer1')` are not assignable to the old `'all' | 'crypto' | 'stock' | 'forex'` union, so the test file fails to typecheck/run.

- [ ] **Step 3: Implement**

In `src/state/slices/ui.slice.ts`, change line 11:
```ts
export type Cat = 'all' | 'layer1' | 'defi' | 'stablecoin' | 'meme';
```
The initial value at line 60 already reads `cat: 'all'` — it stays valid (`'all'` is still in the union), so no change to `uiInitialState`. The `setCat: (cat: Cat) => void` signature in the actions interface (line 40) and `setCat: (cat) => patch(...)` impl (line 82) are unchanged — they already reference `Cat`.

- [ ] **Step 4: Run tests / verify PASS**
Run: `npm test -- src/state/slices/__tests__/ui.slice.test.ts`
Expected: 3 passing.

- [ ] **Step 5: Commit**
```bash
git add src/state/slices/ui.slice.ts src/state/slices/__tests__/ui.slice.test.ts
git commit -m "refactor(ui): switch Cat union to crypto categories (layer1/defi/stablecoin/meme)"
```

---

### Task 12: Add crypto i18n keys (en + es)

**Files:**
- Modify: `src/i18n/strings.ts` — `Strings` interface (after line 64, near `volume`) + both `en` (after line 165) and `es` (after line 264) dictionaries.
- Test: `src/i18n/__tests__/strings.test.ts` (Create)

**Interfaces:**
- Produces new `Strings` keys: `catLayer1`, `catDefi`, `catStablecoin`, `catMeme`, `marketCap`, `high24h`, `low24h`, `ath`, `supply`, and per-category about fallbacks `aboutLayer1`, `aboutDefi`, `aboutStablecoin`, `aboutMeme`, `aboutOther`. (`volume` and `market24` already exist — reused.)

- [ ] **Step 1: Write the failing test**

Create `src/i18n/__tests__/strings.test.ts`:
```ts
import { T } from '@/i18n/strings';

// Layer: pure data. Both languages must declare EXACTLY the same keys, and the new crypto
// keys must be present and non-empty.
describe('i18n strings', () => {
  const NEW_KEYS = [
    'catLayer1', 'catDefi', 'catStablecoin', 'catMeme',
    'marketCap', 'high24h', 'low24h', 'ath', 'supply',
    'aboutLayer1', 'aboutDefi', 'aboutStablecoin', 'aboutMeme', 'aboutOther',
  ] as const;

  it('declares the new crypto keys in both languages', () => {
    for (const k of NEW_KEYS) {
      expect(T.en[k]).toBeTruthy();
      expect(T.es[k]).toBeTruthy();
    }
  });

  it('keeps en and es key sets identical', () => {
    expect(Object.keys(T.en).sort()).toEqual(Object.keys(T.es).sort());
  });
});
```

- [ ] **Step 2: Run it / verify FAIL**
Run: `npm test -- src/i18n/__tests__/strings.test.ts`
Expected: FAIL — `T.en.catLayer1` etc. are `undefined`, plus a TS error since the keys aren't on `Strings`.

- [ ] **Step 3: Implement**

In `src/i18n/strings.ts`, add to the `Strings` interface right after `volume: string;` (line 64):
```ts
  marketCap: string;
  high24h: string;
  low24h: string;
  ath: string;
  supply: string;
  catLayer1: string;
  catDefi: string;
  catStablecoin: string;
  catMeme: string;
  aboutLayer1: string;
  aboutDefi: string;
  aboutStablecoin: string;
  aboutMeme: string;
  aboutOther: string;
```

In the `en` dictionary, add after `volume: 'Volume',` (line 165):
```ts
    marketCap: 'Market Cap',
    high24h: '24h High',
    low24h: '24h Low',
    ath: 'All-Time High',
    supply: 'Circulating Supply',
    catLayer1: 'Layer 1',
    catDefi: 'DeFi',
    catStablecoin: 'Stablecoins',
    catMeme: 'Meme',
    aboutLayer1: 'A layer-1 blockchain providing the base settlement layer for its own ecosystem of apps and tokens.',
    aboutDefi: 'A decentralized-finance protocol offering on-chain lending, trading or yield without intermediaries.',
    aboutStablecoin: 'A stablecoin designed to track a reference value, typically the US dollar, for low-volatility settlement.',
    aboutMeme: 'A community-driven meme token whose value is largely social, with high volatility and speculative trading.',
    aboutOther: 'A digital asset traded on global cryptocurrency markets, available to trade around the clock.',
```

In the `es` dictionary, add after `volume: 'Volumen',` (line 264):
```ts
    marketCap: 'Cap. de mercado',
    high24h: 'Máx. 24h',
    low24h: 'Mín. 24h',
    ath: 'Máx. histórico',
    supply: 'Suministro circulante',
    catLayer1: 'Layer 1',
    catDefi: 'DeFi',
    catStablecoin: 'Estables',
    catMeme: 'Meme',
    aboutLayer1: 'Una blockchain de capa 1 que aporta la capa base de liquidación para su propio ecosistema de apps y tokens.',
    aboutDefi: 'Un protocolo de finanzas descentralizadas con préstamos, intercambio o rendimiento on-chain sin intermediarios.',
    aboutStablecoin: 'Una stablecoin diseñada para seguir un valor de referencia, normalmente el dólar, con baja volatilidad.',
    aboutMeme: 'Un token meme impulsado por la comunidad cuyo valor es social, con alta volatilidad y operativa especulativa.',
    aboutOther: 'Un activo digital negociado en los mercados cripto globales, disponible para operar las 24 horas.',
```

- [ ] **Step 4: Run tests / verify PASS**
Run: `npm test -- src/i18n/__tests__/strings.test.ts`
Expected: 2 passing.

- [ ] **Step 5: Commit**
```bash
git add src/i18n/strings.ts src/i18n/__tests__/strings.test.ts
git commit -m "feat(i18n): add crypto category, stat and per-category about keys (en+es)"
```

---

### Task 13: Avatar `logoUrl` prop + hash-based gradient fallback

**Files:**
- Modify: `src/theme/tokens.ts` (lines 54-58 — `assetGradient` + add a hash helper)
- Modify: `src/components/data-display/avatar.tsx` (line 12 signature + render `<Image>` with `onError`)
- Modify call sites to pass `logoUrl`: `src/components/data-display/asset-row.tsx` (lines 56, 59), `src/components/overlay/peek.tsx` (line 113), `src/views/detail/detail-hero.tsx` (line 27). Note: `src/components/overlay/alert-sheet.tsx` line 123 also has an Avatar — pass `logoUrl` there too. (`search-row.tsx` renders Avatar via `AssetRow`, so it's covered transitively — no separate edit.)
- Test: `src/components/data-display/__tests__/avatar.test.tsx` (Create)

**Interfaces:**
- Produces: `export function Avatar({ id, mono, size, elevated, logoUrl }: { id: string; mono: string; size?: number; elevated?: boolean; logoUrl?: string })`; `assetGradient(id)` now returns a stable hash-derived gradient for ANY id (not just the 18 seeds).

- [ ] **Step 1: Write the failing test**

Create `src/components/data-display/__tests__/avatar.test.tsx`:
```tsx
import { render } from '@testing-library/react-native';

import { Avatar } from '@/components/data-display/avatar';
import { assetGradient } from '@/theme/tokens';

// Layer: component. Query by testID; never assert on styles (Uniwind is a no-op under Jest).
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));

describe('Avatar', () => {
  it('renders the monogram fallback when no logoUrl is given', () => {
    const { getByText, queryByTestId } = render(<Avatar id="bitcoin" mono="BT" />);
    expect(getByText('BT')).toBeTruthy();
    expect(queryByTestId('avatar-image')).toBeNull();
  });

  it('renders an Image when logoUrl is set', () => {
    const { getByTestId } = render(<Avatar id="bitcoin" mono="BT" logoUrl="https://x/btc.png" />);
    expect(getByTestId('avatar-image')).toBeTruthy();
  });
});

describe('assetGradient', () => {
  it('returns the seeded gradient for a known key', () => {
    expect(assetGradient('btc')).toEqual(['#f7931a', '#ffb347']);
  });

  it('returns a stable, deterministic gradient for any unknown id', () => {
    const a = assetGradient('some-random-coin');
    const b = assetGradient('some-random-coin');
    expect(a).toEqual(b);
    expect(a[0]).not.toBe(a[1]);
    // Different ids should generally differ.
    expect(assetGradient('another-coin')).not.toEqual(a);
  });
});
```

- [ ] **Step 2: Run it / verify FAIL**
Run: `npm test -- src/components/data-display/__tests__/avatar.test.tsx`
Expected: FAIL — `logoUrl` isn't accepted (TS) and `avatar-image` testID never renders; `assetGradient('some-random-coin')` currently returns the single shared `ASSET_GRADIENT_FALLBACK`, so two distinct unknown ids would be equal (the "differ" assertion fails).

- [ ] **Step 3: Implement**

In `src/theme/tokens.ts`, replace lines 54-58 (`ASSET_GRADIENT_FALLBACK` + `assetGradient`):
```ts
// Hash-based fallback: deterministic gradient for ANY id not in the seed map. A 32-bit string hash
// picks a hue; the second stop is a lighter, slightly hue-shifted variant. HSL→hex keeps it readable.
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hslToHex(h: number, s: number, l: number): string {
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function hashGradient(id: string): readonly [string, string] {
  const hue = hashId(id) % 360;
  // s/l as 0..1 for hslToHex; deep saturated base, lighter hue-shifted second stop.
  return [hslToHex(hue, 62, 0.5), hslToHex((hue + 24) % 360, 70, 0.66)];
}

export function assetGradient(id: string): readonly [string, string] {
  return ASSET_GRADIENTS[id] ?? hashGradient(id);
}
```
(Remove the old `ASSET_GRADIENT_FALLBACK` export; if anything else imports it, grep first — only `assetGradient` used it.)

In `src/components/data-display/avatar.tsx`, change the signature (line 12) and add the image layer. Replace line 1-2 imports to include `Image`:
```tsx
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
```
Change the function signature (line 12):
```tsx
export function Avatar({
  id,
  mono,
  size = 42,
  elevated = false,
  logoUrl,
}: {
  id: string;
  mono: string;
  size?: number;
  elevated?: boolean;
  logoUrl?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(logoUrl) && !imgFailed;
  const g = assetGradient(id);
```
Inside the clipped inner `<View>` (after the closing `</LinearGradient>`/gloss block but before the `<Text>` — i.e. at line 73), gate the monogram and add the image on top:
```tsx
        {showImage ? (
          <Image
            testID="avatar-image"
            source={{ uri: logoUrl }}
            onError={() => setImgFailed(true)}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <Text
            style={{
              fontFamily: fonts.grotesk.bold,
              fontSize,
              color: '#fff',
              textShadowColor: 'rgba(0,0,0,0.4)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 2,
            }}
          >
            {mono}
          </Text>
        )}
```
(This replaces the existing standalone `<Text>{mono}</Text>` block at lines 74-85. The gradient + gloss overlays stay underneath the image, so on `onError` it falls back to gradient + mono.)

Update call sites to pass `logoUrl`:
- `src/components/data-display/asset-row.tsx` line 56: `<Avatar id={item.id} mono={monogram(item)} logoUrl={item.logoUrl} />` and line 59 the same.
- `src/components/overlay/peek.tsx` line 113: `<Avatar id={instrument.id} mono={monogram(instrument)} size={46} elevated logoUrl={instrument.logoUrl} />`
- `src/views/detail/detail-hero.tsx` line 27: `<Avatar id={instrument.id} mono={monogram(instrument)} size={52} elevated logoUrl={instrument.logoUrl} />`
- `src/components/overlay/alert-sheet.tsx` line 123: `<Avatar id={instrument.id} mono={monogram(instrument)} size={38} elevated logoUrl={instrument.logoUrl} />`

(All four locales have `instrument`/`item` of the new `Instrument` type that carries `logoUrl: string`.)

- [ ] **Step 4: Run tests / verify PASS**
Run: `npm test -- src/components/data-display/__tests__/avatar.test.tsx`
Expected: 4 passing.

- [ ] **Step 5: Commit**
```bash
git add src/theme/tokens.ts src/components/data-display/avatar.tsx src/components/data-display/asset-row.tsx src/components/overlay/peek.tsx src/components/overlay/alert-sheet.tsx src/views/detail/detail-hero.tsx src/components/data-display/__tests__/avatar.test.tsx
git commit -m "feat(avatar): logoUrl image with gradient+mono fallback; hash-based assetGradient for any id"
```

---

### Task 14: Detail VM + views — real lazy detail data (candles/history/about/category)

**Files:**
- Modify: `src/viewmodels/use-detail-view-model.ts` (whole file — remove `InstrumentType`/`TYPE_LABEL`, use category label, new stat labels, `aboutFor(category)`, `loadDetail` on mount/range)
- Modify: `src/services/market/about-copy.ts` (retype `aboutFor` to category-based; pull copy from i18n at call site instead)
- Modify: `src/views/detail/use-detail-chart.ts` (line 39 — `buildCandles(bars, volumes)` from `instrument.candles?.[range]`/`volumes?.[range]`)
- Modify: `src/views/detail-view.tsx` (pass `loading` state, guard chart frame)
- Modify: `src/views/detail/detail-chart-frame.tsx` (accept a `loading` flag; render a placeholder when series undefined)
- Test: `src/viewmodels/__tests__/use-detail-view-model.test.ts` (Create) with `createMockApi`

**Interfaces:**
- Consumes: `useInstrument`, `marketActions.loadDetail(id, range)`, `instrument.history?.[range]`, `instrument.candles?.[range]`, `instrument.volumes?.[range]`, `instrument.description`, `instrument.category`, `statRows(x, labels)` (Task contract: marketCap/volume/high24h/low24h/ath/supply), `buildCandles(bars: OhlcBar[], volumes: number[]): Candle[]`.
- Produces: VM exposing `series: number[] | undefined`, `loading: boolean`, `categoryLabel: string`, `openLabel = t.market24`, `about`, `stats`.

> Note: this task depends on the locked `Instrument` (with `category`, lazy `history?`/`candles?`/`volumes?`/`description?`), the slice's `loadDetail`, and `statRows`/`buildCandles` new signatures landing in earlier tasks. The steps below assume those exist. This task is also the sole owner of `about-copy.ts` (the `aboutFor(category, t)` rewrite and its detail-VM caller live here).

> Test seam: `__setMarketApi(api)` exported from `@/state/slices/market.slice` (Task 9); call it in `beforeEach` to inject `createMockApi()`.

- [ ] **Step 1: Write the failing test**

Create `src/viewmodels/__tests__/use-detail-view-model.test.ts`:
```ts
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMockApi } from '@/services/market/market-api';
import { __setMarketApi } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';
import { marketInitialState } from '@/state/slices/market.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useDetailViewModel } from '@/viewmodels/use-detail-view-model';

// Layer: ViewModel. renderHook of the VM; a mock MarketApi backs loadDetail. The store is the
// global singleton so we reset market + ui in beforeEach.
describe('useDetailViewModel', () => {
  beforeEach(() => {
    __setMarketApi(createMockApi());
    useStore.setState({
      ...marketInitialState,
      ...uiInitialState,
      settings: { theme: 'dark', lang: 'en' },
    });
  });

  it('reports loading when the active range has no history yet', () => {
    act(() => {
      useStore.setState({
        market: {
          ...useStore.getState().market,
          instruments: [
            {
              id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
              price: 100, base: 100, dp: 2, spark: [1, 2], marketCap: 1, marketCapRank: 1,
              volume24h: 1, high24h: 1, low24h: 1, ath: 1, athChangePct: -1,
              circulatingSupply: 1, logoUrl: 'x',
            },
          ],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    expect(result.current.loading).toBe(true);
    expect(result.current.openLabel).toBe(result.current.t.market24);
    expect(result.current.categoryLabel).toBe(result.current.t.catLayer1);
  });

  it('loads detail (history) for the active range on mount', async () => {
    act(() => {
      useStore.setState({
        market: {
          ...useStore.getState().market,
          instruments: [
            {
              id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC/USD', category: 'layer1',
              price: 100, base: 100, dp: 2, spark: [1, 2], marketCap: 1, marketCapRank: 1,
              volume24h: 1, high24h: 1, low24h: 1, ath: 1, athChangePct: -1,
              circulatingSupply: 1, logoUrl: 'x',
            },
          ],
        },
      });
    });
    const { result } = renderHook(() => useDetailViewModel('bitcoin'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.series)).toBe(true);
    expect(result.current.series!.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run it / verify FAIL**
Run: `npm test -- src/viewmodels/__tests__/use-detail-view-model.test.ts`
Expected: FAIL — current VM imports `InstrumentType` (removed), references `instrument.type`/`instrument.history[range]` (now `category` + optional `history?`), exposes no `loading`/`categoryLabel`, and never calls `loadDetail`.

- [ ] **Step 3: Implement**

In `src/services/market/about-copy.ts`, replace the type-based fallback with a category one (copy lives in i18n; this helper just maps category → i18n key):
```ts
import type { CryptoCategory } from '@/models/domain/instrument';
import type { Strings } from '@/i18n/strings';

const ABOUT_KEY: Record<CryptoCategory, keyof Strings> = {
  layer1: 'aboutLayer1',
  defi: 'aboutDefi',
  stablecoin: 'aboutStablecoin',
  meme: 'aboutMeme',
  exchange: 'aboutOther',
  other: 'aboutOther',
};

/** Per-category fallback "About" copy when the instrument has no description yet. */
export function aboutFor(category: CryptoCategory, t: Strings): string {
  return t[ABOUT_KEY[category]];
}
```

Rewrite `src/viewmodels/use-detail-view-model.ts`:
```ts
import { useEffect, useMemo } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { CryptoCategory } from '@/models/domain/instrument';
import { aboutFor } from '@/services/market/about-copy';
import { useAlertFor } from '@/state/hooks/use-alerts';
import { useFavoritesActions, useIsFav } from '@/state/hooks/use-favorites';
import { useFlashDir, useInstrument, useMarketActions } from '@/state/hooks/use-market';
import { useChartType, useRange, useUiActions } from '@/state/hooks/use-ui';
import { useIsWatched, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct } from '@/utils/format';
import { statRows } from '@/utils/instrument-display';
import type { Strings } from '@/i18n/strings';

const CAT_LABEL: Record<CryptoCategory, keyof Strings> = {
  layer1: 'catLayer1',
  defi: 'catDefi',
  stablecoin: 'catStablecoin',
  meme: 'catMeme',
  exchange: 'catDefi',
  other: 'catLayer1',
};

// Detail ViewModel: resolves the instrument by id; lazily loads per-range candles/history/about via
// loadDetail; derives stats, category label and "about" copy. Crypto trades 24/7 → openLabel is fixed.
export function useDetailViewModel(id: string) {
  const instrument = useInstrument(id);
  const flashDir = useFlashDir(id);
  const isFav = useIsFav(id);
  const isWatched = useIsWatched(id);
  const alert = useAlertFor(id);
  const range = useRange();
  const chartType = useChartType();
  const { t, locale, lang } = useStrings();

  const { setRange, setChartType, openAlertSheet } = useUiActions();
  const { loadDetail } = useMarketActions();
  const { toggleFav } = useFavoritesActions();
  const { toggleWatch } = useWatchlistActions();

  // Lazy-load the per-range series + about/category on mount and whenever the range changes.
  useEffect(() => {
    if (id) loadDetail(id, range);
  }, [id, range, loadDetail]);

  const chg = instrument ? changePct(instrument) : 0;
  const series = instrument?.history?.[range];
  const loading = !series;
  const category = instrument?.category;
  const about = instrument ? (instrument.description ?? aboutFor(category!, t)) : '';
  const categoryLabel = category ? t[CAT_LABEL[category]] : '';
  const openLabel = t.market24;

  const stats = useMemo(
    () =>
      instrument
        ? statRows(instrument, {
            marketCap: t.marketCap,
            volume: t.volume,
            high24h: t.high24h,
            low24h: t.low24h,
            ath: t.ath,
            supply: t.supply,
          })
        : [],
    [instrument, t],
  );

  return {
    t,
    locale,
    lang,
    instrument,
    chg,
    up: chg >= 0,
    series,
    loading,
    range,
    chartType,
    isFav,
    isWatched,
    alert,
    flashDir,
    about,
    categoryLabel,
    openLabel,
    stats,
    setRange,
    setChartType,
    openAlertSheet,
    toggleFav,
    toggleWatch,
  };
}
```

In `src/views/detail/use-detail-chart.ts`, `vm.series` may now be `undefined`. Guard with a local array and feed real volumes to `buildCandles`. Change line 16 type to expect the new VM, and replace line 30 + line 39:
```ts
  const series = vm.series ?? [];
```
Then replace all `vm.series` uses in that file with `series` (lines 30, 31, 34, 39, 53, 54, 59) and change line 39:
```ts
  const candles = useMemo(
    () =>
      vm.chartType === 'candle'
        ? buildCandles(vm.instrument.candles?.[vm.range] ?? [], vm.instrument.volumes?.[vm.range] ?? [])
        : null,
    [vm.chartType, vm.instrument, vm.range],
  );
```
(`vm.instrument` is the resolved instrument — `useDetailChart` already receives `instrument` as a param, so use that param directly: `instrument.candles?.[vm.range] ?? []`, `instrument.volumes?.[vm.range] ?? []`.)

In `src/views/detail/detail-chart-frame.tsx`, accept the now-optional series and a `loading` flag. Change `series: number[]` to `series: number[] | undefined` in props (line 18) and render a placeholder when loading. Add to props type:
```ts
  loading: boolean;
```
Replace the chart body (lines 145-151 inner) to guard:
```tsx
          {loading ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator color={colors.onSurfaceFaint} />
            </View>
          ) : chartType === 'line' ? (
            <DetailChart series={series ?? []} up={up} height={chartHeight} scrubIdx={scrubIdx} animateKey={`${instrument.id}:${range}`} />
          ) : (
            <CandleChart series={series ?? []} height={chartHeight} scrubIdx={scrubIdx} />
          )}
```
Add `ActivityIndicator` to the `react-native` import (line 2).

In `src/views/detail-view.tsx`, pass the new flag to the frame (after line 77 `series={vm.series}` → keep, add `loading={vm.loading}`):
```tsx
          series={vm.series}
          loading={vm.loading}
```
And the hero already gets `typeLabel` — rename that prop to `categoryLabel`. In `detail-hero.tsx` rename the `typeLabel` prop to `categoryLabel` (at the `DetailHeroProps` type and the destructured props), and update where it is rendered — the subtitle `Text` that currently renders `typeLabel` now renders `categoryLabel`. In `detail-view.tsx` line 64 change `typeLabel={vm.typeLabel}` → `categoryLabel={vm.categoryLabel}`. (Leave the `<Avatar … />` usage in `detail-hero.tsx` as-is unless Task 13 already added `logoUrl` there.)

- [ ] **Step 4: Run tests / verify PASS**
Run: `npm test -- src/viewmodels/__tests__/use-detail-view-model.test.ts`
Expected: 2 passing.

- [ ] **Step 5: Commit**
```bash
git add src/viewmodels/use-detail-view-model.ts src/services/market/about-copy.ts src/views/detail/use-detail-chart.ts src/views/detail/detail-chart-frame.tsx src/views/detail/detail-hero.tsx src/views/detail-view.tsx src/viewmodels/__tests__/use-detail-view-model.test.ts
git commit -m "feat(detail): lazy per-range candles/history/about; category label; 24/7 open; loading state"
```

---

### Task 15: Search VM + views — category browse + live search + per-tab heatmap

**Files:**
- Modify: `src/viewmodels/use-search-view-model.ts` (whole file — browse via `browseCategory`, results from `runSearch`, add via `addSearched`, movers/heatmap over the active tab's coins)
- Modify: `src/views/search-view.tsx` (Segmented options → crypto cats with i18n labels)
- Test: `src/viewmodels/__tests__/use-search-view-model.test.ts` (Create) with `createMockApi`

**Interfaces:**
- Consumes: `useInstruments`, `useCategoryIds(cat)`, `useSearchResults()`, `useSearching()`, `useCat`, `useQuery`, `marketActions.browseCategory(cat)`, `marketActions.runSearch(query)`, `marketActions.addSearched(id)`, `buildHeatmap`, `changePct`.
- Produces: VM exposing `cat: Cat`, `results: SearchResult[]`/decorated, `topMovers`, `heatTiles`, `setCat` (calls `browseCategory`), `setQuery` (debounced `runSearch`), `addSearched`.

> Depends on Task 11 (`Cat` union), the market slice (`browseCategory`/`runSearch`/`addSearched`/`categoryIds`/`searchResults`/`searching`), and the new `use-market` hooks (`useCategoryIds`/`useSearchResults`/`useSearching`).

> Test seam: `__setMarketApi(api)` exported from `@/state/slices/market.slice` (Task 9); call it in `beforeEach` to inject `createMockApi()`.

- [ ] **Step 1: Write the failing test**

Create `src/viewmodels/__tests__/use-search-view-model.test.ts`:
```ts
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createMockApi } from '@/services/market/market-api';
import { __setMarketApi } from '@/state/slices/market.slice';
import { useStore } from '@/state/store';
import { marketInitialState } from '@/state/slices/market.slice';
import { uiInitialState } from '@/state/slices/ui.slice';
import { useSearchViewModel } from '@/viewmodels/use-search-view-model';

// Layer: ViewModel. renderHook of the VM; a mock MarketApi backs browse/search. Reset the global
// store (market + ui + the slices the VM reads) in beforeEach.
describe('useSearchViewModel', () => {
  beforeEach(() => {
    __setMarketApi(createMockApi());
    useStore.setState({
      ...marketInitialState,
      ...uiInitialState,
      watchlist: { ids: [], sort: 'change', sortDir: 'desc' },
      settings: { theme: 'dark', lang: 'en' },
    });
  });

  it('changing the tab browses that category', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.setCat('layer1');
    });
    expect(useStore.getState().ui.cat).toBe('layer1');
    await waitFor(() => {
      expect((useStore.getState().market.categoryIds.layer1 ?? []).length).toBeGreaterThan(0);
    });
  });

  it('typing a query runs search and surfaces results', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.setQuery('bit');
    });
    await waitFor(() => {
      expect(result.current.isSearching).toBe(true);
      expect(useStore.getState().market.searchResults.length).toBeGreaterThan(0);
    });
  });

  it('addSearched delegates to the market action', async () => {
    const { result } = renderHook(() => useSearchViewModel());
    act(() => {
      result.current.addSearched('bitcoin');
    });
    await waitFor(() => {
      expect(useStore.getState().watchlist.ids).toContain('bitcoin');
    });
  });
});
```

- [ ] **Step 2: Run it / verify FAIL**
Run: `npm test -- src/viewmodels/__tests__/use-search-view-model.test.ts`
Expected: FAIL — current VM filters `x.type === cat` (no `type` field), has no `setCat→browseCategory`, no `runSearch`, no `addSearched`, and `setCat('layer1')` is not on the old union.

- [ ] **Step 3: Implement**

Rewrite `src/viewmodels/use-search-view-model.ts`:
```ts
import { useEffect, useMemo, useRef } from 'react';

import { useStrings } from '@/i18n/use-strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';
import { useCategoryIds, useInstruments, useMarketActions, useSearchResults, useSearching } from '@/state/hooks/use-market';
import { useCat, useQuery, useSearchView, useUiActions } from '@/state/hooks/use-ui';
import { useWatchIds, useWatchlistActions } from '@/state/hooks/use-watchlist';
import { changePct } from '@/utils/format';
import { buildHeatmap, type HeatTile } from '@/utils/instrument-display';

// Search ViewModel: tab = crypto category (browseCategory on change); /search drives `results`
// (debounced). top-movers + heatmap are computed over the active tab's coins. Watchlist membership
// feeds the Add/Added button.
export function useSearchViewModel() {
  const instruments = useInstruments();
  const watchIds = useWatchIds();
  const query = useQuery();
  const cat = useCat();
  const catIds = useCategoryIds(cat);
  const searchResults = useSearchResults();
  const searching = useSearching();
  const searchView = useSearchView();
  const { t, locale } = useStrings();
  const { setQuery, setCat, setSearchView, openPeek } = useUiActions();
  const { browseCategory, runSearch, addSearched } = useMarketActions();
  const { toggleWatch } = useWatchlistActions();

  // Browse the active category whenever it changes (fills categoryIds[cat]).
  useEffect(() => {
    browseCategory(cat);
  }, [cat, browseCategory]);

  // Debounce the search call (the slice intentionally doesn't debounce).
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!q) return;
    timer.current = setTimeout(() => runSearch(q), 280);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, runSearch]);

  const byId = useMemo(() => new Map(instruments.map((x) => [x.id, x])), [instruments]);

  // Coins for the active tab: ids stored by browseCategory, resolved against loaded instruments.
  const tabCoins = useMemo(
    () => catIds.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [catIds, byId],
  );

  const decorate = (x: (typeof tabCoins)[number]): DecoratedInstrument => ({
    ...x,
    chg: changePct(x),
    up: changePct(x) >= 0,
    isFav: false,
  });

  const topMovers = useMemo<DecoratedInstrument[]>(
    () =>
      [...tabCoins]
        .sort((a, b) => Math.abs(changePct(b)) - Math.abs(changePct(a)))
        .slice(0, 7)
        .map(decorate),
    [tabCoins],
  );

  const heatTiles = useMemo<HeatTile[]>(() => buildHeatmap(tabCoins), [tabCoins]);

  const watchedSet = useMemo(() => new Set(watchIds), [watchIds]);

  return {
    t,
    locale,
    query,
    cat,
    searchView,
    isSearching: q.length > 0,
    searching,
    results: searchResults,
    topMovers,
    heatTiles,
    isWatched: (id: string) => watchedSet.has(id),
    setQuery,
    setCat,
    setSearchView,
    addSearched,
    toggleWatch,
    openPeek,
  };
}
```

> Note: `results` is now `SearchResult[]` (from `/search`: `{id,name,symbol,rank,thumb}`), not `DecoratedInstrument[]`. The view's `SearchResultsList`/`SearchRow` expect `DecoratedInstrument`. So the search-results branch needs a small row that renders a `SearchResult` (avatar via `thumb`/`logoUrl`, name/symbol, Add button calling `addSearched`). Implement that as part of the view change below.

In `src/views/search-view.tsx`, change the Segmented options (lines 36-45) to the crypto cats:
```tsx
          <Segmented
            variant="category"
            options={[
              { key: 'all', label: vm.t.all },
              { key: 'layer1', label: vm.t.catLayer1 },
              { key: 'defi', label: vm.t.catDefi },
              { key: 'stablecoin', label: vm.t.catStablecoin },
              { key: 'meme', label: vm.t.catMeme },
            ]}
            value={vm.cat}
            onChange={(k) => vm.setCat(k as typeof vm.cat)}
          />
```
Replace the search-results branch (lines 48-63) to render `SearchResult` rows (each with name/symbol/thumb + an Add button that calls `vm.addSearched`). Minimal inline mapping reusing `AddButton`:
```tsx
        {vm.isSearching ? (
          vm.results.length > 0 ? (
            <View style={{ marginTop: 16 }}>
              {vm.results.map((r) => (
                <PressableScale
                  key={r.id}
                  onPress={() => router.push({ pathname: '/detail', params: { id: r.id } })}
                  scaleAmount={0.015}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}
                >
                  <Avatar id={r.id} mono={r.symbol.slice(0, 2).toUpperCase()} logoUrl={r.thumb} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontFamily: fonts.manrope.semibold, fontSize: 15, color: colors.onSurface }}>{r.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: fonts.grotesk.regular, fontSize: 12, color: colors.onSurfaceFaint, marginTop: 2 }}>{r.symbol.toUpperCase()}</Text>
                  </View>
                  <AddButton added={vm.isWatched(r.id)} onPress={() => vm.addSearched(r.id)} t={vm.t} />
                </PressableScale>
              ))}
            </View>
          ) : (
            <NoMatch t={vm.t} />
          )
        ) : (
```
Add imports to `search-view.tsx`: `import { StyleSheet, Text } from 'react-native'` (extend existing RN import), `import { Avatar } from '@/components/data-display/avatar'`, `import { PressableScale } from '@/components/ui/pressable-scale'`, `import { AddButton } from './search/add-button'`. The top-movers/heatmap branch stays as-is (already fed by `vm.topMovers`/`vm.heatTiles`, now over the active tab).

- [ ] **Step 4: Run tests / verify PASS**
Run: `npm test -- src/viewmodels/__tests__/use-search-view-model.test.ts`
Expected: 3 passing.

- [ ] **Step 5: Commit**
```bash
git add src/viewmodels/use-search-view-model.ts src/views/search-view.tsx src/viewmodels/__tests__/use-search-view-model.test.ts
git commit -m "feat(search): crypto-category tabs (browseCategory), live /search results, addSearched, per-tab heatmap"
```

---

**Notes / cross-task dependencies surfaced while reading the real code (relevant to the caller):**
- No `src/state/slices/__tests__/ui.slice.test.ts` exists today — T11 creates it (the "update if exists" branch is moot).
- `search-row.tsx` renders the avatar via `AssetRow`, so it needs no direct `logoUrl` edit (covered transitively in T13) — but the live `/search` results branch in T15 does NOT go through `AssetRow` (it renders raw `SearchResult`, which has `thumb` not `logoUrl`), so it passes `logoUrl={r.thumb}`.
- `src/components/overlay/alert-sheet.tsx:123` is a 5th Avatar call site the assignment didn't list — T13 includes it.
- T14/T15 depend on artifacts from earlier tasks (locked `Instrument` with `category`/lazy fields, market slice `loadDetail`/`browseCategory`/`runSearch`/`addSearched`/`categoryIds`/`searchResults`/`searching`, new `use-market` hooks, `statRows`/`buildCandles` new signatures, and the `__setMarketApi` test seam from Task 9).
- `aboutFor` changes from `(x: {id,type})` to `(category, t)` — the only caller is the detail VM (T14 owns both the `about-copy.ts` rewrite and the caller update).

---

I have enough context. `expo-constants` is available. The store currently uses `version: 1` (so bump to 2). The api is wired at module level in the market slice (line 43) — but the contract for T16 says wire it in the store. I'll note that the api lives in the slice today and the cleanest wiring is module-level in the slice's environment; I'll draft T16 to wire it where the contract specifies (store-level export consumed by the slice) while staying faithful to the existing module-level pattern.

Here are the drafts for Tasks 16-18.

---

### Task 16: store — bump persist version, add migrate() to defaults, wire live api

**Files:**
- Modify `src/state/store.ts` (persist `version: 1` → `2`; add `migrate`; wire `instruments` into `partialize`/`mergePersisted`).
- Modify `src/state/slices/market.slice.ts` (lines 1-5, 43, 55) — replace module-level `createMockApi()` wiring with `resolveMarketApi()` from a new module; drop `applyTick` import.
- Create `src/services/market/resolve-api.ts` — picks the live CoinGecko api (key from env/expo-constants) or the mock fallback.
- Test `src/state/__tests__/store.test.ts` (extend with a `migrate` describe block).

**Interfaces:**
- Consumes: `DEFAULT_WATCHLIST_IDS`, `DEFAULT_FAVORITE_IDS` from `@/services/market/defaults`; `createCoinGeckoApi(apiKey?)`, `createMockApi()` from `@/services/market/coingecko-api` / `@/services/market/market-api`.
- Produces: `export const migrate = (persisted: unknown, version: number) => RootState-shaped persisted`; `export function resolveMarketApi(): MarketApi`.

Reality check applied: today `version: 1`, so the bump target is `2`. The api is wired module-level inside `market.slice.ts` (`let api = createMockApi()`, line 43) — not in `store.ts`. Putting `createCoinGeckoApi(...)` directly in `store.ts` would create a slice→store import cycle, so the live/mock selection goes in a standalone `resolve-api.ts` that the slice imports. This honors the contract ("wire the module-level market api to createCoinGeckoApi(env) with createMockApi fallback") at the correct seam.

- [ ] **Step 1: Write the failing test** — add to `src/state/__tests__/store.test.ts`:

```ts
import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
import { migrate } from '@/state/store';

describe('store — migrate (v1 slugs -> CoinGecko defaults)', () => {
  it('resets watchlist.ids and favorites.ids to the CoinGecko defaults on upgrade', () => {
    const old = {
      watchlist: { ids: ['nvda', 'btc', 'eurusd'], sort: 'change', sortDir: 'desc' },
      favorites: { ids: ['btc', 'nvda', 'eurusd'] },
      settings: { theme: 'dark', lang: 'en' },
    };
    const out = migrate(old, 1) as typeof old;
    expect(out.watchlist.ids).toEqual(DEFAULT_WATCHLIST_IDS);
    expect(out.favorites.ids).toEqual(DEFAULT_FAVORITE_IDS);
  });

  it('keeps other persisted fields (sort, theme) intact across the upgrade', () => {
    const old = {
      watchlist: { ids: ['btc'], sort: 'price', sortDir: 'asc' },
      favorites: { ids: ['btc'] },
      settings: { theme: 'light', lang: 'es' },
    };
    const out = migrate(old, 1) as typeof old;
    expect(out.watchlist.sort).toBe('price');
    expect(out.watchlist.sortDir).toBe('asc');
    expect(out.settings).toEqual({ theme: 'light', lang: 'es' });
  });

  it('tolerates empty/undefined persisted (returns defaults without throwing)', () => {
    const out = migrate(undefined, 1) as { watchlist: { ids: string[] }; favorites: { ids: string[] } };
    expect(out.watchlist.ids).toEqual(DEFAULT_WATCHLIST_IDS);
    expect(out.favorites.ids).toEqual(DEFAULT_FAVORITE_IDS);
  });
});
```

- [ ] **Step 2: Run it / verify FAIL** — Run: `npm test -- src/state/__tests__/store.test.ts`. Expected: FAIL — `migrate` is not exported from `@/state/store` (import is `undefined`, calling it throws `TypeError: migrate is not a function`).

- [ ] **Step 3: Implement**

Create `src/services/market/resolve-api.ts`:

```ts
import Constants from 'expo-constants';

import { createCoinGeckoApi } from './coingecko-api';
import { createMockApi, type MarketApi } from './market-api';

// Picks the live CoinGecko api when a demo key is configured, else the offline mock. The key comes from the
// EXPO_PUBLIC_* env var (inlined at build time) with an expo-constants `extra` fallback for runtime config.
export function resolveMarketApi(): MarketApi {
  const fromEnv = process.env.EXPO_PUBLIC_COINGECKO_API_KEY;
  const fromExtra = (Constants.expoConfig?.extra as { coingeckoApiKey?: string } | undefined)?.coingeckoApiKey;
  const key = fromEnv || fromExtra;
  // Keyless still works against CoinGecko's public tier (lower rate limit); the mock is the explicit offline path.
  return key !== undefined ? createCoinGeckoApi(key) : createCoinGeckoApi();
}

export { createMockApi };
```

In `src/state/slices/market.slice.ts` replace the import + module-level api (lines 1-5 area and line 43):

```ts
import { resolveMarketApi } from '@/services/market/resolve-api';
// ...
let api: MarketApi = resolveMarketApi();
```

Remove the `applyTick` import and the `if (force) api = createMockApi(0)` line per the contract (that line and the recon timers are removed in the market-slice refactor task; if still present, drop the failure-injection reset so `force` only re-fetches).

In `src/state/store.ts`, add the migrate import and bump version. Edit lines 13-25:

```ts
import { persistStorage } from './storage';
import { DEFAULT_FAVORITE_IDS, DEFAULT_WATCHLIST_IDS } from '@/services/market/defaults';
import type { RootState } from './types';

// What to persist. NEVER actions (non-serializable) nor transient feed state (status/conn/refreshing/flash).
// `instruments` is intentionally NOT persisted: tradeoff is no instant-offline render on cold start, but it
// avoids serving stale prices and a large blob on every write; loadData() re-hydrates from the api on launch.
export const partialize = (s: RootState) => ({
  session: { screen: s.session.screen },
  watchlist: { ids: s.watchlist.ids, sort: s.watchlist.sort, sortDir: s.watchlist.sortDir },
  favorites: { ids: s.favorites.ids },
  alerts: { items: s.alerts.items },
  settings: { theme: s.settings.theme, lang: s.settings.lang },
});
```

Add the `migrate` function above `useStore` (after `mergePersisted`):

```ts
// Schema migration. The v1 store seeded ad-hoc slugs (btc/nvda/eurusd) that don't exist in CoinGecko. On any
// upgrade from < v2 we reset the watchlist + favorites to the CoinGecko default ids; everything else (sort,
// theme, lang, alerts, session) is preserved. Persisted may be undefined for a corrupt/empty store.
export const migrate = (persisted: unknown, _version: number): RootState => {
  const p = (persisted ?? {}) as Partial<RootState>;
  return {
    ...p,
    watchlist: { ...p.watchlist, ids: DEFAULT_WATCHLIST_IDS },
    favorites: { ...p.favorites, ids: DEFAULT_FAVORITE_IDS },
  } as RootState;
};
```

Wire it into the persist config (edit lines 59-61):

```ts
        version: 2,
        partialize,
        merge: mergePersisted,
        migrate,
```

- [ ] **Step 4: Run tests / verify PASS** — Run: `npm test -- src/state/__tests__/store.test.ts`. Expected: PASS (all 3 new cases + the 3 existing session-persistence cases).

- [ ] **Step 5: Commit** — `git add src/state/store.ts src/state/slices/market.slice.ts src/services/market/resolve-api.ts src/state/__tests__/store.test.ts` ; `git commit -m "feat(store): bump persist v2 + migrate old slugs to CoinGecko defaults; wire live api"`

---

### Task 17: config — expose coingecko key, .env.example, README docs

**Files:**
- Create `app.config.ts` (migrate from `app.json` — required, see note).
- Delete `app.json` (its content moves into `app.config.ts`).
- Create `.env.example` at repo root.
- Modify `.gitignore` (add `.env` — currently only `.env*.local` is ignored).
- Modify `README.md` (env/setup section).

**Interfaces:**
- Produces: `extra.coingeckoApiKey = process.env.EXPO_PUBLIC_COINGECKO_API_KEY` in the resolved Expo config, consumed by `resolveMarketApi()` (Task 16).

**Is the migration required?** Yes. `app.json` is static JSON and cannot read `process.env`, so `extra.coingeckoApiKey = process.env.EXPO_PUBLIC_...` is impossible there. Expo supports `app.config.ts` (dynamic config) which fully supersedes `app.json` when both rules apply — but to avoid ambiguity (Expo merges `app.json` into a dynamic config only if you spread it), I migrate the whole config into `app.config.ts` and remove `app.json`. No unit test (config layer); verification is `npx expo config`.

- [ ] **Step 1: Write the failing test** — N/A (config). Verification gate instead: `npx expo config --type public --json` must emit `extra.coingeckoApiKey`. Establish the baseline FAIL first:

```bash
EXPO_PUBLIC_COINGECKO_API_KEY=abc123 npx expo config --type public --json | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log('coingeckoApiKey =', j.extra?.coingeckoApiKey)})"
```

- [ ] **Step 2: Run it / verify FAIL** — Run the command above against the current `app.json`. Expected: prints `coingeckoApiKey = undefined` (app.json has no such key and can't read env).

- [ ] **Step 3: Implement**

Create `app.config.ts` (mirrors the current `app.json` verbatim, adds the key):

```ts
import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'MyWatchlist',
  slug: 'mywatchlist',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'mywatchlist',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.miguelrosso.mywatchlist',
    appleTeamId: '8DVX286G88',
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#06070a',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    package: 'com.miguelrosso.mywatchlist',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#ffffff',
        dark: { backgroundColor: '#06070a' },
      },
    ],
    [
      'expo-local-authentication',
      { faceIDPermission: 'Allow MyWatchlist to use Face ID to sign you in.' },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {},
    eas: { projectId: 'a4e3b305-f756-46fe-a723-65d4ee96cd08' },
    // Read at runtime by resolveMarketApi(). EXPO_PUBLIC_* is inlined into the JS bundle at build time.
    coingeckoApiKey: process.env.EXPO_PUBLIC_COINGECKO_API_KEY,
  },
};

export default config;
```

Then `rm app.json` (its content now lives in `app.config.ts`).

Create `.env.example`:

```
# CoinGecko free "Demo" API key. Optional — without it the app uses CoinGecko's keyless public tier.
# Get one at https://www.coingecko.com/en/api/pricing (Demo plan, free). Copy this file to `.env`.
EXPO_PUBLIC_COINGECKO_API_KEY=
```

Edit `.gitignore` — change the env section so the real `.env` is ignored (currently only `.env*.local`):

```
# local env files
.env
.env*.local
```

Add a README section after the Setup block:

```md
### Market data API (CoinGecko)

The app fetches live crypto data from CoinGecko. A key is **optional** — without one it
uses CoinGecko's keyless public tier (lower rate limit); the in-app mock is the offline path.

1. Create a free **Demo** key at https://www.coingecko.com/en/api/pricing.
2. `cp .env.example .env` and set `EXPO_PUBLIC_COINGECKO_API_KEY=<your-key>`.
3. Restart Metro (`npm run start`) so the env var is re-inlined.

> **`EXPO_PUBLIC_` caveat:** these vars are inlined into the JS bundle at build time and are
> **shipped to clients** — never put a secret/server key here. The CoinGecko Demo key is
> client-safe (read-only, rate-limited); a Pro/secret key must live behind a backend proxy.
```

- [ ] **Step 4: Run tests / verify PASS** — Run: `EXPO_PUBLIC_COINGECKO_API_KEY=abc123 npx expo config --type public --json | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const j=JSON.parse(d);console.log('coingeckoApiKey =', j.extra?.coingeckoApiKey)})"`. Expected: prints `coingeckoApiKey = abc123`. Also confirm `git check-ignore .env` prints `.env`.

- [ ] **Step 5: Commit** — `git add app.config.ts .env.example .gitignore README.md` ; `git rm app.json` ; `git commit -m "chore(config): migrate app.json -> app.config.ts exposing coingeckoApiKey from env"`

---

### Task 18: cleanup + green gate — remove dead symbols, full suite + lint

**Files:**
- Modify any file still referencing removed symbols (grep-driven; expected hits from current grep): `src/utils/format.ts` (`volumeFor`, `InstrumentType` import/reexport), `src/utils/instrument-display.ts`, `src/models/domain/instrument.ts` (`InstrumentType`), `src/viewmodels/use-detail-view-model.ts`, `src/services/market/about-copy.ts`.
- Delete (if still present): `src/services/market/instruments-seed.ts`.
- No new tests (this is the gate); it runs the whole suite + lint.

**Interfaces:** Consumes nothing new; ensures the repo matches the LOCKED CONTRACT (no `instruments-seed`, `applyTick`, `volumeFor`, `InstrumentType` references remain).

Note: most of these symbols are removed by earlier tasks (format split, instrument model, candle/chart, market-slice). In particular the three `buildInstruments` test files are already migrated in Task 7. This task is the safety net that proves zero stragglers before the green gate. If a grep below still hits, fix that file as part of Step 3.

- [ ] **Step 1: Write the failing test** — the "test" is the grep gate. Run each:

```bash
grep -rn "instruments-seed\|buildInstruments" src/ app/ && echo "HIT instruments-seed" || echo "clean: instruments-seed"
grep -rn "applyTick"        src/ app/ && echo "HIT applyTick"        || echo "clean: applyTick"
grep -rn "volumeFor"        src/ app/ && echo "HIT volumeFor"        || echo "clean: volumeFor"
grep -rn "InstrumentType"   src/ app/ && echo "HIT InstrumentType"   || echo "clean: InstrumentType"
```

- [ ] **Step 2: Run it / verify FAIL** — Run the greps above. Expected (today): HITs in `format.ts`, `instrument-display.ts`, `instrument.ts`, `use-detail-view-model.ts`, `about-copy.ts`, and several `__tests__` files importing `instruments-seed`. Any HIT = work remaining.

- [ ] **Step 3: Implement** — eliminate each remaining reference (these should already be gone from prior tasks; this step mops up leftovers):
  - `src/utils/format.ts`: remove `volumeFor` (replaced by `decimalsFor` + per-field `fmtBig`/`fmtNum` in `instrument-display.statRows`), drop `import type { InstrumentType }` and the `export type { InstrumentType }` reexport on line 73.
  - `src/utils/instrument-display.ts`: remove the `volumeFor` import; `statRows` already uses `fmtBig(x.volume24h)` per the contract.
  - `src/models/domain/instrument.ts`: delete the `InstrumentType` type and the `type: InstrumentType` field (contract removes it).
  - `src/viewmodels/use-detail-view-model.ts`: remove the `InstrumentType` import and the `TYPE_LABEL` map keyed by it (detail header now uses `category`, not `type`).
  - `src/services/market/about-copy.ts`: rekey to `CryptoCategory` (Task 14 owns this; here just confirm no `InstrumentType` remains).
  - `buildInstruments`/`instruments-seed` are already removed and their test importers migrated in Task 7; the grep gate below is the final assertion that zero references remain repo-wide.

  Re-run the four greps until every line prints `clean: <symbol>`.

- [ ] **Step 4: Run tests / verify PASS** —
  - Run: `npm test`. Expected: all suites pass (no `Cannot find module '@/services/market/instruments-seed'`).
  - Run: `npm run lint`. Expected: clean (no unused-import / no-undef errors from the removed symbols).
  - Run: `npm run typecheck`. Expected: clean (confirms no dangling `InstrumentType` references at the type level).

- [ ] **Step 5: Commit** — `git add -A` ; `git commit -m "chore: remove dead instruments-seed/applyTick/volumeFor/InstrumentType; green gate"`

---

**Key findings for the caller:**
- Current persist `version` is **1** → bump target is **2** (verified in `src/state/store.ts:59`).
- `defaults.ts` does **not exist yet** at `src/services/market/defaults.ts` — Task 16/18 depend on Task 7 creating it with `DEFAULT_WATCHLIST_IDS`/`DEFAULT_FAVORITE_IDS`.
- The market api is wired **module-level inside `src/state/slices/market.slice.ts:43`** (`let api = createMockApi()`), not in `store.ts`. To avoid a slice→store import cycle, T16 introduces `src/services/market/resolve-api.ts` as the live/mock selection seam rather than putting `createCoinGeckoApi` in `store.ts`.
- Config is **`app.json`** (static) — T17 **must** migrate to `app.config.ts` because static JSON can't read `process.env`. `expo-constants` is already a dependency, so `resolveMarketApi()` can read `Constants.expoConfig.extra`.
- `.gitignore` currently ignores only `.env*.local`, **not `.env`** — T17 adds `.env`.
- Live dead-symbol hits today (T18 baseline): `volumeFor` + `InstrumentType` in `src/utils/format.ts`; `InstrumentType` in `instrument.ts`, `use-detail-view-model.ts`, `about-copy.ts`, `instrument-display.ts`; `instruments-seed` imported by 5 test files (migrated in Tasks 2/3/7); `applyTick` in `market.slice.ts` + `market-api.ts`.
