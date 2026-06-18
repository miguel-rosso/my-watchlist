# API & real-time data

How MyWatchlist gets prices and chart data. The source is the **CoinGecko** public API (free demo tier), reached
through one provider-agnostic interface so the rest of the app never talks to HTTP directly.

**Where it lives:** `src/services/market/` (`market-api.ts` = the contract, `providers/coingecko-api.ts` = the live
client, `resolve-api.ts` = which client to use) · `src/state/slices/market.slice.ts` (orchestrates fetching + the live
feed) · `src/models/dto/*` (raw CoinGecko shapes) · `src/models/domain/instrument.ts` (the clean type the app uses).

Concrete clients live under `providers/` so a second backend is just a new file there — see "Swapping providers".

## The seam: one interface, one real client

`market-api.ts` declares the `MarketApi` interface — `getMarkets`, `search`, `getCandles`, `getHistory`, `getDetail`
and `subscribe` — plus `RateLimitError`, the provider-agnostic 429 signal any client throws. The live implementation
is `createCoinGeckoApi()` in `providers/coingecko-api.ts`; it is the only file that touches `*DTO` types and does the
DTO → domain mapping (snake_case + nullables in, a clean `Instrument` out).

A **test double** with the same interface lives in `src/test-utils/mock-market-api.ts` and is injected into the slice
during tests via `__setMarketApi(...)`. It is not part of the production app.

## A key is required

`resolveMarketApi()` reads `EXPO_PUBLIC_COINGECKO_API_KEY` (an env var inlined at build time, with an
`expo-constants` `extra` fallback for runtime config). If the key is missing or blank it **throws** a clear error —
the app does not silently fall back to fake data. With a key it returns `createCoinGeckoApi(key)`, which sends the key
on every request via the `x-cg-demo-api-key` header.

The slice resolves the client **lazily** (`getApi()` caches `resolveMarketApi()` on first use), so importing the slice
never throws; the key is only needed once the feed actually starts.

## The live feed (real-time prices)

After login, `loadData()` hydrates the watchlist + favorites in one `getMarkets({ ids })` call and starts the feed.
From then on `subscribe()` drives a tick **every 30 s** (`POLL_MS = 30_000`) that calls `pollPrices()`:

- It re-fetches prices with `sparkline: false` (the heavy 7-day array is dropped — only prices/stats are needed).
- It is **silent**: it merges fresh numbers without touching the `refreshing` flag, so no spinner appears.
- A changed price sets a per-row **flash** (`up`/`down`), cleared 750 ms later — that's the green/red blink in the UI.
- Ticks are skipped while the app is backgrounded; coming back to the foreground fires one immediate catch-up tick.

**Pull-to-refresh** (`refresh()`) is the manual version of the same fetch, but it does flip `refreshing` to drive the
`RefreshControl` spinner.

## Staying healthy under rate limits

The connection state `conn` is **derived from outcomes**, not a timer: two consecutive poll failures flip it to
`recon` (reconnecting), and any success resets it to `live`. On failure the poll backs off exponentially, capped at
**15 minutes**, and a `429` is honored exactly — `RateLimitError` carries the `Retry-After` header so the poll pauses
for precisely that long. A failing pull-to-refresh uses its own streak so it never inflates the background backoff.

## Charts and search

- **Row sparkline:** CoinGecko's real 7-day price array, downsampled to **24 points** (`sampleSpark`).
- **Detail chart:** `loadDetail(id, range)` fetches, in parallel (`Promise.allSettled`), the candles
  (`/coins/{id}/ohlc`), the price + volume history (`/coins/{id}/market_chart`) and the metadata (`/coins/{id}`).
  Ranges are `1D | 1W | 1M | 1Y` (`RANGE_DAYS` → days `1 / 7 / 30 / 365`). Each range is cached on the instrument and
  in-flight requests are de-duplicated, so re-opening the same range is instant and never double-fetches.
- **Search / browse:** `search(query)` hits `/search`; category browse uses `getMarkets({ category })` passing a
  **domain key** (`layer1`, `defi`, `stablecoin`, `meme`, `exchange`). The CoinGecko adapter maps it to the provider
  slug via its own `CATEGORY_SLUGS` — that vocabulary stays inside the provider. "All" is just the top coins by cap.

## Swapping providers

To use a different backend, add a `providers/<name>-api.ts` that implements `MarketApi` (mapping the provider's payload
to `Instrument` and translating domain category keys to its own vocabulary), then return it from `resolveMarketApi()`.
Nothing above the service layer changes — the slice, viewmodels and views are provider-agnostic by design.
