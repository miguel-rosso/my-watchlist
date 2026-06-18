# 0009 — Alert sheet, Peek, Toast, Profile

Status: accepted · Section: Overlays + Profile

## Decisions

### 1. Overlays are store-driven, mounted once in the root

`Toast` (`feedback/toast.tsx`), `AlertSheet` (`overlay/alert-sheet.tsx`) and `Peek` (`overlay/peek.tsx`) render in `app/_layout.tsx` above the `<Stack>`, each subscribing to its store key (`ui.toast`, `ui.alertSheet`, `ui.peekId`). They render nothing when idle and animate in when their key is set — no navigation involved, so any screen can open them.

### 2. Custom bottom sheet (no @gorhom)

`AlertSheet` is a Pan + Reanimated `translateY` slide (`SHEET_H = 520`) with a backdrop fade; dragging down past `DISMISS = 120` dismisses (`.activeOffsetY([8,9999]).failOffsetX([-12,12])`, per 0001 gorhom lags Reanimated 4). It also lifts above the keyboard via `useAnimatedKeyboard()`. The stepper (`−` / decimal input / `+`) plus `−5% / Current / +5%` quick buttons set the target; the "Set alert" button is disabled (0.5 opacity) when `value <= 0` and only fires `alertsActions.setAlert(id, price)` when valid; "Remove alert" appears when one exists.

### 3. Enter/exit without effects

Both `AlertSheet` and `Peek` keep the last id during the close animation via adjust-state-**in-render** (`if (id && id !== displayId) setDisplayId(id)`), not an effect — this satisfies the React Compiler's no-setState-in-effect rule and avoids a flash of empty content while sliding out. The body is keyed by id so its input re-initialises (lazy `useState`) when it opens for a new asset.

### 4. Peek

Long-press (from the row, with a haptic) fires `openPeek`. `Peek` is a centered card (`width: 312`) over a `GlassBar blur=7` dim backdrop (tap to close): avatar · name/symbol · price + pill · a 280-wide **area** mini chart · four quick actions (favorite, alert, add/remove watch, Open → detail).

### 5. Profile

MVVM: `use-profile-view-model` exposes `setLang`/`toggleTheme`/`signOut` plus a sign-out confirmation flow (`askSignOut`/`confirmSignOut`/`dismissSignOut`, `confirmingSignOut`). Gold 84px avatar, name/email, "Premium member" chip. **Language** EN/ES rows with small SVG flags + a check on the active one (the whole app re-localises live). **Appearance** row toggles the theme on tap (Moon/Sun icon + chevron, no `Switch`). **Sign out** (red outline) calls `askSignOut`, which shows a `ConfirmDialog`; confirming returns to login (on Android it pops Profile first, then signs out via `InteractionManager`).

## Consequences

- The app is feature-complete vs the design (drag-to-reorder shipped on both tabs, see 0005/0007). Full module graph re-validated with a Metro export. Type-checks, lints clean.
