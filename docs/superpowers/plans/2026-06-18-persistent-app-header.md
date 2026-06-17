# Persistent App Header Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a single persistent top header (theme toggle + profile avatar) across the three tabs (Watchlist, Search, Favorites), not on Detail/Profile/Login.

**Architecture:** One `AppHeader` rendered once as an absolute frosted-`GlassBar` overlay sibling of `<Tabs>` in `app/(tabs)/_layout.tsx`. Because Detail/Profile/Login are root-Stack siblings of the `(tabs)` group, they never show it (structural exclusion, no conditionals). The two controls move out of the Watchlist `GreetingBlock`; each screen keeps its large title/greeting, which scrolls behind the bar. A shared `layout.headerBar` constant drives the bar height and the three views' top offsets so they cannot drift.

**Tech Stack:** React Native, Expo Router (typed routes), Uniwind (Tailwind v4 for RN), Zustand, Reanimated, Jest + @testing-library/react-native (`jest-expo`).

## Global Constraints

- No barrel files.
- kebab-case for all filenames.
- Comments concise, capped ~120 columns.
- Code comments and copy in English.
- React Compiler is on: no mutations during render, no refs-as-state.
- Logging via `devLog` (`src/utils/dev-log.ts`) only — not relevant here (no logs added).
- Tests: query by **text/role/testID**, NEVER assert on styles/colors (Uniwind `className` is a no-op under Jest). Reset the store in `beforeEach`. `act` with a block body.
- Header height constant: `layout.headerBar = 52` (tunable). All top offsets derive from it.
- Visual: frosted `GlassBar` (blur). Solid is a one-prop fallback if the frosted/solid seam with the Watchlist ticker looks muddy.
- Header appears ONLY on the three tabs; never on Detail/Profile/Login.

---

## File Structure

- **Create** `src/components/layout/app-header.tsx` — the persistent header component (theme toggle + avatar, right-aligned, frosted overlay).
- **Create** `src/components/layout/__tests__/app-header.test.tsx` — behaviour test (toggle flips store theme; avatar navigates to `/profile`).
- **Modify** `src/theme/tokens.ts` — add `headerBar: 52` to the exported `layout` object.
- **Modify** `app/(tabs)/_layout.tsx` — wrap `<Tabs>` in a `View` and mount `<AppHeader />` as an overlay.
- **Modify** `src/views/watchlist/greeting-block.tsx` — remove the theme toggle + avatar column and their props.
- **Modify** `src/views/watchlist-view.tsx` — update the `GreetingBlock` call; shift the top offsets and the pinned ticker below the header.
- **Modify** `src/views/search-view.tsx` — add `layout.headerBar` to the scroll content top padding.
- **Modify** `src/views/favorites-view.tsx` — add `layout.headerBar` to the list content top padding.

---

## Task 1: `AppHeader` component + shared height constant

**Files:**
- Modify: `src/theme/tokens.ts:111-115`
- Create: `src/components/layout/app-header.tsx`
- Test: `src/components/layout/__tests__/app-header.test.tsx`

**Interfaces:**
- Consumes: `useTheme()`, `useSettingsActions()` from `@/state/hooks/use-settings`; `useThemeColors()` from `@/theme/use-theme-colors`; `GlassBar` from `@/components/layout/glass-bar`; `ProfileAvatar` from `@/components/data-display/profile-avatar`; `PressableScale` from `@/components/ui/pressable-scale`; `layout` from `@/theme/tokens`; `useRouter` from `expo-router`; `useSafeAreaInsets` from `react-native-safe-area-context`.
- Produces: `export function AppHeader()` (no props) — consumed by Task 2. `layout.headerBar: number` — consumed by Tasks 2 and 3.

- [ ] **Step 1: Add the `headerBar` constant to `layout`**

In `src/theme/tokens.ts`, change the `layout` object (currently lines 111-115):

```ts
export const layout = {
  tabBarHeight: 92, // floating glass tab bar incl. home-indicator zone
  listBottomPad: 108, // so content clears the floating tab bar
  collapseThreshold: 44, // scrollY at which the collapsed header appears
  headerBar: 52, // height of the persistent AppHeader bar (content row, below the safe-area inset)
} as const;
```

- [ ] **Step 2: Write the failing test**

Create `src/components/layout/__tests__/app-header.test.tsx`:

