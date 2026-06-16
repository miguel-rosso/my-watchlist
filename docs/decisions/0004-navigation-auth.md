# 0004 — Navigation, app shell, splash + login

Status: accepted · Section: Splash + Login (+ shell rewire)

## Context

The template shipped a counter/home/profile demo. This section replaces it with the
real app shell: an auth gate, the tab navigator, and the routes for detail/profile —
removing the template scaffolding.

## Decisions

### 1. Routes vs store-driven overlays

The prototype is a single screen swapping internal state. We split that into the two
natural RN layers:

- **Routes (Expo Router, native push + back gesture):** `(tabs)` (Watchlist/Search/
  Favorites), `detail`, `profile`. Detail/Profile use `animation: 'slide_from_right'`.
- **Store-driven overlays (above the navigator):** `Splash`, `Login`, `Toast`, and
  later `Peek` + `AlertSheet`. They live in the root layout's view, layered over the
  `<Stack>`.

Because navigation now owns the active tab and the detail route, the store's
`detailId`/`openDetail`/`closeDetail` and `tab`/`setTab` became dead state and were
**removed** from the `ui` slice (and `ui` dropped from persistence). The store keeps
only what isn't navigation: `peekId`, `alertSheet`, chart/search filters, `toast`.

### 2. Auth gate by composition, not route guards

`AppShell` renders the `<Stack>` always, and overlays a full-screen `Splash` (until
its 2s animation **and** store rehydration both finish) then `Login` (while
`session.screen === 'login'`). `login()` flips the screen and kicks `loadData()`.
This mirrors the prototype's z-layer model and avoids fighting the router for auth,
while keeping detail/profile as real native pushes. `screen` is never persisted (always
boot to login).

### 3. Custom glass tab bar

`components/tab-bar.tsx` is passed to `Tabs` via `tabBar=`. It reads the navigator
state (source of truth for the active tab), renders three `GlassBar`-framed items with
lucide icons (the favorites star fills when active), and navigates on press. SDK 56
vendors bottom-tabs and doesn't re-export `BottomTabBarProps` from the package root, so
the prop type is derived from `Tabs`' own `tabBar` prop via `ComponentProps`.

### 4. Theme drives nav + status bar

The root wraps the stack in React Navigation's `ThemeProvider` with `background` set to
the live `useThemeColors().background`, and the `StatusBar` style follows the theme — so
nav surfaces never flash the wrong color on push.

### 5. Splash + Login

- **Splash:** gold-rimmed diamond + gradient core springs in, wordmark fades up, whole
  thing fades out (~2s), then `onDone`.
- **Login:** distributed layout; logo badge; EMAIL/PASSWORD fields with a gold focus
  border + glow ring; gold gradient "Sign in" with an 850ms fake-auth spinner; "Use Face
  ID" outline (instant demo path); "Demo · any credentials work". MVVM:
  `use-login-view-model` holds the auth state, `login-view` is pure UI.

## Consequences

- Removed: counter slice (+test), use-counter (+test), template home/profile views +
  viewmodels (+test), old tab/detail routes.
- Tab screens render placeholder Views (filled in 0005–0009). App boots:
  splash → login → tabs with the glass tab bar; toast works. Type-checks + lints clean.
