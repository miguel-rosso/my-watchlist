# 0002 — State: Zustand slices, atomic hooks, persistence

Status: accepted · Section: State

## Context

The design ships a single flat Zustand store (`design/src/store/useStore.ts`) that mirrors the prototype's `this.state` + reducers and writes each field to AsyncStorage by hand. The template mandates the opposite shape: feature **slices** with state / actions separated, `xxxInitialState` exports, **atomic hooks**, and the `persist` middleware. This section refactors the flat store into that architecture.

## Decisions

### 1. One slice per concern

| Slice | State | Notable actions |
|---|---|---|
| `session` | `screen` (`'login'\|'app'`), `hydrated` | `login` (→ `loadData`), `signOut` (→ `stopFeed`), `setHydrated` |
| `market` | `instruments`, `status`, `conn`, `refreshing`, `flash`, `categoryIds`, `searchResults`, `searching`, `browsing`, `searchError`, `browseError`, `detailError` | `loadData`, `refresh`, `pollPrices`, `startFeed`, `stopFeed`, `browseCategory`, `runSearch`, `addSearched`, `loadDetail` |
| `watchlist` | `ids`, `sort`, `sortDir`, `seeded` | `setSort` (asc/desc flip), `addWatch`, `removeWatch`, `toggleWatch`, `reorder`, `seedWatchlist` |
| `favorites` | `ids` | `toggleFav`, `reorder` |
| `alerts` | `items` (`PriceAlert[]`, type from `@/models/domain/alert`) | `setAlert`, `removeAlert` |
| `ui` | `peekId`, `alertSheet`, `range`, `chartType`, `searchView`, `cat`, `query`, `toast` | `openPeek`/`closePeek`, `openAlertSheet`/`closeAlertSheet`, `setRange`, `setChartType`, `setSearchView`, `setCat`, `setQuery`, `showToast`/`hideToast` |
| `settings` | `theme`, `lang` | `setTheme` (→ `applyTheme`), `toggleTheme`, `setLang` |

The active tab is **not** in the store — it is owned by the router (Expo Router). Cross-slice calls go through `get()` (single store); name resolution uses the `nameOf` selector (`src/state/selectors/instrument-name.ts`), shared by the watchlist/favorites/alerts slices.

### 2. Persistence via `persist`, not manual AsyncStorage

`partialize` persists only durable state: `session {screen}`, `watchlist {ids, sort, sortDir, seeded}`, `favorites {ids}`, `alerts {items}`, `settings {theme, lang}`. Nothing from `ui` is persisted (all transient; the active tab lives in the router). **`session.screen` IS persisted**, so a logged-in session survives a restart (`signOut` resets it to `login`); `session.hydrated` is not. `seeded` is persisted so the first-run green seed runs exactly once. The store key is `mywatchlist-store` (clean slate vs the template's `example-store`).

**Custom `merge`:** persist's default merge is shallow at the top level, which would replace a whole slice object with its partialized subset and wipe the non-persisted fields. `mergePersisted` spreads each persisted slice (`session`/`watchlist`/`favorites`/`alerts`/`settings`) over its current value, preserving defaults. **`migrate` (`version: 2`)** resets the saved watchlist/favorites ids to `DEFAULT_WATCHLIST_IDS`/`DEFAULT_FAVORITE_IDS` on upgrade from v1 (the old ids weren't valid CoinGecko ids), preserving sort, theme, language, alerts and session.

### 3. Theme + feed re-armed on rehydrate

`onRehydrateStorage` calls `applyTheme(settings.theme)` and `setHydrated()`. It runs on first launch with the initial state too, so the app is **dark-first** with no persisted value. If the persisted session was authenticated (`screen === 'app'`) it also kicks `marketActions.loadData()` to reload the feed. The splash gate waits on `session.hydrated`.

### 4. Feed plumbing lives outside the store; `conn` is derived from outcomes

Non-serializable feed handles are module-level in `market.slice` (must not trigger re-renders): the lazily-resolved `api` (`getApi`, swappable in tests via `__setMarketApi` — lazy because `resolveMarketApi()` throws without a key, which would crash importers), the `unsub` tick handle, an `AppState` subscription (pauses ticks while backgrounded, fires a catch-up tick on resume), the `flashTimer`, plus backoff state (`failStreak`, `refreshFailStreak`, `pollPausedUntil`, `searchSeq`, `inflightDetail`, `browsingCats`).

There is **no synthetic reconnect timer**. `conn` is DERIVED from real poll outcomes: two consecutive failures flip it to `'recon'`, any success flips it back to `'live'` (`resetBackoff`). Failures back off exponentially (`BACKOFF_BASE_MS = 30_000`, capped at 15 min) and honor a 429's `Retry-After` via `RateLimitError.retryAfterMs`. A failing pull-to-refresh uses its own streak so it never inflates the background backoff.

### 5. Toasts are localized at fire time

`showToast({ kind, titleKey, sub })` resolves `T[settings.lang][titleKey]` when fired (the same `kind` can carry different titles, e.g. remove-from-watchlist vs alert-removed), so the component just renders `kind` (icon/color) + `title` + `sub`.

### 6. Atomic hooks return primitives or the stable actions object

`src/state/hooks/use-*.ts` expose one subscription each; **derived** lists (decorated rows, search results, heatmap) are computed in ViewModels with `useMemo`, never as store selectors (which would allocate new arrays and re-render every tick).

## Consequences

- The template `counter` slice was removed; the store combines `root`, `session`, `market`, `watchlist`, `favorites`, `alerts`, `ui`, `settings`.
- 154 tests green across 28 suites (slices, atomic hooks, viewmodels, components, services).
