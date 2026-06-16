# MyWatchlist — Structural & Clean-Code Refactor

**Date:** 2026-06-17
**Status:** Approved for implementation (pending final spec review)
**Goal:** Clean code + scalable structure. Group the flat `components/` tree, translate all
comments to English (≤120 cols), trim verbose/obvious comments, split oversized views, and apply
scoped clean-code refactors.

**Hard constraint:** functionality stays **identical**. Every change is one of: (a) delete
unreferenced code, (b) move a file + update its import string, (c) extract JSX into a child
component receiving the same props, (d) translate/trim a comment, (e) move a derivation between
layers without changing its output. No control-flow changes, no new conditionals, no token-value
changes.

## Decisions (locked)

- **View splitting:** large views + selective. Fully split `watchlist` / `detail` / `search`
  (the >250 LOC views). For `profile` / `login` / `favorites`, extract only the clear, cohesive,
  or shared pieces — no full fragmentation (they are already within the ~150–200 LOC sweet spot).
- **Utils/services splits:** include all (`format.ts`, `instruments-seed.ts`, `buildCandles` LCG,
  `decorateRows`), plus the low-risk `nameOf` selector and single-source chart palette.
- **Shared hooks:** new `src/hooks/` folder (e.g. `use-count-up.ts`, `use-reorderable-list-intro.ts`).
- **Demo identity data** (`NAME`/`EMAIL` in `profile-view`): leave as-is (throwaway mock).

## Critical correction — sentiment color (verified against the live theme)

The hardcoded sentiment `#3ecf8e` / `#f0616d` in `watchlist-view.tsx:113` and `detail-view.tsx:173`
is the **fixed chart palette** (`CHART_POS` / `CHART_NEG` in `theme/tokens.ts`), **not** the
theme-adaptive `success` / `error` tokens:

| token | dark | light |
|---|---|---|
| `--color-success` / `--color-error` | `#3ecf8e` / `#f0616d` | `#14a06a` / `#d83a4a` |
| `CHART_POS` / `CHART_NEG` | `#3ecf8e` / `#f0616d` | same (theme-invariant) |

Swapping the literals for `colors.success/error` would **change pixels in light theme**. The
correct, pixel-identical fix that still removes the hex literal is to **import `CHART_POS` /
`CHART_NEG`** from `theme/tokens.ts`. `useThemeColors` does not apply here — these colors are
deliberately theme-invariant. Apply the same fix to `buildHeatmap` in `format.ts` (single source
of truth for the chart palette).

## Phase 1 — Delete dead template code

Confirmed zero app consumers (grep-verified):

| File | Evidence |
|---|---|
| `src/components/haptic-tab.tsx` | no importers (custom `tab-bar.tsx` is used) |
| `src/components/ui/icon-symbol.tsx` | no importers |
| `src/components/ui/icon-symbol.ios.tsx` | no importers |
| `src/components/ui/button.tsx` + `src/components/ui/__tests__/button.test.tsx` | button only imported by its own test; largest Spanish-comment block |

Functionally identical (nothing imports them). Clears the only Spanish comments outside `state/`.

## Phase 2 — Comment translation + trim

~70 Spanish comment lines across 23 files, concentrated in: the whole `state/` layer (store, types,
storage, root + all 8 slices, all 8 atomic hooks), 5 ViewModels (login VM is already English),
`theme/use-theme-colors.ts`, `utils/{haptics,dev-log}.ts`, `components/ui/press-scale.ts`
(button is deleted in Phase 1).

- Translate to concise English; keep technical content identical.
- **0 comment lines exceed 120 cols** (verified — longest is `press-scale.ts:15` at 108). No reflow needed.
- Trim only: the garbled+typo'd `press-scale.ts:13–16` block (tighten to ~2 lines), the 7 repeated
  `// Hooks atómicos del slice X` headers (normalize to a single short English label), and the inline
  Spanish section dividers in `use-theme-colors.ts` (Surfaces/Borders/Text/Brand/States).
- **Preserve** load-bearing "why": gesture negotiation (swipe-row/asset-row), perf notes
  (glow-backdrop/odometer/use-theme-colors), Android sign-out ordering, haptics platform-split
  rationale (translate but do **not** over-trim).

## Phase 3 — Component folder reorganization

`src/components/` (24 flat files + `ui/`) → grouped taxonomy. **No barrel files.** Each move is a
direct `@/components/...` import edit. kebab-case preserved.

```
src/components/
├── ui/            press-scale.ts, pressable-scale.tsx, segmented.tsx, star-button.tsx (NEW, from asset-row)
├── layout/        glass-bar.tsx, tab-bar.tsx
├── chart/         sparkline.tsx, detail-chart.tsx, candle-chart.tsx
├── data-display/  avatar.tsx, profile-avatar.tsx, asset-row.tsx, swipe-row.tsx, summary-card.tsx,
│                  odometer.tsx, heatmap.tsx, ticker.tsx, marquee.tsx, news-list.tsx
├── feedback/      toast.tsx, confirm-dialog.tsx, skeleton.tsx, live-dot.tsx
├── overlay/       alert-sheet.tsx, peek.tsx
└── decoration/    glow-backdrop.tsx
```

