# 0008 — Asset detail + chart scrub

Status: accepted · Section: Detail

## Decisions

- **MVVM:** `use-detail-view-model(id)` resolves the instrument, lazily loads per-range candles/history/about via `loadDetail`, picks the series for the active `range` (default `1W`), and derives stats / about / category labels / fav-watch-alert state. It reads the route `id` via `useLocalSearchParams`.
- **Decomposed view.** `detail-view.tsx` is a thin shell; the sub-components live in `src/views/detail/`: `detail-top-bar`, `detail-hero`, `detail-chart-frame`, `stats-grid`, `watch-cta`, plus the view-local hook `use-detail-chart.ts` that owns the scrub gesture, crosshair geometry, count-up, and all derived scrub/display values.
- **Detail is a route** (native push, `slide_from_right`), not an overlay — free back gesture + Android back button.
- **Parallax hero:** a single `scrollY` shared value fades the hero and translates it `0.4×` on scroll. The hero price counts up from 0 on open (700ms, gated 720ms) then tracks live; it flashes on tick.
- **Chart scrub** (in `use-detail-chart`): a Gesture Handler `Pan` (`activeOffsetX([-6,6]).failOffsetY([-12,12])`, scrubbing from `onStart`) maps `x → scrubIdx`, normalized for the chart's `p=8` viewBox inset (`CHART_INSET = 8/320`). A vertical drag scrolls instead. Scrubbing moves the crosshair (passed into `DetailChart`/`CandleChart`), updates the displayed price + % live, shows the real timestamp label (`historyTimes` for line, candle `t` for candle), and — in candle mode — an OHLC chip from `scrubCandle` (`buildCandles(bars, vols)[scrubIdx]`). The displayed % is range-aware: 1D uses the 24h base, 1W/1M/1Y derive from the series start, candle mode has its own branch.
- **Line draw-on** replays when `animateKey = id:range` changes. **Range tabs** use the gold `Segmented` `range` variant; **line/candle** toggle is an icon pair.
- **Stats grid** is a 2-col flex-wrap with hairline borders (border-box keeps `50%` cells aligned). **About** (with the `aboutFor` per-category fallback from `src/utils/about-copy.ts`) + 2 **latest news** (`NewsList count={2}`).
- **Sticky top bar** (GlassBar): back · symbol · alert bell (fills when an alert exists) · star — bell/star fill use `colors.primary`. **Watch CTA** sits inline at the end of the scroll (not pinned): gold "Add" or red-outline "Remove".

## Consequences

- Per-range series are cached on the instrument and in-flight requests are de-duplicated (`inflightDetail` Set keyed `id:range` in `loadDetail`), so re-opening a range is instant. The alert bell opens the alert sheet (`openAlertSheet`); the sheet overlay is mounted in 0009. The `PriceAlert` type lives in `src/models/domain/alert.ts`. Type-checks, lints clean.
