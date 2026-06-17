# Persistent app header (avatar + theme toggle)

**Date:** 2026-06-18
**Status:** Approved design, pending implementation plan

## Goal

Move the profile avatar and the theme (light/dark) toggle into a single persistent header bar
shown across the three main tabs (Watchlist, Search, Favorites) and **not** on Detail, Profile, or
Login. Today these two controls live only inside the Watchlist `GreetingBlock` (top-right, collapse
on scroll); Search and Favorites have no top bar at all.

The header is **minimal**: a thin frosted bar with the two controls right-aligned, nothing on the
left. Each screen keeps its own large title/greeting, which scrolls *behind* the bar (iOS large-title
feel). This was the chosen option from the brainstorming previews.

## Approach (chosen)

A single `AppHeader` rendered once as an **absolute overlay sibling of `<Tabs>`** in
`app/(tabs)/_layout.tsx`. This matches the existing idiom (TabBar, Ticker, and DetailTopBar are all
absolutely-positioned `GlassBar`s) and the chosen frosted mock-up (content scrolls behind the bar).

Why this over the alternatives:

- **vs. dropping `<AppHeader/>` into each of the 3 views:** one instance instead of three, no
  re-mount/flicker on tab switch, single source of truth.
- **vs. only adding the bar to Search/Favorites:** that would leave Watchlist's controls in the
  greeting and be inconsistent with "header across the whole app".

Because Detail, Profile, and Login are siblings of `(tabs)` in the **root Stack** (not children of
the Tabs navigator), the overlay never appears there — the exclusion is structural, no per-route
conditionals needed. Detail keeps its existing `DetailTopBar`.

## Components

### New: `src/components/layout/app-header.tsx`

- Frosted `GlassBar` (blur, like `TabBar`), `position: 'absolute', top/left/right: 0`,
  `paddingTop: insets.top`, content row of height `HEADER_BAR_HEIGHT`, right-aligned.
- Children: the theme toggle (Sun in dark / Moon in light — reuse the exact 40×40 markup currently
  in `greeting-block.tsx`) and `<ProfileAvatar size={40} />` wrapped in `PressableScale`.
- Data via **atomic hooks**, the same way `GlassBar` already consumes `useTheme()` (no ViewModel —
  it is trivial; extract a `use-app-header-view-model` only if logic grows):
  - `useTheme()` → which icon to show.
  - `useSettingsActions()` → `toggleTheme` for the toggle's `onPress`.
  - `useRouter()` → `push('/profile')` for the avatar's `onPress`.
- Haptics preserved via the existing path (`PressableScale` / `src/utils/haptics.ts`), unchanged
  from the current greeting controls.
- A `testID` on the theme toggle and on the avatar pressable for testing.

### Shared constant: `HEADER_BAR_HEIGHT`

A single exported value (initial `52`, tunable) for the bar's content height (below `insets.top`).
The header and all three views' top offsets derive from it so they cannot drift out of sync.

## Mount point

`app/(tabs)/_layout.tsx`: wrap the navigator so the header overlays the tab content.

```tsx
<View style={{ flex: 1 }}>
  <Tabs detachInactiveScreens screenOptions={{ headerShown: false }} tabBar={...}>
    ...
  </Tabs>
  <AppHeader />
</View>
```

`AppHeader` is rendered after `<Tabs>` so it paints above the screens. `detachInactiveScreens` and
the no-`freezeOnBlur` decision stay as-is (the header reads theme via the same live subscription).

## Per-screen changes

Total header height = `insets.top + HEADER_BAR_HEIGHT`. Every screen's first content must clear it.

### Watchlist — `src/views/watchlist-view.tsx` + `src/views/watchlist/greeting-block.tsx`

- **`GreetingBlock`:** remove the right-hand control column (theme toggle + avatar). Drop the
  `theme`, `onToggleTheme`, `onProfile` props; keep only `t`, `locale` (date + greeting text). The
  block keeps cross-fading on scroll. Update the caller in `watchlist-view.tsx` accordingly (stop
  passing the removed props).
- **Pinned Ticker:** currently `top: 0` with `paddingTop: insets.top`. Move below the header:
  `top: insets.top + HEADER_BAR_HEIGHT`, and drop its `paddingTop: insets.top` (the header now owns
  the notch). Result: header → ticker → content, three thin stacked bars at the top.
- **Offsets `insets.top + 30`** (HeaderGlow `top`, list `contentContainerStyle.paddingTop`,
  `CollapsedHeader` `top`, `RefreshControl.progressViewOffset`): shift down by `HEADER_BAR_HEIGHT`
  so they sit below header + ticker (i.e. `insets.top + HEADER_BAR_HEIGHT + 30`).

### Search — `src/views/search-view.tsx`

- Keep the outer `View` `paddingTop: insets.top`. Add `HEADER_BAR_HEIGHT` to the `ScrollView`
  `contentContainerStyle.paddingTop` (`16` → `16 + HEADER_BAR_HEIGHT`) so the "Search" title starts
  below the header and scrolls behind it. No other change; the title behaves as today.

### Favorites — `src/views/favorites-view.tsx`

- Same as Search: add `HEADER_BAR_HEIGHT` to the `ReorderableList` `contentContainerStyle.paddingTop`
  (`16` → `16 + HEADER_BAR_HEIGHT`). Title + "Pinned" count behave as today.

### Untouched

Detail (`detail.tsx` / `DetailView` / `DetailTopBar`), Profile (`profile.tsx`), Login — no header,
no changes. The avatar's destination (Profile) keeps its own large avatar + appearance row.

## Visual style

Frosted (`GlassBar` blur, matching `TabBar`) so content is visible behind it — consistent with the
chosen mock-up. On Watchlist this yields a frosted header directly above the solid ticker; verify
the seam reads cleanly during implementation (fallback: make the header `solid` if the stacked
frosted/solid transition looks muddy — a one-prop change).

## Testing (Jest, per repo conventions)

- **`src/components/layout/__tests__/app-header.test.tsx`:** render `AppHeader`; press the theme
  toggle (by `testID`) and assert the **effect**, not styles — `useStore.getState().settings.theme`
  flips (reset store in `beforeEach`). Press the avatar (by `testID`) and assert `router.push` was
  called with `/profile` (mock `expo-router`'s `useRouter`). Mock `@/utils/haptics` as in
  `button.test.tsx`.
- **`GreetingBlock` test:** update to reflect that it no longer renders the theme toggle or avatar
  (assert those are absent; greeting/date still present).

## Out of scope (YAGNI)

- No real profile photo — reuse the existing initials `ProfileAvatar`.
- No per-screen titles in the bar, no brand wordmark (minimal option chosen).
- No header on Detail/Profile/Login.
- No animation of the header itself (it stays fixed; only screen content scrolls behind it).