```tsx
import { fireEvent, render } from '@testing-library/react-native';

import { AppHeader } from '@/components/layout/app-header';
import { settingsInitialState } from '@/state/slices/settings.slice';
import { useStore } from '@/state/store';

// Layer: component. Query by testID; never assert on styles (Uniwind is a no-op under Jest).
// applyTheme delegates to Uniwind/Appearance (native); mock it so toggling only flips store state.
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/theme/use-theme-colors', () => ({
  useThemeColors: () => new Proxy({}, { get: () => '#000000' }),
}));
jest.mock('@/theme/apply-theme', () => ({ applyTheme: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// Presentational deps stubbed to host components so the test stays deterministic (no native SVG/blur/gradient).
jest.mock('expo-blur', () => ({ BlurView: 'BlurView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('lucide-react-native', () => ({ Sun: 'Sun', Moon: 'Moon' }));

describe('AppHeader', () => {
  beforeEach(() => {
    useStore.setState({ ...settingsInitialState });
    mockPush.mockClear();
  });

  it('toggles the theme when the theme button is pressed', () => {
    const { getByTestId } = render(<AppHeader />);
    expect(useStore.getState().settings.theme).toBe('dark');
    fireEvent.press(getByTestId('app-header-theme-toggle'));
    expect(useStore.getState().settings.theme).toBe('light');
  });

  it('navigates to the profile screen when the avatar is pressed', () => {
    const { getByTestId } = render(<AppHeader />);
    fireEvent.press(getByTestId('app-header-avatar'));
    expect(mockPush).toHaveBeenCalledWith('/profile');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm run test -- app-header`
Expected: FAIL — `Cannot find module '@/components/layout/app-header'` (component not created yet).

- [ ] **Step 4: Implement the component**

Create `src/components/layout/app-header.tsx`:

```tsx
import { useRouter } from 'expo-router';
import { Moon, Sun } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProfileAvatar } from '@/components/data-display/profile-avatar';
import { GlassBar } from '@/components/layout/glass-bar';
import { PressableScale } from '@/components/ui/pressable-scale';
import { useSettingsActions, useTheme } from '@/state/hooks/use-settings';
import { layout } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';

// Persistent top bar across the three tabs, mounted once in (tabs)/_layout.tsx as an absolute overlay.
// Minimal by design: theme toggle + profile avatar, right-aligned; each screen keeps its own large
// title/greeting, which scrolls behind this frosted bar. Not shown on Detail/Profile/Login (those are
// root-Stack siblings of the tabs group). Reads theme + actions via atomic hooks, the same way GlassBar
// consumes useTheme — two controls don't warrant a ViewModel.
export function AppHeader() {
  const colors = useThemeColors();
  const theme = useTheme();
  const { toggleTheme } = useSettingsActions();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <GlassBar
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
      }}
    >
      <View
        style={{
          height: layout.headerBar,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 10,
          paddingHorizontal: 22,
        }}
      >
        <PressableScale
          testID="app-header-theme-toggle"
          onPress={toggleTheme}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {theme === 'dark' ? (
            <Sun size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
          ) : (
            <Moon size={19} color={colors.onSurfaceMuted} strokeWidth={1.8} />
          )}
        </PressableScale>
        <PressableScale testID="app-header-avatar" onPress={() => router.push('/profile')}>
          <ProfileAvatar size={40} />
        </PressableScale>
      </View>
    </GlassBar>
  );
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm run test -- app-header`
Expected: PASS (2 tests).

- [ ] **Step 6: Lint + typecheck**

Run: `npm run lint && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add src/theme/tokens.ts src/components/layout/app-header.tsx src/components/layout/__tests__/app-header.test.tsx
git commit -m "feat(header): AppHeader component (theme toggle + avatar) + layout.headerBar"
```

---

## Task 2: Mount the header and adapt the Watchlist

**Files:**
- Modify: `app/(tabs)/_layout.tsx:14-26`
- Modify: `src/views/watchlist/greeting-block.tsx` (whole file)
- Modify: `src/views/watchlist-view.tsx:103,123,135,169,174,180-186`

**Interfaces:**
- Consumes: `AppHeader` and `layout.headerBar` from Task 1.
- Produces: `GreetingBlock` new signature `({ t, locale }: { t: Strings; locale: string })` — no other consumers (only `watchlist-view.tsx`).

- [ ] **Step 1: Mount `AppHeader` as an overlay in the tabs layout**

Replace the body of `app/(tabs)/_layout.tsx` (keep the existing top comment block above the function). New file content:

