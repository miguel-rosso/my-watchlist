# 0003 — Reusable components

Status: accepted · Section: Components

## Context

The design ships 12 reference component scaffolds that assume bare-RN libraries
(`react-native-linear-gradient`, `@react-native-community/blur`), pass a `colors` prop,
and use Reanimated's `.value`. They must be re-expressed in this codebase's idioms.

## Decisions

### 1. Built inline, not fanned out to parallel agents

These are interdependent leaf components sharing one set of conventions
(`.get()/.set()`, `useThemeColors`, `expo-*`, kebab-case, lucide). Authoring them in a
single coherent context guarantees consistency — the user's #1 rule. Workflows are
reserved for the final adversarial review, where parallelism helps without risking
divergence.

### 2. Conventions applied to every component

- **Colors via `useThemeColors()`**, not a `colors` prop — components read the theme
  themselves (template idiom), so no prop-drilling and they re-skin for free.
- **`expo-blur` / `expo-linear-gradient`** instead of the bare-RN libs.
- **Reanimated `.get()/.set()`** (React Compiler is on) everywhere a shared value is
  read/written.
- **lucide-react-native** icons (Feather geometry, matches the prototype's stroke
  weight) — Star, Trash2, Bell, Plus, etc.
- **kebab-case files, no barrels.**

### 3. Component inventory

| File | Role | Notes |
|---|---|---|
| `ui/pressable-scale.tsx` | scale(.92) press feedback | wraps the template's `usePressScale` |
| `avatar.tsx` | instrument badge | split outer-shadow/clip; faked inset + gloss; expo gradient |
| `glass-bar.tsx` | frosted bars | expo-blur + opaque `bar` fill under content; Android `dimezisBlurView` |
| `odometer.tsx` | rolling-digit price | per-digit translateY strips, 550ms |
| `marquee.tsx` | infinite ticker | children rendered twice for a seamless wrap |
| `sparkline.tsx` | 46×20 row spark | SVG, prototype point math |
| `detail-chart.tsx` | line/area chart | animated stroke-dash draw-on + area fade + optional scrub crosshair |
| `candle-chart.tsx` | candle/volume | `buildCandles` geometry + optional crosshair |
| `glow-backdrop.tsx` | breathing glows | SVG RadialGradient + Reanimated breathe; `HeaderGlow` |
| `swipe-row.tsx` | swipe + tap + long-press | GH Pan/Tap/LongPress (Exclusive); ±66 trigger, ±118 clamp |
| `segmented.tsx` | pill / range controls | sort/category/range/toggles |
| `heatmap.tsx` | search heatmap grid | 4-col flex-wrap with top-2 double-width |
| `skeleton.tsx` | load shimmer | sweeping gradient |
| `toast.tsx` | global toast | store-driven (`useToast`), GlassBar pill, kind→icon/accent |
| `use-count-up.ts` | ease-out cubic tween | rAF, for avg % / detail price on open |

### 4. Charts: animated SVG via `useAnimatedProps`

`detail-chart` computes the polyline length in JS and animates `strokeDashoffset`
(draw-on) and the area `fillOpacity` through `useAnimatedProps` on
`Animated.createAnimatedComponent(Polyline/Path)`. Re-keying `animateKey` (range /
chart type) replays the draw. Chart green/red stay fixed (`CHART_POS/NEG`).

### 5. Reorder & bottom sheet deferred to screens

`swipe-row` covers swipe + tap + long-press(peek). Drag-to-reorder and the alert
bottom sheet are screen-level concerns (custom GH+Reanimated, per 0001) and are built
with their screens.

## Consequences

- Type-checks and lints clean. The `colors` color type is cast to `string` once in
  `useThemeColors()` (the CSS-var hook is typed `string|number|undefined`), so no
  per-call-site casts.
- Visual fidelity is verified later via the simulator + the review workflow.
