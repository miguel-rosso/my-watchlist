# 0003 — Reusable components

Status: accepted · Section: Components

## Context

The design ships reference component scaffolds that assume bare-RN libraries (`react-native-linear-gradient`, `@react-native-community/blur`), pass a `colors` prop, and use Reanimated's `.value`. They must be re-expressed in this codebase's idioms and grouped **by role** under `src/components/`.

## Decisions

### 1. Built inline, not fanned out to parallel agents

These are interdependent leaf components sharing one set of conventions. Authoring them in a single coherent context guarantees consistency — the user's #1 rule. Workflows are reserved for the final adversarial review, where parallelism helps without risking divergence.

### 2. Conventions applied to every component

- **Colors via `useThemeColors()`**, not a `colors` prop — components read the theme themselves, so no prop-drilling and they re-skin for free. The hook casts the resolved CSS vars to `string[]` once at the boundary.
- **`expo-blur` / `expo-linear-gradient`** instead of the bare-RN libs.
- **Reanimated `.get()/.set()`** (React Compiler is on) everywhere a shared value is read/written.
- **lucide-react-native** icons (Star, Trash2, Bell, Plus, …).
- **kebab-case files, no barrels**, grouped by role (`ui/ layout/ chart/ data-display/ feedback/ overlay/ decoration/`). Pure non-component hooks live in `src/hooks/` (`use-count-up.ts`, `use-reorderable-list-intro.ts`), not under `components/`.

### 3. Component inventory

| File | Role | Notes |
|---|---|---|
| `ui/press-scale.ts` | hook + `AnimatedPressable` | `usePressScale` (scale(.92) via `withSpring`) |
| `ui/pressable-scale.tsx` | press feedback | thin wrapper over `press-scale.ts` |
| `ui/segmented.tsx` | pill / range controls | sort / category / range / toggles |
| `ui/star-button.tsx` | favorite star | gold fill when active |
| `layout/glass-bar.tsx` | frosted bars | expo-blur + opaque `bar` fill; Android `dimezisBlurView` |
| `layout/app-header.tsx` | persistent header | title + 24h avg pill + theme toggle + avatar |
| `layout/tab-bar.tsx` | custom tab bar | floating GlassBar, reads navigator state, lucide icons |
| `chart/sparkline.tsx` | 46×20 row spark | SVG point math |
| `chart/detail-chart.tsx` | line/area chart | animated stroke-dash draw-on + area fade via `useAnimatedProps`, re-keyed by `animateKey` |
| `chart/candle-chart.tsx` | candle/volume | `buildCandles` geometry + optional crosshair |
| `data-display/asset-row.tsx` | shared list row | watchlist / search / favorites |
| `data-display/avatar.tsx` | instrument badge | split shadow/clip; faked inset + gloss; expo gradient |
| `data-display/profile-avatar.tsx` | profile badge | gold avatar |
| `data-display/odometer.tsx` | rolling-digit price | per-digit translateY strips, 550ms |
| `data-display/marquee.tsx` | infinite ticker | children rendered twice for a seamless wrap |
| `data-display/ticker.tsx` | top price ticker | pinned under the header |
| `data-display/summary-card.tsx` | 24h avg card | count-up avg + gain/decline split |
| `data-display/heatmap.tsx` | search heatmap | flex-wrap tiles |
| `data-display/swipe-row.tsx` | swipe + tap + long-press | GH Pan/Tap/LongPress (Exclusive); ±66 trigger, ±118 clamp |
| `data-display/news-list.tsx` | market news | purely presentational — receives `items` by prop |
| `feedback/skeleton.tsx` | load shimmer | sweeping gradient |
| `feedback/toast.tsx` | global toast | store-driven (`useToast`), GlassBar pill, kind→icon/accent |
| `feedback/live-dot.tsx` | status dot | live / recon |
| `feedback/confirm-dialog.tsx` | confirm modal | sign-out confirmation |
| `overlay/alert-sheet.tsx` | price-alert sheet | custom bottom sheet (see 0009) |
| `overlay/peek.tsx` | quick preview | centered card over dim backdrop (see 0009) |
| `decoration/glow-backdrop.tsx` | breathing glows | SVG RadialGradient + Reanimated breathe; `HeaderGlow` |

### 4. Charts: animated SVG via `useAnimatedProps`

`detail-chart` computes the polyline length in JS and animates `strokeDashoffset` (draw-on) and the area `fillOpacity` through `useAnimatedProps` on `Animated.createAnimatedComponent(Polyline/Path)`. Re-keying `animateKey` (`id:range`) replays the draw. Chart green/red stay fixed (`CHART_POS/NEG`).

## Consequences

- The alert sheet and peek (deferred in the first plan) are now built as `overlay/alert-sheet.tsx` and `overlay/peek.tsx` on gesture-handler + Reanimated (see 0009).
- Type-checks and lints clean; no raw-hex, so re-skinning stays a `global.css` edit. Visual fidelity is verified via the simulator + the review workflow.