```tsx
import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { AppHeader } from '@/components/layout/app-header';
import { TabBar } from '@/components/layout/tab-bar';

// Bottom tabs with a custom floating glass tab bar; the three screens are thin routes.
//
// `detachInactiveScreens` drops the native views of blurred tabs to save memory. We deliberately do
// NOT set `freezeOnBlur`: it wraps blurred screens in react-freeze (Suspense), which tears down their
// effects — including Uniwind's `useCSSVariable` theme subscription (see `use-theme-colors.ts`). A
// frozen tab then misses the theme-change notification and, on resume, re-subscribes WITHOUT
// re-reading, so it stays stuck on the old colors (Search/Favorites stayed dark in light mode — only
// in release builds, where the freeze actually engages). Keeping the subscription live costs one
// cheap virtualized re-render per 5s market tick, which the React Compiler + list virtualization absorb.
export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        detachInactiveScreens
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <TabBar {...props} />}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="favorites" />
      </Tabs>
      {/* Persistent header overlay — one instance for all three tabs, painted above screen content.
          Detail/Profile/Login are root-Stack siblings of this group, so they never show it. */}
      <AppHeader />
    </View>
  );
}
```

- [ ] **Step 2: Strip the controls from `GreetingBlock`**

Replace the whole `src/views/watchlist/greeting-block.tsx` with:

```tsx
import { Text, View } from 'react-native';

import type { Strings } from '@/i18n/strings';
import { fonts } from '@/theme/tokens';
import { useThemeColors } from '@/theme/use-theme-colors';
import { dateLine, greetingKey } from '@/utils/format';

// Date + greeting that cross-fades on scroll. The theme toggle + profile avatar that used to sit here
// on the right now live in the persistent AppHeader (src/components/layout/app-header.tsx).
export function GreetingBlock({ t, locale }: { t: Strings; locale: string }) {
  const colors = useThemeColors();
  return (
    <View style={{ marginTop: 14, marginBottom: 4 }}>
      <Text style={{ fontFamily: fonts.manrope.semibold, fontSize: 13, color: colors.onSurfaceFaint, textTransform: 'capitalize' }}>
        {dateLine(locale)}
      </Text>
      <Text style={{ fontFamily: fonts.grotesk.bold, fontSize: 24, letterSpacing: -0.36, color: colors.onSurface, marginTop: 4 }}>
        {t[greetingKey()]}
      </Text>
    </View>
  );
}
```

- [ ] **Step 3: Update the `GreetingBlock` call in `watchlist-view.tsx`**

At `src/views/watchlist-view.tsx:103`, change:

```tsx
        <GreetingBlock t={vm.t} locale={vm.locale} theme={vm.theme} onToggleTheme={vm.toggleTheme} onProfile={() => router.push('/profile')} />
```

to:

```tsx
        <GreetingBlock t={vm.t} locale={vm.locale} />
```

- [ ] **Step 4: Shift the Watchlist top offsets below the header**

In `src/views/watchlist-view.tsx`, bump every `insets.top + 30` chrome offset by `layout.headerBar` (`layout` is already imported on line 24). Four spots:

Line 123 — HeaderGlow wrapper:
```tsx
      <View style={{ position: 'absolute', top: insets.top + layout.headerBar + 30, left: 0, right: 0, height: 280, overflow: 'hidden' }} pointerEvents="none">
```

Line 135 — list content padding:
```tsx
        contentContainerStyle={{ paddingTop: insets.top + layout.headerBar + 30, paddingBottom: layout.listBottomPad }}
```

Line 169 — RefreshControl offset:
```tsx
          <RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primary} colors={[colors.primary]} progressViewOffset={insets.top + layout.headerBar + 30} />
```

Line 174 — CollapsedHeader wrapper:
```tsx
      <Animated.View style={[{ position: 'absolute', top: insets.top + layout.headerBar + 30, left: 0, right: 0 }, collapsedStyle]} pointerEvents="none">
```

- [ ] **Step 5: Move the pinned ticker below the header**

At `src/views/watchlist-view.tsx:180-186`, replace the pinned-ticker block. The ticker now sits just under the header, so it drops its own `paddingTop: insets.top` (the header owns the notch):

```tsx
      {/* Pinned ticker — ONE permanent copy directly below the AppHeader, identical expanded or
          collapsed, so it never scrolls away. Rendered last to stay above the list and title bar. */}
      <View style={{ position: 'absolute', top: insets.top + layout.headerBar, left: 0, right: 0 }} pointerEvents="none">
        <GlassBar solid style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }}>
          <View style={{ height: 30, justifyContent: 'center' }}>
            <Ticker items={vm.rows} locale={vm.locale} />
          </View>
        </GlassBar>
      </View>
```

