# MyWatchlist — Real Crypto Data via CoinGecko

**Date:** 2026-06-17
**Status:** Approved for implementation (pending final spec review)
**Branch:** `feat/coingecko-crypto-data`
**Goal:** Replace the mock data layer with **real crypto market data** from the CoinGecko API,
behind the existing `MarketApi` seam, without changing the MVVM architecture. The app moves from
*multi-asset simulated* → *crypto-only, 100% real* with real-time updates via 5s polling. App
features that were "stock-shaped" are adapted so they make sense for crypto.

## Why crypto-only (locked decision)

No single **free** public API covers crypto + stocks + forex with both real-time updates **and**
real chart history. Verified June 2026:

- **Finnhub** free: `/stock/candle` returns **403** (premium since 2024) → no real chart history
  for stocks. Breaks the existing line/candle charts.
- **Twelve Data** free: 8 credits/min, **no WebSocket** → a ~15-symbol quote = 15 credits, so the
  watchlist cannot refresh faster than ~every 2 min. Kills the "update every 5s" requirement; you
  would re-simulate movement between polls.
- **CoinGecko** free Demo plan (free demo key, no card; 100 req/min, 10k/month) fills the **entire**
  app data contract for crypto with one provider.

User accepted narrowing scope to crypto and is fine adapting which instruments/labels appear, as
long as the Search grouping and the charts still make sense.

## Locked decisions

- **Provider:** CoinGecko only. REST-only → real-time = **5s polling** of one batched
  `/coins/markets` call (no WebSocket; CoinGecko has none on any plan).
- **Avatars:** real coin logos (`image` field), with the current gradient + monogram as fallback.
- **Search tabs:** `All / Layer 1 / DeFi / Stablecoins / Memes` (asset-class tabs no longer apply).
- **Default watchlist:** ~12 top coins by market cap — `bitcoin, ethereum, solana, ripple, cardano,
  dogecoin, binancecoin, avalanche-2, chainlink, polkadot, tron, litecoin`.
- **Key handling:** `EXPO_PUBLIC_COINGECKO_API_KEY` via `.env` (gitignored) + app config extra;
  header `x-cg-demo-api-key`. App still works **keyless** (IP rate-limited) so it never hard-breaks.

## CoinGecko endpoints (verified field shapes)

| Need | Endpoint | Key fields used |
|---|---|---|
| Batch quotes + spark + logo | `GET /coins/markets` | `id, symbol, name, image, current_price, market_cap, market_cap_rank, total_volume, high_24h, low_24h, price_change_percentage_24h, circulating_supply, ath, ath_change_percentage, sparkline_in_7d` (params: `vs_currency=usd, ids, category, sparkline=true, price_change_percentage=1h,24h,7d`) |
| Browse by category | `GET /coins/markets?category=<slug>` | same shape; slug resolved from `/coins/categories/list` |
| Real candles | `GET /coins/{id}/ohlc?days=<1\|7\|30\|365>` | `[t, o, h, l, c]` (no volume; auto-granularity) |
| Line series + volume bars | `GET /coins/{id}/market_chart?days=<n>` | `prices[]`, `total_volumes[]` |
| About copy | `GET /coins/{id}` | `description.en` |
| Search | `GET /search?query=` | coins: `id, name, symbol, market_cap_rank, thumb, large` (no price → hydrate on add) |

Range → `days` map: `1D→1` (30m candles), `1W→7` (4h), `1M→30` (4h), `1Y→365` (4d).

## Domain model changes (`src/models/domain/instrument.ts`)

Keep `id, name, symbol, price, base, dp, spark, history`. Changes:

- **Replace** `type: InstrumentType` → `category: CryptoCategory`
  (`'layer1' | 'defi' | 'stablecoin' | 'meme' | 'exchange' | 'other'`). Drives Search grouping.
- **Add real stat fields:** `marketCap, marketCapRank, volume24h, high24h, low24h, ath,
  athChangePct, circulatingSupply`.
