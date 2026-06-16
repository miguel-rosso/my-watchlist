# 0008 — Asset detail + chart scrub

Status: accepted · Section: Detail

## Decisions

- **MVVM:** `use-detail-view-model(id)` resolves the instrument, picks the series for the
  active `range`, and derives stats / about / type+market labels / fav-watch-alert state.
  `detail-view` renders; it reads the route `id` via `useLocalSearchParams`.
- **Detail is a route** (native push, `slide_from_right`), not an overlay — free back
  gesture + Android back button.
- **Parallax hero:** a single `scrollY` shared value fades the hero and translates it
  `0.4×` on scroll. The hero price counts up from 0 on open (`useCountUp`) then tracks
  live; it flashes on tick.
- **Chart scrub:** a Gesture Handler `Pan` over the chart maps `x → scrubIndex`.
  `activeOffsetX`/`failOffsetY` let a vertical drag scroll instead, and it scrubs from
  `onStart` (after horizontal intent), not `onBegin`. Scrubbing drives a local
  `scrubIdx` that: moves the crosshair (passed into `DetailChart`/`CandleChart`), updates
  the hero price + % live, shows the date label, and—in candle mode—an OHLC read-out
  (`buildCandles[idx]`).
- **Line draw-on** replays when `animateKey = id:range` changes. **Range tabs** use the
  gold `Segmented` `range` variant; **line/candle** toggle is an icon pair.
- **Stats grid** is a 2-col flex-wrap with hairline borders (border-box keeps `50%`
  cells aligned). **About** + 2 **latest news** reuse `NewsList`.
- **Sticky top bar** (GlassBar): back · symbol · alert bell (fills when an alert exists)
  · star. **Bottom CTA** toggles watchlist — gold "Add" or red-outline "Remove".

## Consequences

- The alert bell opens the alert sheet (`openAlertSheet`); the sheet overlay is mounted
  in 0009. Type-checks, lints clean.
