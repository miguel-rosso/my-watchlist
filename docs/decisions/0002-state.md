# 0002 — State: Zustand slices, atomic hooks, persistence

Status: accepted · Section: State

## Context

The design ships a single flat Zustand store (`design/src/store/useStore.ts`) that
mirrors the prototype's `this.state` + reducers and writes each field to AsyncStorage
by hand. The template mandates the opposite shape: feature **slices** with state /
actions separated, `xxxInitialState` exports, **atomic hooks**, and the `persist`
middleware. This section refactors the flat store into that architecture.

## Decisions

### 1. One slice per concern

| Slice | State | Notable actions |
|---|---|---|
| `session` | `screen`, `hydrated` | `login` (→ `loadData`), `signOut` (→ `stopFeed`), `setHydrated` |
| `market` | `instruments`, `status`, `conn`, `refreshing`, `flash` | `loadData`, `refresh`, `tick`, `startFeed`, `stopFeed` |
| `watchlist` | `ids`, `sort`, `sortDir` | `setSort` (asc/desc flip), `add/remove/toggleWatch`, `reorder` |
| `favorites` | `ids` | `toggleFav`, `reorder` |
| `alerts` | `items` | `setAlert`, `removeAlert` |
| `ui` | `tab`, `detailId`, `peekId`, `alertSheet`, `range`, `chartType`, `searchView`, `cat`, `query`, `toast` | overlay/filter setters, `showToast` |
| `settings` | `theme`, `lang` | `setTheme` (→ `applyTheme`), `toggleTheme`, `setLang` |

Cross-slice calls go through `get()` (single store), e.g. `watchlistActions.addWatch`
calls `uiActions.showToast` and reads `market.instruments` for the asset name.

### 2. Persistence via `persist`, not manual AsyncStorage

`partialize` persists only durable state: `watchlist {ids,sort,sortDir}`,
`favorites {ids}`, `alerts {items}`, `settings {theme,lang}`, `ui {tab}`. The
prototype's per-key `localStorage` writes are dropped — the middleware is cleaner and
is the template convention. `screen` is intentionally **not** persisted (always boot
to login); instruments/overlays/toast are transient.

**Custom `merge`:** persist's default merge is shallow at the top level, which would
replace the whole `ui` object with `{ tab }` and wipe the other defaults. We provide a
`merge` that spreads each persisted slice over its current value, preserving
non-persisted fields. Store renamed to `mywatchlist-store` (clean slate vs the
template's `example-store`).

### 3. Theme applied on rehydrate

`onRehydrateStorage` calls `applyTheme(settings.theme)` and `setHydrated()`. It also
runs on first launch with the initial state, so the app is **dark-first** with no
persisted value. The splash gate waits on `session.hydrated`.

### 4. Feed plumbing lives outside the store

`api`, `unsub`, and the flash / reconnect timers are module-level in `market.slice`
(non-serializable, must not trigger re-renders) — mirroring the prototype. The
reconnect simulator (live→recon 2.6s every 24–40s) is implemented in `startFeed`.

### 5. Toasts are localized at fire time

`showToast({ kind, titleKey, sub })` resolves `T[settings.lang][titleKey]` when fired
(the same `kind` can carry different titles, e.g. remove-from-watchlist vs
alert-removed), so the component just renders `kind` (icon/color) + `title` + `sub`.

### 6. Atomic hooks return primitives or the stable actions object

`src/state/hooks/use-*.ts` expose one subscription each; **derived** lists (decorated
rows, search results, heatmap) are computed in ViewModels with `useMemo`, never as
store selectors (which would allocate new arrays and re-render every tick).

## Consequences

- The template `counter` slice stays for now (still wired to the template home
  screen); it and the template screens are removed when the app shell is replaced
  (section 0004).
- 25 tests green (incl. a new `watchlist.slice` test covering add/remove/sort/reorder
  + localized toast). Lingering toast `setTimeout(2100)` shows a Jest open-handle
  warning — addressed with fake timers in the test section.