- [ ] **Step 6: Typecheck + lint + run the existing suite**

Run: `npx tsc --noEmit && npm run lint && npm run test`
Expected: no type errors (the `GreetingBlock` prop change is fully propagated), no lint errors, all existing tests pass (no test asserts `GreetingBlock` props; the watchlist VM tests are unaffected).

- [ ] **Step 7: Manual verification (simulator)**

Run: `npm run start` (or `npm run ios`). On the **Watchlist** tab confirm:
- The header bar shows the theme toggle + avatar, top-right; tapping the toggle flips light/dark, tapping the avatar opens Profile.
- The greeting block shows only date + greeting (no duplicate controls) and still cross-fades on scroll.
- Order from the top: header → ticker → content; nothing is hidden under the header, the ticker sits directly beneath it.

- [ ] **Step 8: Commit**

```bash
git add app/\(tabs\)/_layout.tsx src/views/watchlist/greeting-block.tsx src/views/watchlist-view.tsx
git commit -m "feat(header): mount persistent AppHeader and adapt Watchlist layout"
```

---

## Task 3: Clear the header on Search and Favorites

**Files:**
- Modify: `src/views/search-view.tsx:31`
- Modify: `src/views/favorites-view.tsx:58`

**Interfaces:**
- Consumes: `layout.headerBar` from Task 1 (`layout` already imported in both files).
- Produces: nothing downstream.

- [ ] **Step 1: Push Search content below the header**

At `src/views/search-view.tsx:31`, change the `ScrollView` content padding:

```tsx
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16 + layout.headerBar, paddingBottom: layout.listBottomPad }}
```

(The outer `View` keeps `paddingTop: insets.top`; this adds the bar's height so the "Search" title starts below the header and scrolls behind it.)

- [ ] **Step 2: Push Favorites content below the header**

At `src/views/favorites-view.tsx:58`, change the `ReorderableList` content padding:

```tsx
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 16 + layout.headerBar, paddingBottom: layout.listBottomPad }}
```

- [ ] **Step 3: Typecheck + lint + tests**

Run: `npx tsc --noEmit && npm run lint && npm run test`
Expected: no errors; all existing tests pass.

- [ ] **Step 4: Manual verification (simulator)**

On the **Search** and **Favorites** tabs confirm: the header shows the toggle + avatar and works on both; each screen's title starts just below the header and scrolls behind the frosted bar; the toggle keeps the theme correct on these tabs (the no-`freezeOnBlur` guard already covers this).

- [ ] **Step 5: Commit**

```bash
git add src/views/search-view.tsx src/views/favorites-view.tsx
git commit -m "feat(header): clear the persistent header on Search and Favorites"
```

---

## Self-Review

**1. Spec coverage:**
- Minimal frosted header, controls right-aligned, screens keep scrolling titles → Task 1 (component) + Tasks 2/3 (offsets). ✓
- Mounted once as overlay in `(tabs)/_layout.tsx`; excluded from Detail/Profile/Login structurally → Task 2 Step 1. ✓
- Data via atomic hooks (`useTheme`, `useSettingsActions`), avatar → `/profile` → Task 1 Step 4. ✓
- Shared `HEADER_BAR_HEIGHT` constant → `layout.headerBar`, Task 1 Step 1, used in Tasks 1/2/3. ✓
- Watchlist: remove controls from greeting, move ticker, shift offsets → Task 2 Steps 2–5. ✓
- Search/Favorites: add header clearance → Task 3. ✓
- Detail/Profile/Login untouched → no task touches them (verified by file list). ✓
- Tests: behaviour over styles, store reset in `beforeEach` → Task 1 Step 2. ✓
- Note: the spec mentioned "update the GreetingBlock test" — there is **no** existing `greeting-block` test in the repo, so no test edit is needed; the prop change is covered by typecheck (Task 2 Step 6). The AppHeader test is the new behaviour test.

**2. Placeholder scan:** No TBD/TODO/"handle edge cases"/"similar to". Every code step shows full code. ✓

**3. Type consistency:** `AppHeader` (no props) used in Task 2; `layout.headerBar` referenced identically in Tasks 1–3; `GreetingBlock({ t, locale })` defined in Task 2 Step 2 and called with exactly `t`/`locale` in Step 3. ✓
