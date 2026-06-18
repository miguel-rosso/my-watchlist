# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**MyWatchlist** — a React Native technical assignment. A mobile app to browse, search, and
favorite financial instruments (stocks, crypto, forex), simulating a trading watchlist with
real-time price updates. The full brief (objective, features, technical requirements, and
evaluation criteria) lives in [`docs/assignment.md`](docs/assignment.md).

The repo starts from a personal MVVM template on top of Expo Router (the `counter` / `home` /
`profile` scaffolding is from the template and gets replaced when building the watchlist
features). The architecture, state, styling, and testing guidance below applies as-is to
MyWatchlist development.

## Docs

Project documentation lives in [`docs/`](docs). There is no index file — this section is the map. You must update or create docs when needed

- **Feature docs** (`docs/*.md`) — how each part of the app works *today* (current implementation). One file
  per area; keep the matching one in sync when you change that area:
  - [`routing.md`](docs/routing.md) — Expo Router structure, the `Stack.Protected` auth gate, login + biometrics, and what each screen does.
  - [`state-and-persistence.md`](docs/state-and-persistence.md) — the Zustand store, the slice pattern, atomic hooks, and what's persisted across restarts.
  - [`api.md`](docs/api.md) — the `MarketApi` seam, the required CoinGecko key (no mock fallback), the 30s live feed, reconnect/backoff and charts.
  - [`theming-and-i18n.md`](docs/theming-and-i18n.md) — Uniwind color tokens, the dark/light toggle, and the custom EN/ES strings.
