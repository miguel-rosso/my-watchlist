# 0010 — Adversarial review + fixes

Status: accepted · Section: Review

## Context

A multi-agent review workflow (5 dimensions — architecture, state, RN runtime,
fidelity, bugs — each finding then verified by a skeptical refute-by-default agent)
audited the implementation. 12 raw findings → **7 confirmed**, 5 refuted as false
positives. All 7 were fixed.

## Fixes

| # | Sev | File | Issue → fix |
|---|---|---|---|
| 1 | med | `views/detail-view.tsx` | `useAnimatedScrollHandler` was attached to a **plain `ScrollView`**, so `scrollY` never updated and the hero parallax/fade was dead → switched to `Animated.ScrollView`. |
| 2 | low | `views/detail-view.tsx` | Scrub x→index ignored the chart's `p=8` viewBox inset, offsetting the crosshair at the edges → normalise the gesture x to the inner `8/320..312/320` range. |
| 3 | low | `views/detail-view.tsx` | Scrubbed % was computed vs the 24h `base` for all ranges (misleading on 1W/1M/1Y) → compute vs the chart's own start (`series[0]`); the headline change stays vs base. |
| 4 | low | `components/alert-sheet.tsx` | Dismiss `Pan` had no axis constraint, competing with the input/buttons → `.activeOffsetY([8, 9999]).failOffsetX([-12, 12])`. |
| 5 | low | `components/alert-sheet.tsx` | Empty/invalid input saved a `$0` alert via `parseFloat(text) || 0` → validate `value > 0`, disable "Set alert" when invalid. |
| 6 | low | `state/slices/watchlist.slice.ts` | Seeded ids didn't match the seeded active sort (% change ↓), so the pill highlighted a sort the rows didn't follow on first launch → seed ids pre-sorted by % change ↓. |
| 7 | low | `state/slices/session.slice.ts` | `signOut` wrote a phantom `ui.detailId` (removed in 0004; suppressed by the object spread) → dropped the dead write. |

## Refuted (kept as-is)

The verifier rejected 5 findings as non-issues (e.g. claims already handled by guards,
or stylistic). Notably, drag-to-reorder was explicitly out of scope for the review.

## Outcome

Type-check, lint, and the 37-test suite stay green; the iOS bundle re-validated via
`expo export`.
