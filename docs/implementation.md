# MyWatchlist — current implementation

A snapshot of what's built and where it lives. Pairs with the per-section decision
records in [`decisions/`](decisions) and the design brief in [`assignment.md`](assignment.md).

## Status

All design screens are implemented except drag-to-reorder (deferred — see 0005/0007 and
the README). Type-check, lint and the Jest suite are green; the full module graph bundles
for iOS via `expo export`.

## Layered map

| Layer | Path | What's there |
|---|---|---|
| Routes | `app/` | `_layout` (providers, Stack, auth gate, overlays), `(tabs)/` (index/search/favorites + `_layout` with custom TabBar), `detail`, `profile` |
| Views | `src/views/` | `splash`, `login`, `watchlist`, `search`, `favorites`, `detail`, `profile` |
| ViewModels | `src/viewmodels/` | `use-login`, `use-watchlist`, `use-search`, `use-favorites`, `use-detail`, `use-profile` |
| State | `src/state/` | slices: `session`, `market`, `watchlist`, `favorites`, `alerts`, `ui`, `settings`, `root`; atomic hooks in `state/hooks/`; `store.ts` (persist), `storage.ts` |
| Services | `src/services/market/` | `market-api.ts` (seam + mock + tick), `instruments-seed.ts` (18 assets + deterministic history + about/news) |
| Utils | `src/utils/` | `format.ts`, `chart.ts` (pure, prototype math), `cn.ts`, `dev-log.ts`, `haptics.ts` |
| Models | `src/models/domain/` | `instrument.ts` (`Instrument`, `Range`, `DecoratedInstrument`) |
| Theme | `src/theme/` | `tokens.ts` (gradients/type/spacing), `apply-theme.ts`, `use-theme-colors.ts`; colors in `global.css` |
| i18n | `src/i18n/` | `strings.ts` (EN/ES), `use-strings.ts` |
| Components | `src/components/` | avatar, glass-bar, sparkline, detail-chart, candle-chart, glow-backdrop, swipe-row, odometer, marquee, segmented, heatmap, skeleton, toast, ticker, asset-row, summary-card, news-list, live-dot, profile-avatar, tab-bar, alert-sheet, peek, use-count-up, ui/pressable-scale |

## State shape (Zustand)

- `session` `{ screen, hydrated }` — login/app + rehydration gate.
- `market` `{ instruments, status, conn, refreshing, flash }` — feed; `loadData/refresh/
  tick/startFeed/stopFeed`. Feed timers/api are module-level (non-serializable).
- `watchlist` `{ ids, sort, sortDir }` — `setSort` (asc/desc flip), `add/remove/toggle`,
  `reorder`.
- `favorites` `{ ids }` — `toggleFav`, `reorder`.
- `alerts` `{ items }` — `setAlert`, `removeAlert`.
- `ui` `{ peekId, alertSheet, range, chartType, searchView, cat, query, toast }` — overlays,
  filters, toast (resolved + localised at fire time).
- `settings` `{ theme, lang }` — `setTheme` → `applyTheme`, `setLang`.

**Persisted** (`partialize`): watchlist (ids/sort/dir), favorites (ids), alerts (items),
settings (theme/lang). A custom `merge` deep-merges per slice; `onRehydrateStorage`
applies the theme (dark-first) and releases the splash. The router owns the active tab.

## Behavior implemented

- **Live ticks** every 5s (±0.2% drift, 750ms green/red flash, sparkline shift) + a
  live↔reconnecting simulator (2.6s every 24–40s).
- **Watchlist:** marquee ticker, breathing sentiment glows, collapsing header on scroll,
  24h summary (count-up avg, gainers bar, LIVE/RECON), sort pills (asc/desc chevron),
  swipe rows (favorite/remove), tap → detail, long-press → peek, news, gold
  pull-to-refresh, skeleton/error/empty.
- **Search:** category filter; idle TOP MOVERS as list or heatmap (top-2 span 2 cols);
  name/symbol filtering; Add/Added button; no-match state.
- **Favorites:** same row, no swipe; star removes; empty state.
- **Detail:** parallax hero (count-up price + pill), line/candle toggle, 1D/1W/1M/1Y,
  stroke-dash draw-on, Pan scrub (crosshair + live hero + date + OHLC), hairline stats
  grid, about, news, add/remove CTA, sticky glass top bar (back/bell/star).
- **Overlays:** custom price-alert bottom sheet (stepper, quick set, drag-to-dismiss),
  long-press peek (mini sparkline + 4 actions), global toast.
- **Profile:** identity, EN/ES language with flags + check, appearance toggle, sign out.
- **i18n + theming:** every string EN/ES; dark/light flips the whole app live.

## Testing

`jest-expo` + RNTL. Tests per layer: `utils` (format, chart), slices (watchlist,
favorites, settings), ViewModel (watchlist), component (segmented), plus the template's
`cn`/`button`. Slice/VM tests use fake timers (the toast schedules a 2.1s timeout) and
seed the singleton store in `beforeEach`. Component tests mock `useThemeColors` (Uniwind
CSS vars aren't processed under Jest) and assert by text/role, never styles.

## Extending to a real backend

Replace the body of `createMockApi` in `services/market/market-api.ts` with a REST +
WebSocket implementation, keeping `getInstruments()` / `subscribe(onTick)`. Map the DTO
to the `Instrument` domain type there. Nothing above the service layer changes.
