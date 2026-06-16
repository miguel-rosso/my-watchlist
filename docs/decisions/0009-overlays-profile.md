# 0009 — Alert sheet, Peek, Toast, Profile

Status: accepted · Section: Overlays + Profile

## Decisions

### 1. Overlays are store-driven, mounted once in the root

`Toast`, `AlertSheet` and `Peek` render in `app/_layout.tsx` above the `<Stack>`, each
subscribing to its store key (`toast`, `ui.alertSheet`, `ui.peekId`). They render
nothing when idle and animate in when their key is set — no navigation involved, so any
screen can open them.

### 2. Custom bottom sheet (no @gorhom)

`AlertSheet` is a Pan + Reanimated `translateY` slide with a backdrop fade; dragging
down past 120px dismisses (per 0001, gorhom lags Reanimated 4). The stepper (`−` /
decimal input / `+`) plus `−5% / Current / +5%` quick buttons set the target; "Set
alert" → `alertsActions.setAlert`, "Remove alert" appears when one exists.

### 3. Enter/exit without effects

Both `AlertSheet` and `Peek` keep the last id during the close animation via
adjust-state-**in-render** (`if (id && id !== displayId) setDisplayId(id)`), not an
effect — this satisfies the React Compiler's no-setState-in-effect rule and avoids a
flash of empty content while sliding out. The alert body is keyed by id so its input
re-initialises (lazy `useState`) when the sheet opens for a new asset.

### 4. Peek

Long-press fires `openPeek` (with a haptic from the row). `Peek` is a centered card over
a `GlassBar blur=7` dim backdrop (tap to close): avatar · name/symbol · price + pill ·
280-wide mini sparkline · four quick actions (favorite, alert, add/remove watch, Open →
detail).

### 5. Profile

MVVM: `use-profile-view-model` exposes lang/theme + `setLang`/`toggleTheme`/`signOut`.
Gold 84px avatar, name/email, "Premium member" chip. **Language** EN/ES rows with small
SVG flags + a check on the active one (the whole app re-localises live). **Appearance**
row toggles the theme via a `Switch`. **Sign out** (red outline) returns to login.

## Consequences

- The app is feature-complete vs the design except drag-to-reorder (0005/0007). Full
  module graph re-validated with a Metro export. Type-checks, lints clean.
