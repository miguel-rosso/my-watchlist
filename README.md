<div align="center">

# MyWatchlist

> **Technical assignment** — a React Native technical test.

A mobile app to **browse, search and favorite financial instruments** (crypto, with real prices), simulating a trading watchlist with real-time price updates.

React Native · TypeScript · Zustand · MVVM architecture

</div>

---

> React Native technical assignment. The full brief (objective, requirements and evaluation criteria) lives in **[`docs/assignment.md`](docs/assignment.md)**.

## 📸 Screenshots

| Login | Light theme | Watchlist |
|:---:|:---:|:---:|
| <img src="docs/screenshots/login.png" width="240"> | <img src="docs/screenshots/white-theme.png" width="240"> | <img src="docs/screenshots/watchlist-screen.png" width="240"> |
| **Search** | **Favorites** | **Profile** |
| <img src="docs/screenshots/search-screen.PNG" width="240"> | <img src="docs/screenshots/favorites.PNG" width="240"> | <img src="docs/screenshots/profile-screen.PNG" width="240"> |
| **Detail · line** | **Detail · candles** | **Detail · candles** |
| <img src="docs/screenshots/detail-chart.PNG" width="240"> | <img src="docs/screenshots/detail-market-chart-2.PNG" width="240"> | <img src="docs/screenshots/detail-market-chart.png" width="240">|

---

## ✨ Features

### What the brief asks for

