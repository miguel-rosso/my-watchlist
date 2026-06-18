# Theming & i18n

How colors, dark/light mode and language work. Both are preferences in the `settings` slice, persisted, and applied
live across the whole app.

**Where it lives:** `global.css` (color tokens) · `src/theme/` (`apply-theme.ts`, `use-theme-colors.ts`, `tokens.ts`,
`brand.ts`) · `src/i18n/` (`strings.ts`, `use-strings.ts`) · `src/state/slices/settings.slice.ts` (the preferences) ·
`src/views/profile/language-picker.tsx` (the picker UI).

## Theming with Uniwind

Styling is **Uniwind** (Tailwind v4 for React Native): components use `className` directly, configured in `global.css`
(there is no `tailwind.config.js`). Colors are **semantic tokens** named after Material Design 3 — never raw hex — so
the same class works in both themes. They are defined under `@variant light` / `@variant dark` in `global.css`, and
**both variants must declare exactly the same variables**. The families:

- **Surfaces:** `bg-background` (screen), `bg-surface` (card), `bg-surface-container*` (elevated / selected).
- **Text:** `text-on-surface` (primary), `-muted`, `-faint`, `-dim` (placeholder/disabled).
- **Borders:** `border-border` / `-variant`; dividers `border-divider` / `-variant`.
- **Brand (`primary*`):** deliberately neutral slate; to make a color variant you redefine only the five `primary*`
  tokens in both variants.
- **States:** `error` / `warning` / `info` / `success`, each with a translucent `*-container`.

### Two ways to read color

- **In `className`** — just use the token class; it resolves to the current theme automatically.
- **Outside `className`** (SVG strokes, gradients, navigation tints) — call `useThemeColors()` (`use-theme-colors.ts`),
  which reads the CSS variables at runtime and is reactive to the theme. Don't hardcode hex.

### Switching theme

`settings.theme` is `'dark' | 'light'` and **defaults to dark**. `toggleTheme` / `setTheme` call `applyTheme(theme)`,
the single place that calls `Uniwind.setTheme(...)`, which syncs the className theme, the CSS-variable colors and React
Navigation's color scheme in one shot. The value is persisted (see
[`state-and-persistence.md`](state-and-persistence.md)) and re-applied on launch, so there's no flash of the wrong theme.

## Internationalization (custom, EN/ES)

i18n is **hand-rolled** — no `i18next`/`expo-localization`. `strings.ts` is a plain dictionary `T` keyed by language,
with `Lang = 'en' | 'es'` (exactly two languages). `useStrings()` returns `{ t, lang, locale }` where `t = T[lang]`, so
a component reads copy as `t.someKey`. Helpers: `interp(s, n)` does `{n}` placeholder substitution, and
`localeFor(lang)` maps the language to an `Intl` locale for number/price formatting.

`settings.lang` holds the choice; the **language picker** (`language-picker.tsx`) shows English / Español with flags and
a check, calls `setLang`, and the value is persisted. Switching language (or theme) updates the whole app immediately.
