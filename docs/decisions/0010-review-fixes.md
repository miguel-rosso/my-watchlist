# 0010 — Adversarial review + fixes

Status: accepted · Section: Review

## Context

A multi-agent review workflow (5 dimensions — architecture, state, RN runtime, fidelity, bugs — each finding then verified by a skeptical refute-by-default agent) audited the implementation. 12 raw findings → **7 confirmed**, 5 refuted as false positives. All 7 were fixed. (File paths below reflect the later view decomposition / folder moves.)

## Fixes

| # | Sev | File | Issue → fix |
|---|---|---|---|
| 1 | med | `views/detail-view.tsx` | `useAnimatedScrollHandler` was attached to a **plain `ScrollView`**, so `scrollY` never updated and the hero parallax/fade was dead → switched to `Animated.ScrollView`. |
| 2 | low | `views/detail/use-detail-chart.ts` | Scrub x→index ignored the chart's `p=8` viewBox inset, offsetting the crosshair at the edges → normalise the gesture x to the inner range (`CHART_INSET = 8/320`). |
| 3 | low | `views/detail/use-detail-chart.ts` | Scrubbed % was computed vs the 24h `base` for all ranges (misleading on 1W/1M/1Y) → compute range-aware (`restingPct`/`displayPct`): 1D vs the 24h base, 1W/1M/1Y vs the series start, with a candle-mode branch. |
| 4 | low | `components/overlay/alert-sheet.tsx` | Dismiss `Pan` had no axis constraint, competing with the input/buttons → `.activeOffsetY([8, 9999]).failOffsetX([-12, 12])`. |
| 5 | low | `components/overlay/alert-sheet.tsx` | Empty/invalid input saved a `$0` alert → validate `value > 0`, disable "Set alert" when invalid. |
| 6 | low | `state/slices/market.slice.ts` | First-run ids didn't match the seeded active sort (% change ↓) → the first-run seed now picks gainers at runtime (filter + sort by % change ↓ in `loadData`, gated by the `seeded` flag); default sort is `change`/`desc` so the pill matches. |
| 7 | low | `state/slices/session.slice.ts` | `signOut` wrote a phantom `ui.detailId` (removed in 0004) → dropped the dead write; `signOut` now resets `ui` to `{ peekId, alertSheet, toast }`. |

## Refuted (kept as-is)

The verifier rejected 5 findings as non-issues (e.g. claims already handled by guards, or stylistic). Notably, drag-to-reorder was explicitly out of scope for the review (later shipped, see 0005/0007).

## Outcome

Type-check, lint, and the 154-test suite (28 suites) stay green; the iOS bundle re-validated via `expo export`.
