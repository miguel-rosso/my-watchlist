# 0006 — Search tab

Status: accepted · Section: Search

## Decisions

- **MVVM:** `use-search-view-model` reads instruments + filters; `search-view` renders.
- **One category filter, two modes.** The category pills (`Segmented`, All/Crypto/
  Stocks/Forex — keys map to instrument `type`) filter both the idle and typing states.
- **Idle = TOP MOVERS** with a list/heatmap toggle (`searchView` in the ui slice):
  - **List:** top-7 by `|%change|`, each a shared `AssetRow` (no sparkline) + an
    Add/Added button.
  - **Heatmap:** `buildHeatmap` over the filtered set → the `Heatmap` grid (top-2 span
    two columns), width derived from `useWindowDimensions`.
- **Typing** filters by name OR symbol (case-insensitive) within the category; shows the
  same rows, or a **no-match** empty state. The search field has a magnifier and a clear
  (×) button.
- **Add/Added button** toggles watchlist membership via `watchlistActions.toggleWatch`
  (which also fires the toast); it pops (scale) when it flips to Added and shows a check.
- Derived lists (`results`, `topMovers`, `heatTiles`) are `useMemo`'d in the ViewModel,
  keyed on flash so prices stay live without re-sorting per tick beyond what's needed.

## Consequences

- Tapping a row/tile opens detail; the Add button adds without navigating. Type-checks,
  lints clean.
