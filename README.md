# MyWatchlist

A dark-first markets/watchlist mobile app (iOS + Android) built with Expo Router,
React Native and TypeScript. Login → live watchlist with a 24h summary, a search tab
with list/heatmap views, favorites, a full asset detail with a scrubbable line/candle
chart, a price-alert sheet, a long-press peek, profile with EN/ES + light/dark theming.
All data is mock + simulated live ticks.

It implements the exported "Claude design" prototype (`design/`) on top of a personal
MVVM template, recreating the look, motion and behavior in RN idioms.

## Stack

Expo SDK 56 · React Native 0.85 (New Architecture) · React 19 + React Compiler ·
Expo Router · Zustand · Uniwind (Tailwind v4 for RN) · Reanimated 4 · Gesture Handler ·
react-native-svg · expo-blur / expo-linear-gradient · lucide-react-native · Jest +
React Native Testing Library.

## Setup

```bash
npm install                 # install deps (fonts are bundled in assets/fonts)
npm run ios                 # build + run on an iOS device/simulator
npm run android             # build + run on Android
npm run start               # Metro only

npm run typecheck           # tsc --noEmit
npm run lint                # eslint (flat config)
npm test                    # jest
```

> The app needs a native build (`expo run:*`) because it uses native modules (blur,
> svg, reanimated, gesture-handler). It is not an Expo-Go project.

### Market data API (CoinGecko)

The app fetches live crypto data from CoinGecko. A key is **optional** — without one it
uses CoinGecko's keyless public tier (lower rate limit); the in-app mock is the offline path.

1. Create a free **Demo** key at https://www.coingecko.com/en/api/pricing.
2. `cp .env.example .env` and set `EXPO_PUBLIC_COINGECKO_API_KEY=<your-key>`.
3. Restart Metro (`npm run start`) so the env var is re-inlined.

> **`EXPO_PUBLIC_` caveat:** these vars are inlined into the JS bundle at build time and are
> **shipped to clients** — never put a secret/server key here. The CoinGecko Demo key is
> client-safe (read-only, rate-limited); a Pro/secret key must live behind a backend proxy.

**Login:** any email/password works (or "Use Face ID"). 16% of market loads fail on
purpose — the error screen's "Try again" forces success.

## Architecture (MVVM over Expo Router)

```
app/            routes (thin screens that render a View)
  _layout.tsx     providers + Stack + auth gate (Splash/Login) + overlays (Toast/Peek/AlertSheet)
  (tabs)/         Watchlist · Search · Favorites + custom glass TabBar
  detail.tsx · profile.tsx   native pushes
src/
  views/          pure UI; consume a ViewModel
  viewmodels/     use<Feature>ViewModel() — compose atomic hooks + derive (useMemo)
  state/          Zustand: slices (state/actions split) + atomic hooks + persist
  services/market data layer (mock API seam + seed history)
  utils/          pure formatters + chart math (verbatim from the prototype)
  models/domain   stable app types
  components/     reusable UI (avatar, glass-bar, sparkline, odometer, swipe-row, …)
  theme/          tokens + apply-theme; colors are MD3 tokens in global.css
  i18n/           EN/ES dictionary + useStrings
```

Flow: `app/<route>` → `views/<feature>-view` → `viewmodels/use-<feature>-view-model`
→ atomic hooks in `state/hooks` → slices in `state/`. Views never touch the store.

## Design decisions

Each build section has a decision record in [`docs/decisions/`](docs/decisions). The
headline choices:

- **Colors as MD3 tokens.** The design palette is mapped onto the template's semantic
  tokens (gold = `primary`, pos/neg = `success`/`error`, etc.) in `global.css`; theme
  switching is one `Uniwind.setTheme()` call that drives className colors,
  `useThemeColors()` and React Navigation together. (0001)
- **Slices + atomic hooks.** The prototype's flat store is split into feature slices with
  state/actions separated, persisted via the `persist` middleware with a per-slice merge.
  Derived lists live in ViewModels, never as store selectors. (0002)
- **Minimal native deps on a bleeding-edge stack.** `draggable-flatlist` and
  `@gorhom/bottom-sheet` lag Reanimated 4 / RN 0.85, so drag and the alert sheet are
  built directly on Gesture Handler + Reanimated. (0001, 0009)
- **Routes vs overlays.** Detail/Profile are native pushes; Splash, Login, Toast, Peek
  and the Alert sheet are store-driven overlays above the navigator. (0004)
- **Reanimated `.get()/.set()`** everywhere (React Compiler is on). (0003)

## Known limitations

- **Drag-to-reorder is deferred.** Long-press already drives the peek, and composing a
  reorder gesture with the row swipe is fragile to land without on-device testing. The
  store actions (`watchlistActions.reorder` / `favoritesActions.reorder`) are ready; the
  list interaction is the only missing piece. Sorting via the sort pills covers ordering.
- **Mock data only** — the API is a seam (`services/market/market-api.ts`) with a mock
  implementation; swapping in a real REST/WebSocket backend keeps the same signatures.
- **No push notifications** — price alerts are stored and surfaced in the UI (bell fills,
  toast) but don't fire OS notifications.
- Visual parity was validated against the HTML reference and via Metro bundling +
  type/lint/test; final pixel polish is best confirmed on a device/simulator.

## If I had more time

I'd land **drag-to-reorder** with a purpose-built Reanimated list (measuring row
layouts, an autoscroll edge, and a gold drop-line) and reconcile its long-press with the
peek by distinguishing hold-vs-drag intent — the one design interaction currently
deferred. I'd then wire the **mock seam to a real provider** (e.g. a public crypto/quotes
API over REST for snapshots and a WebSocket for ticks), moving the DTO→domain mapping
into `services/` and adding a thin cache so the watchlist hydrates instantly while live
data streams in.

Beyond that, I'd invest in **performance and test depth**: virtualize the lists with
`FlatList` + memoized rows so only ticking instruments re-render, add real OS
notifications for alerts, expand coverage to the gesture-heavy screens (scrub, swipe,
sheet) and add a lightweight visual-regression pass, and round out accessibility
(labels, dynamic-type-aware sizing, reduced-motion variants of the signature animations).
