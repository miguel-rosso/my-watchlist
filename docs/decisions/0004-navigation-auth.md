# 0004 — Navigation, app shell, splash + login

Status: accepted · Section: Splash + Login (+ shell rewire)

## Context

The template shipped a counter/home/profile demo. This section replaces it with the real app shell: an auth gate, the tab navigator, and the routes for detail/profile — removing the template scaffolding.

## Decisions

### 1. Routes vs store-driven overlays

The prototype is a single screen swapping internal state. We split that into the two natural RN layers:

- **Routes (Expo Router, native push + back gesture):** `login`, `(tabs)` (Watchlist/Search/Favorites), `detail`, `profile`. Detail/Profile use `animation: 'slide_from_right'`.
- **Store-driven overlays (above the navigator):** `Splash`, `Toast`, `Peek`, `AlertSheet`. They live in the root layout's view, layered over the `<Stack>`.

The active tab and the detail route are owned by the router, so the store carries no `tab`/`detailId` — `ui` keeps only non-navigation state (`peekId`, `alertSheet`, chart/search filters, `toast`) and is not persisted.

### 2. Auth gate via `Stack.Protected` route groups

`AppShell` uses two mutually-exclusive `<Stack.Protected>` groups: `guard={isAuthed}` wraps `(tabs)`/`detail`/`profile`, `guard={!isAuthed}` wraps `login`. `isAuthed` is `session.screen === 'app'`. Login is a **real route** (`app/login.tsx` → `LoginView`), not a store-driven overlay; `login()` sets `screen: 'app'` and kicks `marketActions.loadData()`. Only `Splash`/`Toast`/`Peek`/`AlertSheet` remain as overlays. `session.screen` **is persisted**, so a logged-in session survives a restart; `signOut()` resets it to `login`.

### 3. Custom glass tab bar

`components/layout/tab-bar.tsx` is passed to `Tabs` via `tabBar=`. It reads the navigator state (source of truth for the active tab), renders three `GlassBar`-framed items with lucide icons (the favorites star fills when active), and navigates on press. SDK 56 vendors bottom-tabs and doesn't re-export `BottomTabBarProps` from the package root, so the prop type is derived from `Tabs`' own `tabBar` prop via `ComponentProps`. `(tabs)/_layout.tsx` sets `detachInactiveScreens`, **deliberately avoids `freezeOnBlur`** (it froze blurred sibling tabs and broke their theme subscription in release), and overlays a persistent `AppHeader`.

### 4. Theme drives nav + status bar

The root wraps the stack in React Navigation's `ThemeProvider` (re-exported by `expo-router`) with `background` set to the live `useThemeColors().background`, and the `StatusBar` style follows the theme — so nav surfaces never flash the wrong color on push.

### 5. Splash + Login

- **Splash:** gold-rimmed diamond + gradient core springs in, wordmark fades up, whole thing fades out (~2s), then `onDone`; gated on store rehydration.
- **Login:** distributed layout; logo badge; EMAIL/PASSWORD fields with a gold focus border + glow ring; gold gradient "Sign in" with an 850ms fake-auth spinner; "Demo · any credentials work". The biometric button runs the **real OS prompt** via `expo-local-authentication` (`hasHardwareAsync` + `isEnrolledAsync` gate, then `authenticateAsync`), labelled by detected hardware (Face ID / Touch ID / fingerprint) and toasting when nothing is enrolled — only the email/password path is faked. MVVM: `use-login-view-model` holds the auth state, `login-view` is pure UI.

## Consequences

- Removed: counter slice (+test), use-counter (+test), template home/profile views + viewmodels (+test), old tab/detail routes.
- Tab screens render the real views (`watchlist-view`, `search-view`, `favorites-view`). App boots: splash → login (when logged out) → tabs with the glass tab bar; toast works. Type-checks + lints clean.