- [`docs/assignment.md`](docs/assignment.md) — the original brief (objective, requirements, evaluation criteria). Read-only reference.
- [`docs/decisions/`](docs/decisions) — per-section decision records (ADRs, `0001`…): the *why* behind each area, in order.
- [`docs/screenshots/`](docs/screenshots) — images used by the root [`README.md`](README.md).
- `docs/superpowers/` — historical specs/plans generated during development; point-in-time records, **not** living docs (don't rely on them for current behavior).

## Rules

1. Do not create barrel files.
2. Comment code concisely, only when relevant, with comment lines capped at roughly 120 columns.
3. Never take the user's claims as valid without verifying. Say "let me verify" and check code/docs or research online first.
4. If the user is wrong, explain WHY with evidence. If you were wrong, acknowledge it with proof.
5. Always propose alternatives with their tradeoffs when relevant.
6. Verify technical claims before asserting them. If unsure, research first.
7. When finishing a workflow run (Workflow tool / ultracode mode), close with a phase summary table: Phase | Agents and what they did | Result. Does not apply to tasks resolved inline (without a workflow).
8. Use english

## Commands

```bash
npm run start                   # expo start (Metro)
npm run ios                     # expo run:ios (native build + Metro)
npm run android                 # expo run:android
npm run lint                    # expo lint (ESLint flat config, ignores dist/)
npm run test                    # jest (runs the whole suite once)
npm run test:watch              # jest --watch (re-runs on save)
npm run test:coverage           # jest --coverage (coverage report, does not fail on threshold)
npm run build:preview           # local EAS build, "preview" profile, both platforms
npm run build:preview:ios       # local EAS build, iOS
npm run build:preview:android   # local EAS build, Android (APK, assembleRelease)
```

The configured test framework is JEST (see the **Testing** section). New Architecture is enabled (`newArchEnabled: true`) and React Compiler too (`experiments.reactCompiler`), so avoid anti-compiler patterns (mutations during render, refs used as state, etc.).

## Architecture

### MVVM layers over Expo Router

```
app/                    ← routes (file-based, Expo Router) — they are just "thin screens"
  _layout.tsx             Root Stack + ThemeProvider (@react-navigation/native)
  (tabs)/_layout.tsx      Tabs rendered through the custom floating TabBar
  detail.tsx              modal/push route using useLocalSearchParams

src/
  views/                ← pure UI (JSX + className). Consumes a ViewModel, never touches the store.
                          Big screens colocate their sub-components in views/<feature>/.
  viewmodels/           ← use<Feature>ViewModel() hook that composes atomic hooks from state/
  state/                ← Zustand: store, slices, atomic hooks, selectors, persistence adapter
  models/               ← shared types
    dto/                  shape of external data (API, GraphQL): snake_case, nullables, extra fields
    domain/               stable types consumed by views, viewmodels, and store
  components/           ← reusable components, grouped by role: ui/ layout/ chart/
                          data-display/ feedback/ overlay/ decoration/
  hooks/                ← shared non-component hooks (use-count-up, use-reorderable-list-intro)
  data/                 ← static app content / fixtures (e.g. placeholder market news)
  utils/cn.ts           ← clsx + tailwind-merge
```

**Mandatory flow:** `app/<route>.tsx` → `src/views/<feature>-view.tsx` → `src/viewmodels/use-<feature>-view-model.ts` → atomic hooks in `src/state/hooks/` → `useStore` in `src/state/store.ts`.

Screens in `app/` must only render their corresponding `View` (see `app/(tabs)/index.tsx`). Do not put state logic or `useStore` calls in routes or views — that belongs in the ViewModel.

### Models (src/models/)

- **`dto/`**: types that mirror the exact shape of external data (REST API, GraphQL/Apollo responses, webhook payloads). Convention: filename with `.dto.ts` suffix and `XxxDTO` type (e.g. `user.dto.ts` → `UserDTO`). They accept `snake_case`, `null`, odd optional fields, and any backend "noise".
- **`domain/`**: stable types the app uses internally (`camelCase`, `Date` instead of ISO string, no unnecessary nullables). These are the types that travel through `state/`, `viewmodels/`, and `views/`. Ideally they don't change when the API changes.
- **dto → domain conversion**: for now it lives inline where the fetch happens (service, Apollo query, etc.). If it grows, move it to `src/models/mappers/`.
- Rules: never import a `*DTO` from `views/` or `viewmodels/`; only `state/` or the services layer may touch DTOs.

### Zustand store (src/state/)

- `store.ts` combines slices with `create<RootState>()(devtools(persist(...)))`. The double `()` after `create<RootState>` is mandatory in Zustand v5 + TS; without it the middleware types are lost.
- Each slice lives in `src/state/slices/<name>.slice.ts` and **separates state from actions**: a state object (`counter`) and an actions object (`counterActions`). This enables atomic subscriptions and stable actions.
- Each slice exports a `<name>InitialState` that `root.slice.ts#resetAll` spreads to reset everything.
- `RootState` in `src/state/types.ts` is the intersection (`&`) of all slices.
- Each slice's `StateCreator` declares the middlewares in the same order as `store.ts`: `[['zustand/devtools', never], ['zustand/persist', unknown]]`. Keep the order in sync.
- **Persistence:** `partialize` selects what to serialize; **never include actions** (non-serializable functions). `version` + `migrate` handle schema evolution. The adapter is in `storage.ts` (AsyncStorage; there's a comment with a swap to MMKV if throughput is needed).
- **Never use `useStore` directly in components/ViewModels.** Create atomic hooks in `src/state/hooks/` (`useCounterValue`, `useCounterActions`). Zustand compares with `===`, so returning composite objects causes re-renders on every change; return primitives or the actions object (stable).

**To add a new slice:** create `src/state/slices/<name>.slice.ts` with an exported `<name>InitialState` → add it to the intersection in `types.ts` → spread it in `store.ts` → spread its initialState in `root.slice.ts#resetAll` → create atomic hooks in `src/state/hooks/` → if it must persist, add it to the `partialize` in `store.ts`.

### Styling — Uniwind (Tailwind v4 for RN)

- Uses `className` directly on RN components (not `styled()`). The configuration lives in `global.css` (there is no `tailwind.config.js`) and is injected via `withUniwindConfig` in `metro.config.js`.
- **Colors as semantic tokens** (**Material Design 3** naming), never literals. Defined in `global.css` under `@variant light` / `@variant dark` — **both themes must declare EXACTLY the same variables**. Families:
  - **Surfaces:** `bg-background` (screen background) · `bg-surface` (card) · `bg-surface-container` / `bg-surface-container-high` (elevated / selected).
  - **Borders and dividers:** `border-border` / `border-border-variant` (boxes) · `border-divider` / `border-divider-variant` (separators).
  - **Text:** `text-on-surface` (primary) · `text-on-surface-muted` (secondary) · `text-on-surface-faint` (tertiary) · `text-on-surface-dim` (placeholder / disabled).
  - **Brand (`primary`):** it is **neutral slate on purpose** — `master` is the color-agnostic base. Governed by role: `bg-primary` = fill (with `text-on-primary` on top) · `text-primary-strong` = the brand as text/icon/border on a surface (AA-legible) · `bg-primary-container` = subtle background (chips, selection) · `primary-glow` = focus halo. **To create a color variant, redefine only the 5 `primary*` in both variants.**
  - **States:** `error` · `warning` · `info` · `success`, each with its translucent `*-container` for backgrounds (e.g. `bg-success-container text-success`).
- **Color outside `className`** (navigation tints, SVG strokes, gradients): use the `useThemeColors()` hook from `src/theme/use-theme-colors.ts`, which reads the CSS vars at runtime (reactive to the theme). Don't hardcode hex.
- Theme switching is automatic via `useColorScheme()` in `app/_layout.tsx` (React Navigation's ThemeProvider).
- Use `cn()` from `src/utils/cn.ts` for conditional class merging.

### Path aliases (tsconfig.json)

- `@/*` → `src/*`
- `@root/*` → repo root (e.g. `@root/global.css`)
- `@/app/*` → `app/*`
- `@/assets/*` → `assets/*`

### Conventions

- **kebab-case for all files** (components, views, viewmodels, hooks, slices). `use-home-view-model.ts`, `home-view.tsx`, `counter.slice.ts`, `use-counter.ts`.
- **Typed routes enabled** (`experiments.typedRoutes`): `expo-router` generates types for `href`, use them (`href={{ pathname: '/detail', params: { id: '42' } }}`).
- Icons: use `lucide-react-native` directly. The bottom tabs render through the custom
  `src/components/layout/tab-bar.tsx` (a frosted GlassBar), not the default React Navigation tab bar.
- Haptics are centralized in `src/utils/haptics.ts` (one place that decides the per-intent feel and its
  iOS/Android split).

## Testing (Jest)

Stack: `jest-expo` (official preset) + `@testing-library/react-native` (RNTL). Config in `jest.config.js`, global setup in `jest-setup.ts`, transform via `babel.config.js` (Jest uses babel-jest, not Metro). There is one example test per layer to use as a pattern to copy.

**Which tool each layer uses:**

| Layer | How it's tested | Example |
|---|---|---|
| pure util (`utils/`) | Jest only, no RN environment | `src/utils/__tests__/cn.test.ts` |
| Zustand slice (`state/slices/`) | `useStore.getState()` + actions; reset in `beforeEach` | `src/state/slices/__tests__/counter.slice.test.ts` |
| atomic hook (`state/hooks/`) | `renderHook` + `act` | `src/state/hooks/__tests__/use-counter.test.ts` |
| ViewModel (`viewmodels/`) | `renderHook` of the VM (logic without UI) | `src/viewmodels/__tests__/use-home-view-model.test.ts` |
| component / View | `render` + `fireEvent`, query by **text/role/testID** | `src/components/ui/__tests__/button.test.tsx` |

**Conventions and gotchas (important for writing tests that pass):**

- Tests in a **`__tests__/` folder per module**, next to the code they test: the test for `src/utils/cn.ts` goes in `src/utils/__tests__/cn.test.ts`. Filename: `<source>.test.ts(x)`. Always import with the `@/...` alias (no relative paths).
- **Do NOT assert on styles/colors**: Uniwind's `className` is transformed by Metro, not Babel — in Jest it produces no styles. Query by text/role/`testID`.
- **`act` with a BLOCK body**, not a concise arrow: `act(() => { store.action(); })`. The concise arrow returns the action's return value (with Zustand middleware it can be a "thenable") and React enters async act mode without await → the update isn't flushed.
- **Store state between tests**: the store is a module singleton. Reset in `beforeEach` with `useStore.setState(xxxInitialState)`.
- **`fireEvent.press` and compound components**: RNTL walks up the tree and finds the `onPress` prop on the compound component (e.g. `<Button onPress={fn}>`), calling it even if the inner `Pressable` is disabled. To verify internal gating (disabled, variants), assert on an **internal effect** (e.g. that the haptic does NOT fire), not on the `onPress` prop.
- Global mocks in `jest-setup.ts`: Reanimated (`setUpTests()`) and AsyncStorage. For one-off native modules, `jest.mock(...)` in the test itself (see the `@/utils/haptics` mock in `button.test.tsx`).
- Test type-checking: `tsconfig.json` declares `"types": ["jest"]` for the globals (`describe/it/expect`).

## Logs

For any logging, use [devLog](src/utils/dev-log.ts).

## Skills (agent skills)

The repo uses skills managed with `skills-lock.json`. The real source is in `.agents/skills/`, and `.claude/skills/` contains **symlinks** to those directories. When updating skills or upgrading the Expo SDK, keep both directories in sync (the symlinks already resolve this, but verify they don't break after moving files).