Import-update sites to touch: `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, all 6 views,
`state/slices/ui.slice.ts` (imports the `ToastKind` type from `toast.tsx`),
`components/__tests__/segmented.test.tsx` (→ `@/components/ui/segmented`), and intra-component imports
(`summary-card`→`live-dot`, `ticker`→`marquee`, `tab-bar`/`toast`/`peek`→`glass-bar`,
`asset-row`→`sparkline`/`avatar`, `peek`/`alert-sheet`→`avatar`).

`use-count-up.ts` moves to `src/hooks/` (Phase 4), not into a component folder.

## Phase 4 — Shared extractions

- **`nameOf` selector** — duplicated verbatim in `watchlist.slice.ts:42`, `alerts.slice.ts:32`,
  `favorites.slice.ts:27` → `src/state/selectors/instrument-name.ts`, imported by all three. Pure move.
- **`logo-mark.tsx` + brand constant** — `login-view` `LogoMark` and `splash-view` share gold
  `#ecd49a` → shared `src/components/logo-mark.tsx` + a named brand color constant (e.g.
  `theme/brand.ts`). Removes duplicated literals.
- **`use-reorderable-list-intro.ts`** — the `introDone` setTimeout(720) gate + the
  `FadeInDown` entering helper are duplicated verbatim in `watchlist-view` and `favorites-view` →
  `src/hooks/use-reorderable-list-intro.ts`. Identical animation behavior.
- **Single-source chart palette** — `format.ts` `buildHeatmap` imports `CHART_POS`/`CHART_NEG`
  (add rgb variants in `tokens.ts`); the two views import the same constants (see correction above).
  Keep exact hex/rgb so output is byte-identical.

## Phase 5 — View componentization (colocated `src/views/<feature>/`)

**`watchlist-view.tsx` (581 → ~6 files)** — biggest win:
`watchlist-row.tsx` (~70, keeps `useReorderableDrag` inside `renderItem`), `sort-row.tsx` (~128,
CustomPill/SortChevron private), `watchlist-header.tsx` (~130, + GreetingBlock),
`collapsed-header.tsx` (~42), `watchlist-states.tsx` (Empty/Error/Skeleton, ~95). In-file: sentiment
hex → `CHART_POS`/`CHART_NEG`.

**`detail-view.tsx` (415 → ~6 files + MVVM fix)**:
`use-detail-chart-scrub.ts` (colocated hook, chart geometry/scrub math ~40 LOC), move
`displayPrice`/`displayPct`/`priceColor` into `use-detail-view-model.ts`, `detail-chart-frame.tsx`
(~98, ChartTypeButton private), `detail-hero.tsx`, `detail-top-bar.tsx`, `stats-grid.tsx`,
`watch-cta.tsx`. In-file: sentiment hex → `CHART_POS`/`CHART_NEG`.

**`search-view.tsx` (275 → dedupe + split)**:
`search-results-list.tsx` (collapses the two identical 6-prop `SearchRow.map` blocks),
`search-row.tsx`, `search-field.tsx`, `add-button.tsx`, `no-match.tsx`.

**`profile-view.tsx` (192, selective)**:
`language-picker.tsx` (LanguageRow + FlagUS/FlagES/FlagFrame, ~73). Move the sign-out sequencing
(`router.back()` + `InteractionManager.runAfterInteractions(vm.signOut)`) into a VM method
`confirmSignOut(onLeave)` so the Android-ordering workaround lives in the testable layer (behavior
identical).

**`favorites-view.tsx` (147, selective)**: consume the shared `use-reorderable-list-intro` hook;
row extraction skipped (file already small).

**`login-view.tsx` / `splash-view.tsx`**: consume the shared `logo-mark.tsx` + brand constant.
Splash keeps **no VM** (pure animation — do not add one).

## Phase 6 — Util/service splits + DRY

- **`format.ts`** — keep pure leaf formatters; move view-shaped builders (`statRows`, `buildHeatmap`,
  `HeatTile`) to `src/utils/instrument-display.ts`. Update import sites.
- **`instruments-seed.ts`** — split into `instruments-seed.ts` (data + `buildInstruments`),
  `about-copy.ts` (ABOUT/aboutFor), `news.ts` (NEWS).
- **`buildCandles` (chart.ts)** — hoist the duplicated LCG PRNG into one `makeLcg(seed)` factory;
  keep seeds (`73`, `73+i`) identical so output is byte-for-byte unchanged.
- **`decorateRows(ids, instruments, {isFav})`** — DRY the byId-map + decorate pattern shared by
  watchlist & favorites VMs.

## Sequencing & verification

Run after **every** phase:

```
npm run lint        # ESLint flat config
npm run test        # full Jest suite
npx tsc --noEmit    # typecheck (catches broken import paths immediately)
```

Order: Phase 1 → 2 → 3 → 4 → 5 → 6. Each phase is independently shippable. For Phases 4/6 (palette,
LCG, decorateRows) rely on the existing Jest suite + value/snapshot assertions to prove byte-identical
output.

## Out of scope (flagged only)

Empty `models/dto/` with no mapper (intentional for the mock); moving the market-slice feed plumbing
into `services/`; the `login-view-model` `submit` `clearTimeout` cleanup (correctness nit — flag,
do not bundle into a "no behavior change" refactor).
