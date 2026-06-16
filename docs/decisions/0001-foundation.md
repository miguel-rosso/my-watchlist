# 0001 — Foundation: theme, data layer, i18n, fonts, libraries

Status: accepted · Section: Foundation

## Context

The repo is an MVVM + Expo Router + Zustand + Uniwind template. We are implementing
the Claude-design "MyWatchlist" prototype (`design/`), which ships portable TS logic
plus an HTML reference. The design's own scaffolds assume bare-RN libraries and a
`ThemeColors` context object with raw hex — neither matches this codebase's
conventions. This section sets up the non-visual foundation everything else builds on.

## Decisions

### 1. Colors live in the existing MD3 token system, not a new context

The design palette is mapped onto the project's `global.css` semantic tokens
(Material Design 3 naming) instead of importing the design's `ThemeColors` context:

| Prototype | MD3 token |
|---|---|
| `gold` (brand) | `primary` (`on-primary`, `primary-container` = `goldSoft`, `primary-glow`) |
| `pos` / `neg` | `success` / `error` (these already differ light/dark — exactly like the design) |
| `posSoft` / `negSoft` | `success-container` / `error-container` |
| `bg` / `surface` / `surface2` | `background` / `surface` / `surface-container` |
| `text` / `text2` / `text3` | `on-surface` / `-muted` / `-faint`+`-dim` |
| `border` / `hair` | `border` / `divider` |

Three prototype values are **not** MD3 roles (two gold gradient stops + the frosted
bar fill); they are added as `--color-gold-light`, `--color-gold-deep`, `--color-bar`
and read through `useThemeColors()`. **Why:** keeps the one-source-of-truth color rule
(`className` + `useThemeColors`), so theming, SVG strokes and gradients all stay
reactive, and a future re-skin still only edits `global.css`.

### 2. Manual theme toggle via `Uniwind.setTheme()`

`src/theme/apply-theme.ts` wraps `Uniwind.setTheme('dark'|'light')`, which calls
`Appearance.setColorScheme()` internally. One call drives Uniwind classNames,
`useThemeColors()` and React Navigation's `ThemeProvider` together. Dark-first: we
force the persisted theme rather than following the system. **Verified** against the
Uniwind source (`config.common.ts#setTheme`).

### 3. Structural tokens as a TS module

Per-asset avatar gradients, the font-file names, and the radius/spacing/layout scale
are **data**, not theme roles (they don't flip with the theme), so they live in
`src/theme/tokens.ts` — mirroring the design's `tokens.ts`. Chart green/red are fixed
(`CHART_POS`/`CHART_NEG`): the chart area reads dark in both themes, matching the prototype.

### 4. Data layer placement

- `src/models/domain/instrument.ts` — domain types (`Instrument`, `Range`, `DecoratedInstrument`).
- `src/services/market/` — the API seam (`market-api.ts`) + seed/history generator (`instruments-seed.ts`).
- `src/utils/format.ts`, `src/utils/chart.ts` — pure formatters + chart math (verbatim from the prototype; unit-testable).
- `src/i18n/strings.ts` — full EN/ES dictionary + `interp` + `localeFor`.

### 5. Libraries — minimize risky native deps on a bleeding-edge stack

Stack is RN 0.85 + Reanimated 4 + New Architecture + React Compiler. Verified SDK-56
pins were installed via `expo install`: `react-native-svg@15.15.4`,
`expo-blur@~56.0.3`, `expo-linear-gradient@~56.0.4`, plus `lucide-react-native@1.18.0`
(supports React 19 + svg 15).

**Rejected** `react-native-draggable-flatlist` and `@gorhom/bottom-sheet`: both lag
Reanimated 4 / RN 0.85 / New Arch. Drag-to-reorder and the alert bottom sheet will be
built directly on `react-native-gesture-handler` + `react-native-reanimated` (already
present, compat guaranteed, and the design explicitly sanctions the gesture pattern).

### 6. React Compiler convention

The template accesses shared values with `.get()/.set()` (compiler-friendly), not
`.value`. All ported Reanimated components will follow `.get()/.set()`.

## Consequences

- `design/` is excluded from type-check / lint (reference material, imports bare-RN libs).
- Fonts (Manrope + Space Grotesk, 9 static weights) are bundled in `assets/fonts/` and
  loaded in `app/_layout.tsx`; the native splash is held until they load.
- Foundation type-checks and lints clean; template screens still render (replaced later).
