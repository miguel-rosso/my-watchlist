# Routing & screens

How navigation is wired and what each screen does. MyWatchlist uses **Expo Router** (file-based routes) with typed
routes, so every file under `app/` is a screen and links are type-checked.

**Where it lives:** `app/` (the routes) · `app/_layout.tsx` (providers, the auth gate, global overlays) ·
`app/(tabs)/_layout.tsx` (the tab group) · `src/components/layout/tab-bar.tsx` (the custom tab bar) · the matching
`src/views/*` render each screen, and `src/viewmodels/*` hold the logic.

## The route tree

```
app/
  _layout.tsx          Root Stack + ThemeProvider + overlays (peek, alert sheet, toast)
  login.tsx            Sign-in (shown only when logged out)
  (tabs)/
    _layout.tsx        Tab group, rendered through the custom GlassBar TabBar
    index.tsx          Watchlist
    search.tsx         Search
    favorites.tsx      Favorites
  detail.tsx           Instrument detail (pushed with ?id=…)
  profile.tsx          Profile / settings
```

Each route is a **thin screen**: it only renders its `View` (e.g. `app/(tabs)/index.tsx` renders `WatchlistView`).
State and logic live in the viewmodel, never in the route — see [`../CLAUDE.md`](../CLAUDE.md).

## The auth gate

The session has a persisted `screen: 'login' | 'app'` flag (in the `session` slice). The root stack uses
`Stack.Protected` to gate the tabs/detail/profile behind `screen === 'app'`, and the login route behind `'login'`.
`login()` flips the flag to `'app'` and kicks off `loadData()`; `signOut()` flips it back and stops the feed. Because
the flag is persisted, the session survives a restart.

A **splash** is shown until the store finishes rehydrating from storage (the `hydrated` flag), so the app never flashes
empty content before the saved watchlist/theme are ready.

## Login (mocked) + biometrics

The email/password form is **mocked**: `submit()` ignores the values, fakes ~850 ms of "auth", then calls `login()` —
any credentials work (there is no backend). The screen also offers **biometric** sign-in via
`expo-local-authentication`: it checks the device has hardware and an enrolled identity, then shows the real OS prompt
(Face ID / Touch ID on iOS, fingerprint / face unlock on Android) with the device passcode as fallback. On success it
calls `login()`; cancel/fail is a no-op.

## What each screen does

- **Watchlist** — your tracked instruments. Sort by **% change / price / name** (tap the active one to flip
  asc↔desc) or switch to **Custom** order. Drag-to-reorder is entered from the *Custom* pill. **Swipe** a row right to
  favorite, left to remove. Tapping the **row** opens the detail; tapping the **coin icon** opens a quick peek. A
  header pill shows the 24h average; the list has skeleton / error / empty states.
- **Search** — category chips (Layer 1, DeFi, Stablecoins, Meme, Exchange, All) plus name/symbol search, with an
  **Add** button to push a result into the watchlist.
- **Favorites** — the pinned instruments; long-press to reorder, tap the star to unfavorite (no swipe here).
- **Detail** — pushed with `?id=…` (read via `useLocalSearchParams`). Hero price + % pill, a **line or candle** chart
  over **1D / 1W / 1M / 1Y**, a drag **crosshair** to read any point (OHLC in candle mode), a stats grid, about text
  and news, plus add/remove + favorite + price-alert actions. The top-bar bell opens the alert sheet.
- **Profile** — identity, language (EN/ES), the appearance (theme) toggle, and sign out.

## Global overlays

Rendered once at the root so they float above any screen: the **peek** preview (opened by tapping a coin icon), the
**price-alert** bottom sheet (opened by a bell), and the **toast**. Their open/closed state lives in the `ui` slice.