- **Add** `logoUrl: string` (real logo) and `description?: string` (lazy "about").
- **Real candles:** new `Candle { t: number; o: number; h: number; l: number; c: number }` and
  `candles?: Partial<Record<Range, Candle[]>>` (lazy-loaded on Detail). Volume bars come from
  `market_chart.total_volumes` aligned to the line series.
- `base` is derived per fetch: `base = current_price / (1 + price_change_percentage_24h / 100)`.
  This keeps `changePct`, `decorateRows`, `sortIds`, and the summary **untouched**.

## App adaptations for crypto

- **Search tabs (`ui.slice` `Cat`):** asset classes → crypto categories. **`All`** fetches top
  coins by market cap (`/coins/markets?order=market_cap_desc&per_page=50`, no `category`); each
  other tab lazily fetches `/coins/markets?category=<slug>` (cached). Category slugs resolved once
  from `/coins/categories/list`. Heatmap/top-movers operate over the browsed tab's set (≥8 coins per
  tab keeps the heatmap span-2 featured tiles working; `per_page=50` for `All` guarantees this).
- **Detail stats grid (`statRows`):** `Open / Day High/Low / 52w High/Low / Volume` →
  **`Market Cap (+rank) / 24h Volume / 24h High / 24h Low / ATH (+% from ATH) / Circulating Supply`**.
  All available from `/coins/markets` (no extra call).
- **About:** real `description.en` (HTML-stripped, truncated) with a per-category generic fallback.
- **Avatars (`avatar.tsx`):** render `logoUrl` via `Image`; on load error fall back to gradient +
  monogram. The fixed 18-entry `ASSET_GRADIENTS` map → a gradient **derived from the id** (stable
  for any coin).
- **Labels:** subtitle = category label ("Layer 1", "DeFi", …); "market open" copy = always
  "24/7 market". Delete `volumeFor()` (volume is real now).

## Service layer — the seam (`src/services/market/`)

Widen `MarketApi` to real needs:

```ts
interface MarketApi {
  getInstruments(ids: string[]): Promise<Instrument[]>;   // /coins/markets batch
  pollPrices(ids: string[]): Promise<Instrument[]>;        // light refresh (price/spark/base)
  getByCategory(slug: string): Promise<Instrument[]>;      // browse in Search
  search(query: string): Promise<SearchResult[]>;          // /search
  hydrate(ids: string[]): Promise<Instrument[]>;           // add a searched coin
  getCandles(id: string, range: Range): Promise<Candle[]>; // /coins/{id}/ohlc
  getHistory(id: string, range: Range): Promise<{ closes: number[]; volumes: number[] }>;
  getDetail(id: string): Promise<{ description: string }>; // /coins/{id}
  subscribe(onTick: () => void): () => void;               // 5s timer → pollPrices
}
```

- **New** `src/services/market/coingecko-api.ts`: `createCoinGeckoApi(apiKey?)` implementing the
  interface + **DTO→domain mapping** (mapping lives here per the project rule).
- **DTOs** in `src/models/dto/`: `coin-market.dto.ts`, `coin-ohlc.dto.ts`, `coin-detail.dto.ts`,
  `coin-search.dto.ts` (snake_case, nullable, `XxxDTO`).
- `createMockApi` stays (implements the same interface) for tests/offline; it is no longer the
  default source. `applyTick` (random drift) is **deleted** from the live path.
- `instruments-seed.ts` → `defaults.ts`: just the default watchlist id list + the category-slug map.
  No more fabricated histories.
- `about-copy.ts` → fallback-only (per-category generic sentence).

## State / feed (`src/state/`)

- **`market.slice`:** the feed becomes a real 5s poll. `subscribe` = `setInterval(5s)` →
  `pollPrices(watchlistIds)` → merge `current_price` + `spark` + recompute `base`; compute `flash`
  by comparing new vs previous price. 1 call / 5s = 12/min (< 100/min).
