# 0006 — Search tab

Status: accepted · Section: Search

## Decisions

- **MVVM:** `use-search-view-model` reads search/browse state + derives lists; `search-view` renders.
- **Category pills are crypto domain categories.** The pills (`Segmented`) are All / Layer 1 / DeFi / Stablecoin / Meme / Exchange (keys `all|layer1|defi|stablecoin|meme|exchange`, the domain `CryptoCategory`). Changing the pill calls `marketActions.browseCategory(cat)`, which fetches `getMarkets({ category })` server-side; the provider translates the domain key to CoinGecko's slug (`layer1`→`layer-1`, `defi`→`decentralized-finance-defi`, …). `all` fetches the top 50 by market cap. Results are cached per category in `categoryIds`.
- **Where the state lives.** The list/heatmap toggle (`searchView`, values `'list'|'map'`) is in the **ui slice**. All data state — `searchResults`, `searching`, `browsing`, `categoryIds`, `searchError`, `browseError` — lives in the **market slice**, since browse and search both hit the same `MarketApi`.
- **Idle = TOP MOVERS** with a list/heatmap toggle:
  - **List:** `topMovers` = the active category's coins (`categoryIds[cat]`, decorated) sorted by `|%change|`, top-7, each a shared `AssetRow` + an Add/Added button. The idle surface has its own browse spinner, a retry error state, and a no-data state.
  - **Heatmap:** `buildHeatmap(tabCoins)` → the `Heatmap` grid, width derived from `useWindowDimensions`.
- **Typing runs server-side.** The field debounces (280ms) into `marketActions.runSearch`, which calls `api.search(q)` with a `searchSeq` "newest wins" guard (a stale response can't clobber a newer one). Results render as a lightweight row (avatar · name · `SYMBOL/USD` · Add button), independent of the active category. States: spinner while `searching`, a retry `LoadError` on `searchError`, else the rows or a `NoMatch` empty state. The field has a magnifier and a clear (×) button.
- **Add behavior differs by surface.** Idle/top-movers rows toggle membership via `watchlistActions.toggleWatch` (which also toasts); search-result rows use `addSearched` (add-only — it hydrates the row, then `addWatch`), since a freshly-searched coin may not be loaded yet.
- Derived lists (`topMovers`, `heatTiles`) are `useMemo`'d in the ViewModel; `searchResults` passes through from the store.

## Consequences

- Tapping a row/tile opens detail; the Add button adds without navigating. Type-checks, lints clean.