- **Watchlist** — a list of instruments with price, symbol and a **colored % change** (green up / red down), with a 7-day sparkline per row.
- **Real-time prices** — automatic updates via *polling* (see [How the data works](#-how-the-data-works)).
- **Sorting** — by **% change**, **price** or **name**; tapping the same criterion toggles ascending/descending. Plus a **Custom** mode (manual order).
- **Search** — by name or symbol, with category chips (Layer 1, DeFi, Stablecoins, Meme, Exchange…) and an **Add** button to add to the watchlist.
- **Favorites** — a screen with only the starred ones; unstar them right there with the star.
- **Detail** — name, symbol, price, % change, **line/candle chart** of the history, favorite star and remove-from-watchlist.
- **Persistence** — watchlist, favorites, alerts and preferences survive closing the app (AsyncStorage).
- **Loading, error and empty states** — *skeletons*, retries, "no results" and reconnection notices.

### Extras (bonus and UX detail)

- 🔐 **Biometric login** — Face ID / Touch ID (iOS) and fingerprint / Face Unlock (Android) via `expo-local-authentication`, with a *fallback* to the device passcode. Email/password login is simulated (**any credentials work**).
- 🌗 **Light / dark theme** — manual toggle (dark by default), persisted and applied instantly to colors, navigation and icons.
- 🌍 **Language switch** — **Spanish / English**, custom i18n (no libraries), persisted.
- 👆 **Gestures**:
  - **Swipe** on the watchlist: left → remove · right → favorite.
  - **Drag to reorder**: on the watchlist via the **Custom** pill; on favorites with a direct *long-press*.
  - **Crosshair** on the detail chart: drag your finger to read the value (OHLC on candles) and the real date of each point.
- 💳 **Modal on tapping the coin icon** — a *tap* on any row's **round icon** opens a **quick preview** (price, mini-chart, % change and actions: favorite, alert, add/remove and open detail). Tapping the rest of the row opens the full detail.
- 🔔 **Price alerts** — from the bell (in the preview or in the detail) a bottom sheet opens; it closes by tapping outside, with the X, or by dragging it down.
- ✨ **Polished detail** — toggle **line ↔ candles**, ranges **1D / 1W / 1M / 1Y**, volume bars and a stats grid (rank, market cap, volume, highs, ATH, supply).
- 📳 Haptics, blurred backgrounds (*blur*) and Reanimated animations.

---

## 🔌 How the data works

The data source is the **public CoinGecko API** (demo plan). The app **requires an API key**: it is read from `EXPO_PUBLIC_COINGECKO_API_KEY` (an environment variable, usually in a `.env`). **There is no mock data fallback**: if the key is missing, the app fails with a clear error instead of booting with fake data.

**How to get the key (free):** go to **https://www.coingecko.com/en/api/pricing**, create an account and get a **Demo API key** (free plan). Create a `.env` file at the project root with `EXPO_PUBLIC_COINGECKO_API_KEY=your_key`. Without this key the app **does not start the feed** (it works on neither iOS nor Android).

| Requirement | Behavior |
|---|---|
| `EXPO_PUBLIC_COINGECKO_API_KEY` present | Real CoinGecko data |
| Key missing or empty | Explicit error when starting the feed |

**Lists (watchlist / search / favorites):**

- **Automatic polling**: every **30 s** (CoinGecko).
- The update is **silent** (no spinner) and "flashes" green/red (~750 ms) when a price changes.
- **Pull-to-refresh**: pulling down forces an immediate refresh (requests prices only, without the heavy sparkline).
- **Resilience**: if calls fail, it switches to *reconnecting* mode with **exponential backoff** (up to 15 min) and honors CoinGecko's `Retry-After` (error 429).
- Each row's **sparkline** uses **real 7-day prices** sampled to 24 points.

---

## 🧱 Stack and architecture

- **Expo SDK 56 + Expo Router** (file-based routes, *typed routes*), **React Native 0.85**, **React 19** (New Architecture + React Compiler).
- **State: Zustand 5** — store with *slices* (market, watchlist, favorites, alerts, session, settings, ui) + `persist` middleware.
- **Styling: Uniwind (Tailwind v4 for RN)** with `className` and semantic color tokens (Material Design 3) for both themes.
- **Charts**: `react-native-svg` (sparklines + line/candles, hand-built).
- **Gestures / animation**: `react-native-gesture-handler`, `react-native-reanimated`, `react-native-reorderable-list`.
- **Navigation**: **Expo Router** — file-based routing built **on top of React Navigation** (the `Stack`, `ThemeProvider` and theming come from React Navigation, vendored inside Expo Router).
- **Others**: `expo-local-authentication`, `expo-haptics`, `expo-blur`, `expo-linear-gradient`, `lucide-react-native` icons, `AsyncStorage`.

**MVVM pattern** over Expo Router:

```
app/<route>  →  src/views/<feature>-view  →  src/viewmodels/use-<feature>-view-model
            →  src/state/hooks/  →  src/state/store (Zustand)
```

Routes are "thin screens" that only render their *view*; the logic lives in the *viewmodel*. The app documentation is in **[`docs/`](docs)**:

- How each part works: **[routing](docs/routing.md)** · **[state and persistence](docs/state-and-persistence.md)** · **[API/real-time](docs/api.md)** · **[theming and i18n](docs/theming-and-i18n.md)**.
- **[`docs/decisions/`](docs/decisions)** — design decision records (ADRs).
- **[`CLAUDE.md`](CLAUDE.md)** — architecture and conventions in detail.

---

## 🚀 How to run it

> **First of all — API key (required):** get a free key at **https://www.coingecko.com/en/api/pricing** and create a `.env` at the root with `EXPO_PUBLIC_COINGECKO_API_KEY=your_key`. Without it the app does not start the feed on any device.

### Android — install the APK

1. Download the **APK** from the repository's [**Releases**](https://github.com/miguel-rosso/silicon-dali-my-watchlist/releases) tab.
2. Copy it to the device and install it (enable *"allow apps from unknown sources"* if prompted). The Releases APK already ships with the key embedded, so it works without configuring anything.

<details>
<summary>Prefer to build it yourself?</summary>

```bash
npm install
# create a .env with EXPO_PUBLIC_COINGECKO_API_KEY=your_key (required — see link above)
npx expo prebuild      # generates the native ios/ project
npm run build:preview:android   # local EAS, "preview" profile → APK
```
</details>

### iOS — build and run on an iPhone

The app uses a **native build** (it does not run on Expo Go): you have to compile it with Xcode and install it on the device. You need **macOS + Xcode**, a **physical iPhone connected by cable** (with Apple signing configured in Xcode) and the **API key** in the `.env`. Without the iPhone connected the `expo run:ios --device` command has nowhere to install the app, and without the key the app launches but **the feed fails with a clear error**.

```bash
npm install
# create a .env with EXPO_PUBLIC_COINGECKO_API_KEY=your_key — get it at
# https://www.coingecko.com/en/api/pricing (free Demo plan) BEFORE building
npx expo prebuild      # generates the native ios/ project
npm run ios-release    # expo run:ios --device --configuration Release (requires the iPhone connected)
```

> **Remember:** connect the iPhone by cable before running `npm run ios-release` and accept the "Trust This Computer" prompt on the phone. The first native build takes a few minutes.

---

## 🧪 Tests

**Jest + jest-expo + Testing Library (RNTL)**: **28 test files** (154 cases) covering utils, Zustand *slices*, atomic *hooks*, the 6 *viewmodels*, components and the market services (including the API resolver that requires the key).

```bash
npm run test            # full suite
npm run test:coverage   # with coverage
```

---

## 🧭 Design decisions

- **Strict MVVM** to keep the views dumb and test the logic without UI.
- **Silent polling + flash** instead of *spinners*, so the lists don't flicker on every *tick*; *pull-to-refresh* is left for the explicit manual refresh.
- **Backoff and connection state** to treat the free API's limit kindly.
- **Zustand with atomic hooks** (instead of `useStore` directly) to avoid unnecessary *re-renders* — further supported by the React Compiler.

The reasoning per area is documented as ADRs in [`docs/decisions/`](docs/decisions) (`0001`…`0010`).

## ⚠️ Known limitations

- Requires a **CoinGecko API key** (free, at https://www.coingecko.com/en/api/pricing); without it the app does not start the feed.
- **Crypto only** (what CoinGecko exposes); there are no real stocks or forex.
- **Free demo API**: with many requests a *rate-limit* may appear (the app handles it with backoff, but data may take a while to refresh).
- **Simulated** login: there is no backend or credential validation.
- **Price alerts** are saved, but there are no background *push* notifications.
- **Market news** is sample content (bilingual placeholder), not a real provider feed.
- The **watchlist is stored only on the device** (AsyncStorage); it does not sync across devices or to the cloud.

## 💡 What I'd improve with more time

I'd wire up a **WebSocket** for truly *streaming* prices (instead of *polling* every 30 s) and support more asset classes (stocks and forex) behind a per-provider *adapter* layer, so the data source would be swappable without touching the views. I'd also add **infinite scroll** (pagination) to the search/browse lists, loading more results as you scroll instead of capping at the top by market cap. And I'd close the loop on **price alerts** with real *push* notifications (via `expo-notifications`) evaluated in the background.

I'd add **real authentication** (OAuth/biometrics tied to a server session), **syncing** the watchlist across devices, and more depth in the detail (news, comparisons, currency conversion).