- **`conn` (live/recon):** derived from poll outcomes (success → live, failure → recon while
  retrying). The fake 24–40s timer and the artificial ~16% failure injection are removed; errors
  are real network errors → `status: 'error'` + real retry.
- **`instruments` shape:** from a single array → a **map keyed by id**, merging watchlist coins +
  category-browsed coins + hydrated search results. Watchlist/Detail/Search read from the map.
- **Search:** in-memory substring filter → `/search` (debounced) + hydrate-on-add. Client substring
  stays as a fallback over already-loaded coins.
- **Detail:** lazy `getCandles` / `getHistory` / `getDetail` on open, cached by `id + range`.

## Config, key, offline

- `.env` (gitignored) holds `EXPO_PUBLIC_COINGECKO_API_KEY`; read via app config `extra`. Header
  `x-cg-demo-api-key` when present; otherwise keyless calls (works, stricter IP limit).
- **Honest limitation (README):** `EXPO_PUBLIC_*` is embedded in the JS bundle — not a real secret.
  Acceptable for a free demo key; the production-grade alternative (a thin proxy) is out of scope.
- **Offline:** deferred (out of scope). `partialize` intentionally excludes `instruments` (only
  user state — watchlist/favorites/settings — is persisted). A "last good snapshot" cache can be
  added later without touching the seam.

## Persistence migration (`store.ts`)

Persisted watchlist/favorites ids are old slugs (`btc`, `nvda`, …) that do not exist in CoinGecko.
Bump persist `version` and add a `migrate` that resets `watchlist` + `favorites` to the new crypto
defaults on upgrade. (Do **not** attempt to map old slugs — `nvda`/`aapl`/`eurusd` have no crypto
equivalent.)

## Loading / error / empty

Unchanged UX (skeletons, error-with-retry, empty), now fed by real fetch/poll outcomes.
Pull-to-refresh = real re-fetch. Rate-limit (HTTP 429) handled as a transient error with backoff.

## Rate-limit budget

- Watchlist poll: 1 batched call / 5s = 12/min, 720/hr. 10k/month ≈ ~14 hr of continuous
  foreground polling. Poll only while foregrounded + watchlist visible; pause on background/blur.
- Detail open: 3 calls (ohlc + market_chart + detail), cached.
- Search: 1 `/search` per debounced query; 1 hydrate per add.

## Testing

- `coingecko-api.test.ts`: `fetch` mocked; assert DTO→domain mapping (price, base from pct, spark
  sampling, candle/volume mapping, category tagging, logo url).
- Slice / ViewModel / component tests keep using `createMockApi` (no network). Update tests that
  reference the old seed data or the `type` field.
- Reset store between tests as today.

## Files touched (summary)

**New:** `models/dto/coin-market.dto.ts`, `coin-ohlc.dto.ts`, `coin-detail.dto.ts`,
`coin-search.dto.ts`; `services/market/coingecko-api.ts`; `services/market/defaults.ts`.
**Changed:** `models/domain/instrument.ts`; `services/market/market-api.ts`,
`about-copy.ts`; `state/slices/market.slice.ts`, `ui.slice.ts`; `state/store.ts`;
`utils/format.ts`, `instrument-display.ts`, `chart.ts`; `components/data-display/avatar.tsx`;
`i18n/strings.ts`; detail + search viewmodels/views; `app.config.*` / `.env` / `README`; tests.
**Removed:** `applyTick` from the live path; `volumeFor`; fabricated history/OHLC in seed.

## Out of scope

- WebSocket / sub-second streaming (would require adding Binance).
- Stocks / forex / commodities / indices.
- Firing price alerts (the alerts slice stays stored-only, as today).
- A backend proxy for the API key.

## Open defaults (decided unless changed in review)

- Search tabs: the 5 above (no "Exchange tokens" tab; `exchange` still tagged for fallback copy).
- Default watchlist: the 12 coins above.
